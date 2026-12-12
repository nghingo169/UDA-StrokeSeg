from __future__ import annotations

from pathlib import Path, PurePosixPath
from typing import Any
from uuid import UUID

from fastapi import APIRouter, HTTPException, Response
from fastapi.responses import FileResponse
from sqlalchemy import text

from app.api.study_access import ClinicalReader, can_read_working_mask, require_working_mask, resolve_study_id
from app.core.config import settings
from app.db.session import SessionLocal
from app.schemas.mask_schema import MaskApproval, MaskType
from app.services.sign_off_service import get_signed_mask

router = APIRouter(prefix="/series", tags=["series"])

_DEFAULT_STORAGE_BUCKET = "isles-2022"


@router.get(
    "/inference-artifacts/{task_id}/{attempt_id}/mask.nii.gz",
)
def inference_artifact(
    task_id: UUID, attempt_id: UUID, user: ClinicalReader, consultation_id: str | None = None,
) -> FileResponse:
    if settings.inference_artifact_dir is None:
        raise HTTPException(status_code=404, detail="Inference artifact not found")
    key = f"{task_id}/{attempt_id}/mask.nii.gz"
    with SessionLocal() as db:
        study_uuid = db.execute(text("""
            SELECT study_id FROM inference_task WHERE task_id = :task AND status = 'COMPLETED'
                AND output_metadata->>'artifact_key' = :key
        """), {"task": task_id, "key": key}).scalar_one_or_none()
        if study_uuid is None:
            raise HTTPException(status_code=404, detail="Inference artifact not found")
        require_working_mask(db, study_uuid, user, consultation_id)
    path = settings.inference_artifact_dir / key
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Inference artifact not found")
    return FileResponse(path, media_type="application/gzip", headers={"Cache-Control": "private, no-store"})


@router.get(
    "/local-files/{object_key:path}",
)
def local_demo_file(object_key: str, user: ClinicalReader, consultation_id: str | None = None) -> FileResponse:
    root = settings.isles_data_root
    if not settings.demo_mode or root is None:
        raise HTTPException(status_code=404, detail="Local demo imaging is not configured")

    key = PurePosixPath(object_key)
    if key.is_absolute() or ".." in key.parts or ":" in object_key or chr(92) in object_key:
        raise HTTPException(status_code=404, detail="Imaging file not found")

    with SessionLocal() as db:
        linked = db.execute(text("""
            SELECT se.study_id, false AS is_mask FROM storage_object so
            JOIN series se ON se.series_id = so.series_id WHERE so.object_key = :key
            UNION
            SELECT sm.study_id, true FROM segmentation_mask sm WHERE sm.object_key = :key
        """), {"key": key.as_posix()}).mappings().all()
        if len(linked) != 1:
            raise HTTPException(status_code=404, detail="Imaging file not found")
        entry = linked[0]
        if entry["is_mask"]:
            require_working_mask(db, entry["study_id"], user, consultation_id)
        else:
            can_read_working_mask(db, entry["study_id"], user, consultation_id)

    try:
        resolved_root = root.resolve(strict=True)
        path = (resolved_root / Path(*key.parts)).resolve(strict=True)
        path.relative_to(resolved_root)
    except (OSError, ValueError):
        raise HTTPException(status_code=404, detail="Imaging file not found") from None
    if not path.is_file():
        raise HTTPException(status_code=404, detail="Imaging file not found")
    return FileResponse(path, headers={"Cache-Control": "private, no-store"})


def _resolve_storage_url(
    file_url: str | None,
    bucket: str | None,
    object_key: str | None,
) -> str | None:
    if file_url and str(file_url).strip():
        return str(file_url).strip()
    if object_key and str(object_key).strip():
        raw_key = str(object_key).strip()
        if raw_key.startswith(("http://", "https://")):
            return raw_key

        bucket_name = (str(bucket).strip() if bucket else "") or _DEFAULT_STORAGE_BUCKET
        clean_key = raw_key.lstrip("/")
        if clean_key.startswith(f"{bucket_name}/"):
            clean_key = clean_key[len(bucket_name) + 1 :]

        isles_base = settings.isles_base_url.rstrip("/")
        if isles_base:
            return f"{isles_base}/{clean_key}"
    return None


@router.get("/{study_id}")
def list_series(
    study_id: str, response: Response, user: ClinicalReader, consultation_id: str | None = None,
) -> dict[str, Any]:
    response.headers["Cache-Control"] = "private, no-store"
    series_sql = text("""
        SELECT
            st.study_id::text AS db_study_id,
            COALESCE(st.accession_no, st.accession_number, st.external_id) AS accession_no,
            se.series_id::text AS series_id,
            se.series_instance_uid,
            se.modality,
            se.sequence_type,
            se.series_number,
            se.slice_thickness,
            se.file_count,
            se.metadata,
            se.affine_matrix,
            se.repetition_time_tr,
            se.echo_time_te,
            se.pixel_spacing,
            se.voxel_spacing,
            so.storage_object_id::text AS storage_object_id,
            so.bucket,
            so.object_key,
            so.file_size,
            so.file_hash,
            so.mime_type,
            so.location,
            so.file_url,
            so.file_type
        FROM study st
        JOIN series se ON se.study_id = st.study_id
        LEFT JOIN storage_object so ON so.series_id = se.series_id
        WHERE st.study_id = :study_id
        ORDER BY se.series_number ASC NULLS LAST, se.sequence_type ASC
    """)

    mask_sql = text("""
        SELECT
            sm.mask_id::text AS mask_id,
            sm.task_id::text AS task_id,
            sm.mask_type,
            sm.parent_mask_id::text AS parent_mask_id,
            parent.mask_type AS parent_mask_type,
            sm.version_no,
            sm.object_key,
            it.output_metadata->>'artifact_key' AS artifact_key,
            sm.approval_status,
            sm.dice_score,
            sm.created_at
        FROM segmentation_mask sm
        LEFT JOIN segmentation_mask parent ON parent.mask_id = sm.parent_mask_id
        LEFT JOIN inference_task it ON it.task_id = sm.task_id AND it.status = 'COMPLETED'
        WHERE sm.study_id = :db_study_id
          AND sm.object_key IS NOT NULL
           AND sm.mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
        ORDER BY (sm.mask_type = 'DATASET_REFERENCE'), sm.version_no DESC NULLS LAST,
                  sm.created_at DESC NULLS LAST, sm.mask_id
        LIMIT 1
    """)

    with SessionLocal() as db:
        db_study_uuid = resolve_study_id(db, study_id)
        include_working_mask = can_read_working_mask(db, db_study_uuid, user, consultation_id)
        rows = db.execute(series_sql, {"study_id": db_study_uuid}).mappings().all()
        if not rows:
            return {"study_id": study_id.strip(), "series": []}

        accession_no = rows[0]["accession_no"] or study_id
        mask_row = db.execute(mask_sql, {"db_study_id": db_study_uuid}).mappings().first() if include_working_mask else None

    series_items: list[dict[str, Any]] = []
    detected_slices: int | None = None

    for row in rows:
        sequence = str(row["sequence_type"] or row["modality"] or "").strip().upper()
        slices = int(row["file_count"]) if row["file_count"] is not None else None
        if slices is not None and detected_slices is None:
            detected_slices = slices

        resolved_url = _resolve_storage_url(row["file_url"], row["bucket"], row["object_key"])

        item: dict[str, Any] = {
            "series_id": row["series_id"],
            "series_instance_uid": row["series_instance_uid"],
            "modality": sequence,
            "raw_modality": row["modality"],
            "sequence_type": row["sequence_type"],
            "series_number": row["series_number"],
            "slice_thickness": float(row["slice_thickness"]) if row["slice_thickness"] is not None else None,
            "file_count": slices,
            "metadata": row["metadata"],
            "affine_matrix": row["affine_matrix"],
            "repetition_time_tr": float(row["repetition_time_tr"]) if row["repetition_time_tr"] is not None else None,
            "echo_time_te": float(row["echo_time_te"]) if row["echo_time_te"] is not None else None,
            "pixel_spacing": row["pixel_spacing"],
            "voxel_spacing": row["voxel_spacing"],
            "storage_object_id": row["storage_object_id"],
            "bucket": row["bucket"],
            "object_key": row["object_key"],
            "file_size": row["file_size"],
            "file_hash": row["file_hash"],
            "mime_type": row["mime_type"],
            "location": row["location"],
            "file_url": resolved_url,
            "file_type": row["file_type"],
            "status": "ready" if resolved_url else "missing",
        }
        if slices is not None:
            item["slices"] = slices

        series_items.append(item)

    if mask_row:
        mask_type = MaskType(mask_row["mask_type"])
        mask_url = (
            None
            if mask_type == MaskType.HUMAN_REVISION
            else _resolve_storage_url(None, _DEFAULT_STORAGE_BUCKET, mask_row["object_key"])
        )
        if settings.inference_artifact_dir is not None and mask_row["artifact_key"]:
            mask_url = f"{settings.api_prefix}/series/inference-artifacts/{mask_row['artifact_key']}"
        mask_item: dict[str, Any] = {
            "series_id": mask_row["mask_id"],
            "mask_id": mask_row["mask_id"],
            "task_id": mask_row["task_id"],
            "modality": "MASK",
            "mask_type": mask_type,
            "parent_mask_id": mask_row["parent_mask_id"],
            "parent_mask_type": mask_row["parent_mask_type"],
            "version_no": mask_row["version_no"],
            "object_key": mask_row["object_key"],
            "approval_status": mask_row["approval_status"],
            "dice_score": float(mask_row["dice_score"]) if mask_row["dice_score"] is not None else None,
            "file_url": mask_url,
            "status": "ready" if mask_url or mask_type == MaskType.HUMAN_REVISION else "missing",
            "editable": mask_type != MaskType.DATASET_REFERENCE and mask_row["approval_status"] == MaskApproval.DRAFT,
        }
        if detected_slices is not None:
            mask_item["slices"] = detected_slices
        series_items.append(mask_item)

    return {
        "study_id": accession_no,
        "series": series_items,
    }


@router.get("/{study_id}/signed-mask")
def signed_mask(study_id: str, response: Response, user: ClinicalReader) -> dict[str, Any]:
    response.headers["Cache-Control"] = "no-store"
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
        can_read_working_mask(db, study_uuid, user)
    return {"mask": get_signed_mask(str(study_uuid))}
