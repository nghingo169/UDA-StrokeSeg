import base64
import gzip
import hashlib
import json

from fastapi import HTTPException

from app.services.auth_service import verify_step_up
from app.db import domain
from app.schemas.clinical_schema import SignOffCorrectionRequest, SignOffRequest
from app.services.event_publisher import publish
from app.services.implicit_evaluation import classify_text_edits
from app.services.mask_snapshot import decode_mask, validate_geometry, voxel_volume_ml


def get_signed_mask(study_id: str, report_version: int | None = None) -> dict | None:
    snapshot = domain.get_signed_report(study_id, report_version, include_mask=True)
    if snapshot is None and report_version is not None:
        raise HTTPException(status_code=404, detail="Signed report version not found")
    if not snapshot or snapshot["final_mask_data"] is None:
        return None
    return {
        "report_version": snapshot["report_version"],
        "row_order": (snapshot.get("content") or {}).get("mask_row_order", "display"),
        "gzip_base64": base64.b64encode(gzip.compress(snapshot["final_mask_data"])).decode("ascii"),
        "dimensions": snapshot["mask_dimensions"],
        "voxel_spacing_mm": (
            tuple(float(value) for value in snapshot["mask_voxel_spacing_mm"])
            if snapshot.get("mask_voxel_spacing_mm") is not None else None
        ),
        "dwi_grid": snapshot["signed_mask_grid"],
        "measurements": snapshot["signed_mask_measurements"],
    }


def sign_off(study_id: str, body: SignOffRequest, actor: str, display_name: str) -> dict:
    verify_step_up(actor, body.password)
    if not body.attest:
        raise HTTPException(status_code=400, detail="Attestation required")
    if not body.final_clinical_note.strip():
        raise HTTPException(status_code=400, detail="Clinical note required")
    correcting = isinstance(body, SignOffCorrectionRequest)
    if correcting and not body.correction_reason.strip():
        raise HTTPException(status_code=400, detail="A correction reason is required")

    initial_mask = final_mask = None
    if body.initial_mask_base64 is not None:
        try:
            size = validate_geometry(body.mask_dimensions, body.mask_voxel_spacing_mm)
            voxel_volume_ml(body.dwi_grid.affine)
            _, initial_mask = decode_mask(body.initial_mask_base64, body.mask_encoding, size)
            _, final_mask = decode_mask(body.final_mask_base64, body.mask_encoding, size)
        except ValueError as error:
            raise HTTPException(status_code=422, detail=str(error)) from error

    # This fingerprint describes intent, independent of transport encoding and password.
    data = body.model_dump(mode="json", exclude={
        "password", "mask_encoding", "initial_mask_base64", "final_mask_base64",
    })
    if correcting:
        data["correction_reason"] = body.correction_reason.strip()
    data["actor"] = actor
    data["mask_digests"] = [hashlib.sha256(mask).hexdigest() for mask in (initial_mask, final_mask)] if final_mask is not None else None
    request_hash = hashlib.sha256(json.dumps(data, sort_keys=True).encode()).hexdigest()

    try:
        result = domain.save_signed_report(
            study_id.strip(),
            actor=actor,
            display_name=display_name,
            body=body,
            initial_mask=initial_mask,
            final_mask=final_mask,
            text_classification=classify_text_edits(
                body.initial_suggested_text, body.final_clinical_note,
                replace_dictation_used=body.replace_dictation_used,
            ) if body.initial_suggested_text.strip() else None,
            request_hash=request_hash,
        )
    except domain.ReportReleaseConflict as error:
        raise HTTPException(status_code=409, detail=str(error)) from error
    except domain.ReportCorrectionForbidden as error:
        raise HTTPException(status_code=403, detail=str(error)) from error
    if result is None:
        raise HTTPException(status_code=404, detail="Study not in worklist")

    receipt, created = result
    if created:
        publish("StudyReportCorrected" if correcting else "StudySignedOff", {
            "study_id": receipt["id"], "actor": actor, "report_version": receipt["report_version"],
        })
    return {**receipt, "report_version": f"RPT-{receipt['report_version']:02d}", "replayed": not created}
