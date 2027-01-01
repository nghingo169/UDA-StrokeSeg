import hashlib
import json
from typing import Any

from sqlalchemy import text
from app.db.study_lookup import resolve_study_uuid

from app.db.session import SessionLocal
from app.schemas.clinical_schema import SignOffCorrectionRequest, SignOffRequest
from app.schemas.mask_schema import MaskType
from app.services.imaging_sources import resolve_storage_url
from app.services.report_images import freeze_images
from app.services.implicit_evaluation import mask_agreement
from app.services.mask_snapshot import grid_matches, measure_mask, source_grid_matches, voxel_volume_ml


class ReportReleaseConflict(Exception):
    """The release no longer matches the locked case or report."""


class ReportCorrectionForbidden(Exception):
    """Only the signer of the current version may issue its correction."""


def current_mask(db, study_uuid):
    return db.execute(text("""
        SELECT m.mask_id, m.version_no, m.mask_type, m.approval_status,
               snap.dwi_grid, snap.dimensions, snap.voxel_spacing_mm,
               task.output_metadata->'shape' AS output_shape,
               task.output_metadata->'voxel_spacing_mm' AS output_spacing
        FROM segmentation_mask m
        LEFT JOIN mask_revision_snapshot snap ON snap.mask_id = m.mask_id
        LEFT JOIN inference_task task ON task.task_id = m.task_id
        WHERE m.study_id = :study AND m.object_key IS NOT NULL
          AND m.mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
        ORDER BY (m.mask_type = 'DATASET_REFERENCE'), m.version_no DESC, m.created_at DESC, m.mask_id
        LIMIT 1 FOR SHARE OF m
    """), {"study": study_uuid}).mappings().first()


def registered_dwi_grid(db, study_uuid):
    candidates = db.execute(text("""
        SELECT se.series_id, so.storage_object_id, so.file_hash, se.metadata->'dims' AS dimensions,
               se.voxel_spacing AS spacing, se.affine_matrix AS affine, so.file_url, so.bucket, so.object_key
        FROM series se JOIN storage_object so ON so.series_id = se.series_id
        WHERE se.study_id = :study
          AND upper(btrim(COALESCE(NULLIF(btrim(se.sequence_type), ''), se.modality))) = 'DWI'
          AND (NULLIF(btrim(so.file_url), '') IS NOT NULL OR NULLIF(btrim(so.object_key), '') IS NOT NULL)
        ORDER BY se.series_number NULLS LAST, se.series_id, so.storage_object_id
        FOR SHARE OF se, so
    """), {"study": study_uuid}).mappings()
    return next((row for row in candidates if resolve_storage_url(row["file_url"], row["bucket"], row["object_key"])), None)


def _release_mask(db, study_uuid, body, initial_mask, final_mask, previous):
    if final_mask is None and previous is not None:
        # A note-only correction carries forward the mask and its provenance.
        return dict(previous), previous["content"].get("implicit_evaluation") or {}
    source = current_mask(db, study_uuid)
    if final_mask is None:
        if source is not None:
            raise ReportReleaseConflict("A registered mask exists. Load it before signing.")
        return {}, {}
    if source is None or (source["mask_id"], source["version_no"]) != (body.mask_source_id, body.mask_source_version_no):
        raise ReportReleaseConflict("The mask source changed. Reload the study before signing.")
    grid = registered_dwi_grid(db, study_uuid)
    if not grid_matches(body.dwi_grid, body.mask_dimensions, body.mask_voxel_spacing_mm, grid):
        raise ReportReleaseConflict("The mask does not match the registered DWI grid.")
    if not source_grid_matches(source, grid):
        raise ReportReleaseConflict("The source mask belongs to a different DWI grid.")
    baseline = db.execute(text("""
        WITH RECURSIVE lineage AS (
            SELECT mask_id, parent_mask_id, mask_type FROM segmentation_mask
            WHERE study_id = :study AND mask_id = :source
            UNION
            SELECT parent.mask_id, parent.parent_mask_id, parent.mask_type
            FROM segmentation_mask parent JOIN lineage child ON child.parent_mask_id = parent.mask_id
            WHERE parent.study_id = :study
        )
        SELECT lineage.mask_type, snap.content_sha256
        FROM lineage LEFT JOIN mask_revision_snapshot snap USING (mask_id)
        WHERE lineage.mask_id = :baseline
    """), {"study": study_uuid, "source": source["mask_id"], "baseline": body.mask_baseline_id}).mappings().first()
    if baseline is None:
        raise ReportReleaseConflict("The comparison baseline is not in this mask's history.")
    if baseline["content_sha256"] and hashlib.sha256(initial_mask).hexdigest() != baseline["content_sha256"]:
        raise ReportReleaseConflict("The initial voxels differ from the saved comparison baseline.")
    if source["mask_type"] == MaskType.DATASET_REFERENCE and initial_mask != final_mask:
        raise ReportReleaseConflict("Save a working copy before signing edits to a dataset reference.")

    affine = tuple(value for row in grid["affine"] for value in row)
    voxel_ml = voxel_volume_ml(affine)
    measurements = measure_mask(final_mask, body.mask_dimensions, voxel_ml)
    metrics = mask_agreement(initial_mask, final_mask, voxel_ml)
    return {
        "initial_mask_data": initial_mask, "final_mask_data": final_mask,
        "mask_dimensions": body.mask_dimensions, "mask_voxel_spacing_mm": list(grid["spacing"]),
        "signed_mask_measurements": measurements,
        "signed_mask_grid": {**body.dwi_grid.model_dump(mode="json"), "affine": affine},
        **metrics,
    }, {
        **metrics,
        "mask_comparison_baseline": baseline["mask_type"],
        "mask_baseline_id": str(body.mask_baseline_id),
        "mask_source_id": str(source["mask_id"]),
        "mask_source_version_no": source["version_no"],
        "mask_source_type": source["mask_type"],
    }


def signed_snapshot_fields(report):
    measurements = report.get("signed_mask_measurements") or None
    has_mask = bool(report.get("has_signed_mask"))
    if has_mask:
        status = "AVAILABLE" if measurements is not None else "LEGACY_MASK"
    else:
        status = "NO_MASK" if report.get("signoff_request_sha256") else "LEGACY_NO_SNAPSHOT"
    provenance = (report.get("content") or {}).get("implicit_evaluation") or {}
    return {
        "has_signed_mask": has_mask, "signed_mask_status": status,
        "signed_mask_measurements": measurements, "measurement_available": measurements is not None,
        "volume": measurements.get("volume_ml") if measurements is not None else None,
        "clusters": measurements.get("clusters") if measurements is not None else None,
        "side": None, "territory": None, "diameter_mm": None, "surface_area_mm2": None,
        "dice_score": provenance.get("mask_dice_score") if measurements is not None else None,
        "mask_id": provenance.get("mask_source_id") if has_mask else None,
        "mask_type": provenance.get("mask_source_type") if has_mask else None,
        "mask_version": "Signed snapshot" if has_mask else "No signed mask",
        "mask_approval_status": None,
    }


_RECEIPT_COLUMNS = """r.content, r.signed_at, r.report_version, r.correction_reason,
    r.signed_mask_measurements, r.signoff_request_sha256, r.final_mask_data IS NOT NULL AS has_signed_mask"""


def _receipt(report):
    return {
        **{k: v for k, v in report["content"].items() if k != "document"}, **signed_snapshot_fields(report),
        "signed": report["signed_at"].isoformat() if report["signed_at"] else None,
        "report_version": report["report_version"], "correction_reason": report["correction_reason"],
    }


def save_signed_report(
    study_id: str, *, actor: str, display_name: str, body: SignOffRequest,
    initial_mask: bytes | None, final_mask: bytes | None, text_classification: str | None, request_hash: str,
) -> tuple[dict[str, Any], bool] | None:
    """Serialize releases through the study lock and append immutable signed versions."""
    correcting = isinstance(body, SignOffCorrectionRequest)
    with SessionLocal.begin() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        study = db.execute(text("""
            SELECT s.study_id, s.external_id, s.status, s.clinical_data, p.external_patient_ref
            FROM study s JOIN patient p ON p.patient_id = s.patient_id
            WHERE s.study_id = :id FOR UPDATE OF s
        """), {"id": study_uuid}).mappings().first() if study_uuid else None
        if study is None:
            return None
        study_uuid = study["study_id"]
        replay = db.execute(text(f"""
            SELECT {_RECEIPT_COLUMNS} FROM report r
            WHERE study_id = :study AND status = 'SIGNED' AND signoff_request_sha256 = :fingerprint
        """), {"study": study_uuid, "fingerprint": request_hash}).mappings().first()
        if replay is not None:
            return _receipt(replay), False
        previous = db.execute(text("""
            SELECT report_id, report_version, signed_by, content, approved_mask_id, initial_mask_data,
                   final_mask_data, mask_dimensions, mask_voxel_spacing_mm, signed_mask_measurements,
                   signed_mask_grid, mask_dice_score, mask_volume_delta_ml
            FROM report WHERE study_id = :study AND status = 'SIGNED'
            ORDER BY report_version DESC LIMIT 1 FOR UPDATE
        """), {"study": study_uuid}).mappings().first()
        clinical = dict(study["clinical_data"] or {})
        if not correcting and (previous is not None or "SignedOff" in (study["status"], clinical.get("case_state"))):
            raise ReportReleaseConflict("The report is already signed. Use the correction endpoint.")
        if correcting and (previous is None or previous["report_version"] != body.expected_report_version):
            raise ReportReleaseConflict("The current signed version differs from the correction request.")
        signer = db.execute(text("SELECT user_id FROM app_user WHERE username = :username"),
                            {"username": actor}).scalar_one()
        if correcting and previous["signed_by"] != signer:
            raise ReportCorrectionForbidden("Only the current signer can issue a correction.")

        snapshot, agreement = _release_mask(db, study_uuid, body, initial_mask, final_mask, previous)
        evaluation = {
            "mask_comparison_baseline": None, "mask_dice_score": None, "mask_volume_delta_ml": None,
            **agreement, "text_classification": text_classification,
        }
        content = {
            "id": study["external_id"], "status": "SignedOff", "case_state": "SignedOff",
            "signer": display_name, "clinical_note": body.final_clinical_note,
            "initial_suggested_text": body.initial_suggested_text, "final_clinical_note": body.final_clinical_note,
            "implicit_evaluation": evaluation,
        }
        prior = (previous["content"].get("document") or {}) if correcting else {}
        patient = {k: clinical.get(k) for k in (
            "patient", "age", "sex", "referrer", "indication", "scan_time", "hospital", "address"
        )}
        patient["patient_id"] = study["external_patient_ref"]
        content["document"] = {
            "patient": prior.get("patient", patient),
            "images": prior.get("images", {}) if correcting and final_mask is None
                      else freeze_images(db, study_uuid, snapshot),
        }
        if clinical.get("demo"):
            content["demo"] = True
        if correcting:
            content["supersedes_report_version"] = previous["report_version"]
        clinical.update({key: content[key] for key in (
            "case_state", "signer", "clinical_note", "initial_suggested_text", "final_clinical_note", "implicit_evaluation",
        )})
        if not correcting:
            clinical["treatment"] = "Decision pending"
        db.execute(text("""
            UPDATE study SET status = 'SignedOff', clinical_data = CAST(:clinical AS jsonb), updated_at = now()
            WHERE study_id = :study
        """), {"study": study_uuid, "clinical": json.dumps(clinical)})
        number = db.execute(text("SELECT COALESCE(MAX(report_version), 0) + 1 FROM report WHERE study_id = :study"),
                            {"study": study_uuid}).scalar_one()
        approved_mask_id = None
        suggestion_id = None
        if snapshot.get("final_mask_data") is not None:
            # Each signed version owns its frozen voxel data, including a
            # note-only correction. Never mark the editable source as approved.
            parent = body.mask_source_id if final_mask is not None else previous["approved_mask_id"]
            approved_mask_id = db.execute(text("""
                INSERT INTO segmentation_mask(
                    study_id, parent_mask_id, mask_type, version_no, approval_status, created_by, created_at
                ) VALUES (:study, :parent, 'SIGNED_SNAPSHOT', :version, 'APPROVED', :signer, clock_timestamp())
                RETURNING mask_id
            """), {"study": study_uuid, "parent": parent, "version": number, "signer": signer}).scalar_one()
            measurements = snapshot.get("signed_mask_measurements")
            if measurements:
                measurement_no = db.execute(text("""
                    INSERT INTO lesion_measurement(mask_id, lesion_volume, cluster_count)
                    VALUES (:mask, :volume, :clusters)
                    RETURNING measurement_no
                """), {"mask": approved_mask_id, "volume": measurements["volume_ml"],
                       "clusters": measurements["clusters"]}).scalar_one()
                if body.initial_suggested_text.strip():
                    suggestion_id = db.scalar(text("""
                        INSERT INTO diagnostic_suggestion(study_id, mask_id, measurement_no, suggested_text)
                        VALUES (:study, :mask, :number, :suggestion)
                        RETURNING suggestion_id
                    """), {"study": study_uuid, "mask": approved_mask_id, "number": measurement_no,
                           "suggestion": body.initial_suggested_text})
        inserted = db.execute(text(f"""
            INSERT INTO report AS r(
                study_id, approved_mask_id, suggestion_id, report_version, status, content, generated_at, signed_by, signed_at,
                initial_suggested_text, final_clinical_note, implicit_text_classification,
                initial_mask_data, final_mask_data, mask_dimensions, mask_voxel_spacing_mm,
                mask_dice_score, mask_volume_delta_ml, signed_mask_measurements, signed_mask_grid,
                signoff_request_sha256, supersedes_report_id, correction_reason
            ) VALUES (
                :study, :approved_mask, :suggestion, :version, 'SIGNED', CAST(:content AS jsonb), now(), :signer, now(),
                :initial_text, :final_text, :classification, :initial_mask, :final_mask, :dimensions, :spacing,
                :dice, :delta, CAST(:measurements AS jsonb), CAST(:grid AS jsonb), :fingerprint, :supersedes, :reason
            )
            RETURNING r.report_id, {_RECEIPT_COLUMNS}
        """), {
            "study": study_uuid, "approved_mask": approved_mask_id, "version": number, "suggestion": suggestion_id,
            "content": json.dumps(content), "signer": signer,
            "initial_text": body.initial_suggested_text, "final_text": body.final_clinical_note,
            "classification": text_classification, "initial_mask": snapshot.get("initial_mask_data"),
            "final_mask": snapshot.get("final_mask_data"),
            "dimensions": list(snapshot["mask_dimensions"]) if snapshot.get("mask_dimensions") is not None else None,
            "spacing": snapshot.get("mask_voxel_spacing_mm"),
            "dice": snapshot.get("mask_dice_score"), "delta": snapshot.get("mask_volume_delta_ml"),
            "measurements": json.dumps(snapshot["signed_mask_measurements"]) if snapshot.get("signed_mask_measurements") is not None else None,
            "grid": json.dumps(snapshot["signed_mask_grid"]) if snapshot.get("signed_mask_grid") is not None else None,
            "fingerprint": request_hash, "supersedes": previous["report_id"] if correcting else None,
            "reason": body.correction_reason.strip() if correcting else None,
        }).mappings().one()
        db.execute(text("""
            INSERT INTO audit_log(user_id, study_id, action, entity_type, entity_id, payload_snapshot)
            VALUES (:signer, :study, :action, 'report', :report, CAST(:payload AS jsonb))
        """), {
            "signer": signer, "study": study_uuid, "report": inserted["report_id"],
            "action": "SIGN_OFF_CORRECTION" if correcting else "SIGN_OFF",
            "payload": json.dumps({"report_version": number, "supersedes_version": body.expected_report_version if correcting else None}),
        })
        return _receipt(inserted), True


def get_signed_report(study_id: str, version: int | None = None, *, include_mask: bool = False, include_document: bool = False) -> dict[str, Any] | None:
    mask_columns = ", r.final_mask_data, r.mask_dimensions, r.mask_voxel_spacing_mm, r.signed_mask_grid" if include_mask else ""
    with SessionLocal() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        if study_uuid is None:
            return None
        report = db.execute(text(f"""
            SELECT {_RECEIPT_COLUMNS} {mask_columns} FROM report r
            WHERE r.status = 'SIGNED'
                AND r.study_id = :study
                AND (CAST(:version AS integer) IS NULL OR r.report_version = :version)
            ORDER BY r.report_version DESC LIMIT 1
        """), {"study": study_uuid, "version": version}).mappings().first()
        if report is None:
            return None
        if include_mask:
            return dict(report)
        receipt = _receipt(report)
        if include_document:
            receipt["document"] = report["content"].get("document") or {}
        return receipt
