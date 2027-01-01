import base64
import hashlib
import json
import sys
from pathlib import Path
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text

from app.db import domain
from app.db.session import SessionLocal
from app.db.study_lookup import resolve_study_uuid
from app.schemas.mask_schema import MaskApproval, MaskRevisionRequest, MaskType
from app.services.critical_findings import revise_findings
from app.services.event_publisher import publish
from app.services.imaging_sources import MRI_MODALITIES, local_isles_file, resolve_storage_url
from app.services.mask_snapshot import decode_mask, grid_matches, measure_mask, source_grid_matches, validate_geometry, voxel_volume_ml

# The documented API launch directory is apps/server.
_ROOT = str(Path(__file__).resolve().parents[4])
if _ROOT not in sys.path:
    sys.path.append(_ROOT)
from apps.ai_pipeline.pipeline.clinical_output import enrich_revision


def _revision_sources(rows, dwi):
    """Use byte-verified local ISLES files only, never arbitrary URLs from a request."""
    paths = []
    for modality in MRI_MODALITIES:
        candidates = [r for r in rows if r["modality"] == modality and r["bucket"] == "isles-2022"]
        if modality == "DWI":
            candidates = [r for r in candidates if r["storage_object_id"] == dwi["storage_object_id"]]
        if len(candidates) != 1:
            return None
        row = candidates[0]
        key = row["object_key"] or ""
        if not key.endswith("_" + {"DWI": "dwi", "ADC": "adc", "FLAIR": "FLAIR"}[modality] + ".nii.gz"):
            return None
        path = local_isles_file(key)
        if not path:
            path = local_isles_file(key, root=Path(_ROOT) / "src/data/ISLES-2022")
        if not path or not row["file_hash"]:
            return None
        try:
            with path.open("rb") as stream:
                if hashlib.file_digest(stream, "sha256").hexdigest() != row["file_hash"].lower():
                    return None
        except OSError:
            return None
        paths.append(path)
    return paths if len({p.name.split("_")[0] for p in paths}) == 1 else None


def get_mask(study_id: str) -> dict:
    study = domain.get_study(study_id)
    if not study:
        raise HTTPException(status_code=404, detail="Study not found")
    return {
        "study_id": study_id,
        "mask_id": study.get("mask_id"),
        "mask_type": study.get("mask_type"),
        "approval_status": study.get("mask_approval_status"),
        "version": study.get("mask_version"),
        "revised": study.get("mask_type") == MaskType.HUMAN_REVISION,
        "volume_ml": study.get("volume") if study.get("measurement_available") else None,
        "revision_reason": study.get("mask_revision_reason"),
    }


def _decode_snapshot(body: MaskRevisionRequest) -> tuple[bytes, bytes, dict[str, int | float]]:
    if not body.revision_reason.strip():
        raise HTTPException(status_code=422, detail="A revision reason is required.")
    try:
        size = validate_geometry(body.dimensions, body.voxel_spacing_mm)
        compressed, mask = decode_mask(body.gzip_base64, "gzip", size)
        measurements = measure_mask(mask, body.dimensions, voxel_volume_ml(body.dwi_grid.affine))
    except ValueError as error:
        raise HTTPException(status_code=422, detail=str(error)) from error
    return compressed, mask, measurements


def get_latest_revision(study_id: str) -> dict | None:
    with SessionLocal() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        row = db.execute(text("""
            SELECT sm.mask_id, sm.mask_type, sm.approval_status, sm.parent_mask_id,
                   parent.mask_type AS parent_mask_type, sm.version_no, snap.revision_reason, snap.tool,
                   snap.gzip_data, snap.dimensions, snap.voxel_spacing_mm, snap.dwi_grid
            FROM study st
            JOIN segmentation_mask sm ON sm.study_id = st.study_id
            JOIN mask_revision_snapshot snap ON snap.mask_id = sm.mask_id
            LEFT JOIN segmentation_mask parent ON parent.mask_id = sm.parent_mask_id
            WHERE st.study_id = :study_id
              AND sm.mask_type = 'HUMAN_REVISION'
            ORDER BY sm.version_no DESC, sm.created_at DESC
            LIMIT 1
        """), {"study_id": study_uuid}).mappings().first() if study_uuid else None
    if row is None:
        return None
    return {
        "mask_id": row["mask_id"],
        "mask_type": row["mask_type"],
        "approval_status": row["approval_status"],
        "parent_mask_id": row["parent_mask_id"],
        "parent_mask_type": row["parent_mask_type"],
        "version_no": row["version_no"],
        "revision_reason": row["revision_reason"],
        "tool": row["tool"],
        "gzip_base64": base64.b64encode(row["gzip_data"]).decode("ascii"),
        "dimensions": tuple(row["dimensions"]),
        "voxel_spacing_mm": tuple(row["voxel_spacing_mm"]),
        "dwi_grid": row["dwi_grid"],
    }


def revise_mask(study_id: str, body: MaskRevisionRequest, actor: str) -> dict:
    compressed, mask_data, measurements = _decode_snapshot(body)
    volume_ml = measurements["volume_ml"]
    clusters = measurements["clusters"]
    new_mask_id = uuid4()
    with SessionLocal.begin() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        study = db.execute(text("""
            SELECT st.study_id, st.status, st.clinical_data, st.clinical_data->>'case_state' AS case_state
            FROM study st WHERE st.study_id = :study_id FOR UPDATE
        """), {"study_id": study_uuid}).mappings().first() if study_uuid else None
        if study is None:
            raise HTTPException(status_code=404, detail="Study not found")
        if study["status"] == "SignedOff" or study["case_state"] == "SignedOff":
            raise HTTPException(status_code=409, detail="A signed-off study cannot be edited.")
        is_signed = db.execute(text("""
            SELECT EXISTS (
                SELECT 1 FROM report WHERE study_id = :study AND status = 'SIGNED'
            )
        """), {"study": study["study_id"]}).scalar_one()
        if is_signed:
            raise HTTPException(status_code=409, detail="A signed-off study cannot be edited.")

        current = domain.current_mask(db, study["study_id"])
        if current is None:
            raise HTTPException(status_code=409, detail="No mask is available for revision.")
        if (current["mask_id"], current["version_no"]) != (body.expected_parent_mask_id, body.expected_parent_version_no):
            raise HTTPException(status_code=409, detail="The mask changed in another session. Reload the study.")
        parent_type = MaskType(current["mask_type"])
        if parent_type == MaskType.DATASET_REFERENCE:
            if not body.create_working_copy or current["approval_status"] != MaskApproval.REFERENCE:
                raise HTTPException(status_code=409, detail="Create a working copy to edit the dataset reference.")
        elif body.create_working_copy or current["approval_status"] != MaskApproval.DRAFT:
            raise HTTPException(status_code=409, detail="Only a draft mask can be revised directly.")

        dwi = domain.registered_dwi_grid(db, study["study_id"])
        if not grid_matches(body.dwi_grid, body.dimensions, body.voxel_spacing_mm, dwi):
            raise HTTPException(status_code=409, detail="The edited mask does not match the registered DWI grid.")
        if not source_grid_matches(current, dwi):
            raise HTTPException(status_code=409, detail="The parent mask belongs to a different DWI grid.")


        version_no = db.execute(text("""
            SELECT COALESCE(MAX(version_no), 0) + 1
            FROM segmentation_mask WHERE study_id = :study
        """), {"study": study["study_id"]}).scalar_one()
        user_id = db.execute(text("""
            SELECT user_id FROM app_user WHERE username = :actor
        """), {"actor": actor}).scalar_one_or_none()
        if user_id is None:
            raise HTTPException(status_code=401, detail="Authenticated user was not found.")

        version = f"Revision {version_no:02d}"
        reason = body.revision_reason.strip()
        sources = db.execute(text("""
            SELECT upper(btrim(coalesce(nullif(btrim(se.sequence_type), ''), se.modality))) AS modality,
                   so.file_url, so.bucket, so.object_key, so.storage_object_id, so.file_hash
            FROM series se
            JOIN storage_object so ON so.series_id = se.series_id
            WHERE se.study_id = :study
        """), {"study": study["study_id"]}).mappings().all()
        metrics = enrich_revision(mask_data, body.dimensions, dwi["affine"], measurements,
                                  source_paths=_revision_sources(sources, dwi))
        available = {
            source["modality"] for source in sources
            if resolve_storage_url(source["file_url"], source["bucket"], source["object_key"])
        }
        clinical_data = study["clinical_data"] or {}
        findings, alerts = revise_findings(
            clinical_data.get("findings"), body.reviewed_findings, volume_ml,
            has_stroke_sequences=all(modality in available for modality in MRI_MODALITIES),
        )
        findings["automated_measurements"] = {
            **metrics["automated_measurements"], "mask_id": str(new_mask_id),
        }
        critical_alerts = [alert.model_dump() for alert in alerts]
        previous_alerts = clinical_data.get("clinical_alerts")
        other_alerts = [
            alert for alert in previous_alerts
            if isinstance(alert, dict) and str(alert.get("severity")).upper() != "CRITICAL"
        ] if isinstance(previous_alerts, list) else []
        db.execute(text("""
            INSERT INTO segmentation_mask(
                mask_id, study_id, parent_mask_id, mask_type, version_no,
                object_key, approval_status, created_by
            )
            VALUES (
                :mask_id, :study, :parent_mask_id, 'HUMAN_REVISION', :version_no,
                :object_key, 'DRAFT', :user_id
            )
        """), {
            "mask_id": new_mask_id,
            "study": study["study_id"],
            "parent_mask_id": current["mask_id"],
            "version_no": version_no,
            "object_key": f"db-mask-revision/{new_mask_id}",
            "user_id": user_id,
        })
        content_sha256 = hashlib.sha256(mask_data).hexdigest()
        db.execute(text("""
            INSERT INTO mask_revision_snapshot(
                mask_id, gzip_data, dimensions, voxel_spacing_mm, revision_reason, tool, content_sha256, dwi_grid
            )
            VALUES (:mask_id, :gzip_data, :dimensions, :spacing, :reason, :tool, :sha256, CAST(:grid AS jsonb))
        """), {
            "mask_id": new_mask_id,
            "gzip_data": compressed,
            "dimensions": list(body.dimensions),
            "spacing": list(body.voxel_spacing_mm),
            "reason": reason,
            "tool": body.tool,
            "sha256": content_sha256,
            "grid": body.dwi_grid.model_dump_json(),
        })
        db.execute(text("""
            INSERT INTO lesion_measurement(mask_id, measurement_no, lesion_volume, cluster_count, laterality,
                                           vascular_territory, diameter, surface_area)
            VALUES (:mask_id, 1, :lesion_volume_ml, :cluster_count, :laterality,
                    :vascular_territory, :diameter_mm, :surface_area_mm2)
        """), {"mask_id": new_mask_id, **metrics})
        db.execute(text("""
            INSERT INTO diagnostic_suggestion(study_id, mask_id, measurement_no, suggested_text)
            VALUES (:study, :mask_id, 1, :suggested_text)
        """), {"study": study["study_id"], "mask_id": new_mask_id, "suggested_text": metrics["suggested_text"]})
        db.execute(text("""
            UPDATE study
            SET clinical_data = coalesce(clinical_data, '{}'::jsonb) || CAST(:geometry AS jsonb) || jsonb_build_object(
                    'mask_version', CAST(:version AS text), 'mask_revision_reason', CAST(:reason AS text),
                    'volume', CAST(:volume_ml AS double precision), 'progress', 'in_progress',
                    'findings', CAST(:findings AS jsonb), 'clinical_alerts', CAST(:alerts AS jsonb)
                ),
                updated_at = now()
            WHERE study_id = :study
        """), {
            "study": study["study_id"],
            "version": version,
            "geometry": json.dumps({
                "clusters": clusters, "side": metrics["laterality"], "territory": metrics["vascular_territory"],
                "diameter_mm": metrics["diameter_mm"], "surface_area_mm2": metrics["surface_area_mm2"],
            }),
            "reason": reason,
            "volume_ml": volume_ml,
            "findings": json.dumps(findings),
            "alerts": json.dumps([*other_alerts, *critical_alerts]),
        })
        db.execute(text("""
            INSERT INTO audit_log(user_id, study_id, action, entity_type, entity_id, payload_snapshot)
            VALUES (:user_id, :study, 'MASK_REVISED', 'segmentation_mask', :mask_id, CAST(:payload AS jsonb))
        """), {
            "study": study["study_id"],
            "user_id": user_id,
            "mask_id": new_mask_id,
            "payload": json.dumps({
                "study_id": study_id,
                "parent_mask_id": str(current["mask_id"]),
                "parent_mask_type": parent_type,
                "revision_reason": reason,
                "tool": body.tool,
                "volume_ml": volume_ml,
                "content_sha256": content_sha256,
            }),
        })

    publish("MaskRevised", {"study_id": study_id, "actor": actor, "mask_id": str(new_mask_id)})
    return {
        "study_id": study_id,
        "mask_id": new_mask_id,
        "parent_mask_id": current["mask_id"],
        "parent_mask_type": parent_type,
        "mask_type": MaskType.HUMAN_REVISION,
        "approval_status": MaskApproval.DRAFT,
        "version": version,
        "version_no": version_no,
        "volume_ml": volume_ml,
        "clusters": clusters,
        "revision_reason": reason,
        "tool": body.tool,
        "dimensions": body.dimensions,
        "voxel_spacing_mm": body.voxel_spacing_mm,
        "findings": findings,
        "clinical_alerts": critical_alerts,
    }
