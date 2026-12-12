import base64
import gzip
import hashlib
import json
import math
import zlib
from io import BytesIO
from uuid import uuid4

from fastapi import HTTPException
from sqlalchemy import text

from app.db import domain
from app.db.session import SessionLocal
from app.schemas.mask_schema import MaskApproval, MaskRevisionRequest, MaskType
from app.services.event_publisher import publish

MAX_MASK_VOXELS = 32_000_000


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


def _decode_snapshot(body: MaskRevisionRequest) -> tuple[bytes, bytes, float]:
    dimensions = body.dimensions
    voxel_count = math.prod(dimensions)
    if any(size < 1 for size in dimensions) or voxel_count > MAX_MASK_VOXELS:
        raise HTTPException(status_code=422, detail="Mask dimensions are invalid or exceed the demo limit.")
    if any(not math.isfinite(spacing) or spacing <= 0 for spacing in body.voxel_spacing_mm):
        raise HTTPException(status_code=422, detail="Voxel spacing must contain three positive finite values.")
    if not body.revision_reason.strip():
        raise HTTPException(status_code=422, detail="A revision reason is required.")

    try:
        compressed = base64.b64decode(body.gzip_base64, validate=True)
        with gzip.GzipFile(fileobj=BytesIO(compressed), mode="rb") as stream:
            mask = stream.read(voxel_count + 1)
    except (ValueError, OSError, EOFError, zlib.error) as error:
        raise HTTPException(status_code=422, detail="Mask snapshot must be valid base64-encoded gzip data.") from error
    if len(mask) != voxel_count:
        raise HTTPException(status_code=422, detail="Mask snapshot length does not match its dimensions.")
    if mask.count(0) + mask.count(1) != voxel_count:
        raise HTTPException(status_code=422, detail="Mask snapshot must contain only binary values 0 and 1.")

    voxel_volume_ml = math.prod(body.voxel_spacing_mm) / 1000
    volume_ml = round(mask.count(1) * voxel_volume_ml, 4)
    return compressed, mask, volume_ml


def get_latest_revision(study_id: str) -> dict | None:
    with SessionLocal() as db:
        row = db.execute(text("""
            SELECT sm.mask_id, sm.mask_type, sm.approval_status, sm.parent_mask_id,
                   parent.mask_type AS parent_mask_type, sm.version_no, snap.revision_reason, snap.tool,
                   snap.gzip_data, snap.dimensions, snap.voxel_spacing_mm
            FROM study st
            JOIN segmentation_mask sm ON sm.study_id = st.study_id
            JOIN mask_revision_snapshot snap ON snap.mask_id = sm.mask_id
            LEFT JOIN segmentation_mask parent ON parent.mask_id = sm.parent_mask_id
            WHERE (st.external_id = :study_id OR st.accession_no = :study_id
                   OR st.study_id::text = :study_id)
              AND sm.mask_type = 'HUMAN_REVISION'
            ORDER BY sm.version_no DESC, sm.created_at DESC
            LIMIT 1
        """), {"study_id": study_id}).mappings().first()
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
    }


def revise_mask(study_id: str, body: MaskRevisionRequest, actor: str) -> dict:
    compressed, mask_data, volume_ml = _decode_snapshot(body)
    new_mask_id = uuid4()
    with SessionLocal.begin() as db:
        study = db.execute(text("""
            SELECT st.study_id, st.status, st.clinical_data->>'case_state' AS case_state
            FROM study st
            WHERE st.external_id = :study_id OR st.accession_no = :study_id
                OR st.study_id::text = :study_id
            FOR UPDATE
        """), {"study_id": study_id}).mappings().first()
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

        current = db.execute(text("""
            SELECT sm.mask_id, sm.version_no, sm.mask_type, sm.approval_status,
                   it.output_metadata->'shape' AS output_shape,
                   it.output_metadata->'voxel_spacing_mm' AS output_spacing,
                   snap.dimensions AS snapshot_dimensions,
                   snap.voxel_spacing_mm AS snapshot_spacing
            FROM segmentation_mask sm
            LEFT JOIN inference_task it ON it.task_id = sm.task_id
            LEFT JOIN mask_revision_snapshot snap ON snap.mask_id = sm.mask_id
            WHERE sm.study_id = :study AND sm.mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
                AND sm.object_key IS NOT NULL
            ORDER BY (sm.mask_type = 'DATASET_REFERENCE'), sm.version_no DESC, sm.created_at DESC, sm.mask_id
            LIMIT 1
            FOR UPDATE OF sm
        """), {"study": study["study_id"]}).mappings().first()
        if current is None:
            raise HTTPException(status_code=409, detail="No mask is available for revision.")
        if current["mask_id"] != body.expected_parent_mask_id:
            raise HTTPException(status_code=409, detail="The mask changed in another session. Reload the study.")
        parent_type = MaskType(current["mask_type"])
        if parent_type == MaskType.DATASET_REFERENCE:
            if not body.create_working_copy or current["approval_status"] != MaskApproval.REFERENCE:
                raise HTTPException(status_code=409, detail="Create a working copy to edit the dataset reference.")
        elif body.create_working_copy or current["approval_status"] != MaskApproval.DRAFT:
            raise HTTPException(status_code=409, detail="Only a draft mask can be revised directly.")

        expected_dimensions = current["snapshot_dimensions"] or current["output_shape"]
        if expected_dimensions and tuple(expected_dimensions) != body.dimensions:
            raise HTTPException(status_code=409, detail="The edited mask geometry does not match its parent.")
        expected_spacing = current["snapshot_spacing"] or current["output_spacing"]
        if parent_type == MaskType.DATASET_REFERENCE:
            dwi = db.execute(text("""
                SELECT metadata->'dims' AS dimensions, voxel_spacing AS spacing
                FROM series WHERE study_id = :study AND upper(sequence_type) = 'DWI'
                ORDER BY series_number NULLS LAST, series_id LIMIT 1
            """), {"study": study["study_id"]}).mappings().first()
            if dwi is not None:
                expected_dimensions, expected_spacing = dwi["dimensions"], dwi["spacing"]
        if expected_spacing and any(
            abs(float(expected) - actual) > 1e-3
            for expected, actual in zip(expected_spacing, body.voxel_spacing_mm)
        ):
            raise HTTPException(status_code=409, detail="The edited mask spacing does not match its parent.")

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
                mask_id, gzip_data, dimensions, voxel_spacing_mm, revision_reason, tool, content_sha256
            )
            VALUES (:mask_id, :gzip_data, :dimensions, :spacing, :reason, :tool, :sha256)
        """), {
            "mask_id": new_mask_id,
            "gzip_data": compressed,
            "dimensions": list(body.dimensions),
            "spacing": list(body.voxel_spacing_mm),
            "reason": reason,
            "tool": body.tool,
            "sha256": content_sha256,
        })
        db.execute(text("""
            INSERT INTO lesion_measurement(mask_id, lesion_volume, laterality, vascular_territory)
            VALUES (:mask_id, :volume_ml, 'Undetermined', '-')
        """), {"mask_id": new_mask_id, "volume_ml": volume_ml})
        db.execute(text("""
            UPDATE study
            SET clinical_data = clinical_data || jsonb_build_object(
                    'mask_version', CAST(:version AS text), 'mask_revision_reason', CAST(:reason AS text),
                    'volume', CAST(:volume_ml AS double precision), 'progress', 'in_progress'
                ),
                updated_at = now()
            WHERE study_id = :study
        """), {
            "study": study["study_id"],
            "version": version,
            "reason": reason,
            "volume_ml": volume_ml,
        })
        db.execute(text("""
            INSERT INTO audit_log(user_id, action, entity_type, entity_id, payload_snapshot)
            VALUES (:user_id, 'MASK_REVISED', 'segmentation_mask', :mask_id, CAST(:payload AS jsonb))
        """), {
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
        "revision_reason": reason,
        "tool": body.tool,
        "dimensions": body.dimensions,
        "voxel_spacing_mm": body.voxel_spacing_mm,
    }
