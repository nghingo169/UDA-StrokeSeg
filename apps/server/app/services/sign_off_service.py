import base64
import gzip
import math
import zlib
from io import BytesIO

from fastapi import HTTPException, status

from app.core.security import verify_demo_password
from app.db import state as store
from app.db import domain
from app.schemas.mask_schema import MaskType
from app.services.event_publisher import publish
from app.services.implicit_evaluation import classify_text_edits, compute_mask_metrics


def get_signed_mask(study_id: str) -> dict | None:
    snapshot = domain.get_signed_mask(study_id)
    if not snapshot or snapshot["final_mask_data"] is None:
        return None
    return {
        "gzip_base64": base64.b64encode(gzip.compress(snapshot["final_mask_data"])).decode("ascii"),
        "dimensions": snapshot["mask_dimensions"],
        "voxel_spacing_mm": tuple(float(value) for value in snapshot["mask_voxel_spacing_mm"]),
    }


def _decode_mask(encoded: str, encoding: str, expected_voxels: int) -> bytes:
    data = base64.b64decode(encoded, validate=True)
    if encoding == "gzip":
        with gzip.GzipFile(fileobj=BytesIO(data)) as compressed:
            return compressed.read(expected_voxels + 1)
    return data


def _evaluation_summary(evaluation: dict, mask_baseline: str | None) -> dict:
    return {
        "text_classification": evaluation["implicit_text_classification"],
        "mask_comparison_baseline": mask_baseline if evaluation["initial_mask_data"] is not None else None,
        "mask_dice_score": evaluation["mask_dice_score"],
        "mask_volume_delta_ml": evaluation["mask_volume_delta_ml"],
    }


def sign_off(study_id: str, payload: dict, actor: str, display_name: str) -> dict:
    verify_demo_password(payload["password"])
    if not payload.get("attest"):
        raise HTTPException(status_code=400, detail="Attestation required")
    final_note = payload.get("final_clinical_note", "")
    if not final_note.strip():
        raise HTTPException(status_code=400, detail="Clinical note required")

    initial_mask_encoded = payload.get("initial_mask_base64")
    final_mask_encoded = payload.get("final_mask_base64")
    initial_mask = final_mask = None
    mask_metrics = None
    if initial_mask_encoded is not None and final_mask_encoded is not None:
        try:
            expected_voxels = math.prod(payload["mask_dimensions"])
            encoding = payload.get("mask_encoding", "raw")
            initial_mask = _decode_mask(initial_mask_encoded, encoding, expected_voxels)
            final_mask = _decode_mask(final_mask_encoded, encoding, expected_voxels)
            mask_metrics = compute_mask_metrics(
                initial_mask,
                final_mask,
                payload["mask_dimensions"],
                payload["mask_voxel_spacing_mm"],
            )
        except (EOFError, OSError, zlib.error) as error:
            raise HTTPException(status_code=422, detail="Invalid compressed mask data.") from error
        except ValueError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error

    evaluation = {
        "initial_suggested_text": payload["initial_suggested_text"],
        "final_clinical_note": final_note,
        "implicit_text_classification": classify_text_edits(
            payload["initial_suggested_text"],
            final_note,
            replace_dictation_used=payload.get("replace_dictation_used", False),
        ) if payload["initial_suggested_text"].strip() else None,
        "initial_mask_data": initial_mask,
        "final_mask_data": final_mask,
        "mask_dimensions": payload.get("mask_dimensions"),
        "mask_voxel_spacing_mm": payload.get("mask_voxel_spacing_mm"),
        "mask_dice_score": mask_metrics["mask_dice_score"] if mask_metrics else None,
        "mask_volume_delta_ml": mask_metrics["mask_volume_delta_ml"] if mask_metrics else None,
    }

    study = domain.get_study(study_id)
    if not study:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study not in worklist")
    mask_baseline = None
    current_mask_id = None
    baseline_id = None
    if initial_mask is not None and final_mask is not None:
        mask_baseline = study.get("mask_type") or "REVIEW_START"
        current_mask_id = study.get("mask_id")
        if payload.get("mask_source_id") is not None:
            if str(payload["mask_source_id"]) != current_mask_id:
                raise HTTPException(status_code=409, detail="The mask changed. Reload the study before signing.")
            baseline_id = str(payload["mask_baseline_id"])
            mask_baseline = domain.get_mask_ancestor_type(study["_db_id"], current_mask_id, baseline_id)
            if mask_baseline is None:
                raise HTTPException(status_code=409, detail="The comparison baseline is not in this mask's history.")
        if study.get("mask_type") == MaskType.DATASET_REFERENCE and initial_mask != final_mask:
            raise HTTPException(status_code=409, detail="Save a working copy before signing edits to a dataset reference.")
    signed = {
        **study,
        "case_state": "SignedOff",
        "signed": "now",
        "signer": display_name,
        "treatment": "Decision pending",
        "clinical_note": final_note,
        "initial_suggested_text": evaluation["initial_suggested_text"],
        "final_clinical_note": evaluation["final_clinical_note"],
        "implicit_evaluation": {
            **_evaluation_summary(evaluation, mask_baseline),
            "mask_baseline_id": baseline_id or current_mask_id,
            "mask_source_id": current_mask_id,
        },
        "has_signed_mask": final_mask is not None,
        "report_version": "RPT-01",
    }
    try:
        saved = domain.save_signed_report(
            study_id,
            actor=actor,
            content=signed,
            evaluation=evaluation,
            expected_mask_id=current_mask_id,
        )
    except domain.MaskSourceChanged as error:
        raise HTTPException(status_code=409, detail="The mask changed. Reload the study before signing.") from error
    if not saved:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study not in worklist")
    publish("StudySignedOff", {"study_id": study_id, "actor": actor})
    store.audit("SIGN_OFF", actor, study_id)
    return signed
