from __future__ import annotations

import base64
import hashlib
from pathlib import Path, PurePosixPath
from typing import Any
from uuid import UUID

from fastapi import APIRouter, HTTPException, Query, Response
from fastapi.responses import FileResponse
from sqlalchemy import text

from app.api.study_access import ClinicalReader, ImagingReader, can_read_working_mask, require_working_mask, resolve_study_id
from app.core.config import settings
from app.db.session import read_session
from app.schemas import responses as out
from app.schemas.mask_schema import MaskApproval, MaskType
from app.services.imaging_sources import local_isles_file, imaging_url
from app.services.sign_off_service import get_signed_mask

router = APIRouter(prefix="/series", tags=["series"])

@router.get(
    "/local-files/{kind}/{object_id}",
    summary="Download a local imaging file",
    description="Radiologists and authorized physicians can download gzip data. Working masks require radiologist access or consultation membership.",
    response_class=FileResponse,
    responses={**out.errors(401, 403, 404, 503), 200: out.GZIP_RESPONSE},
)
def local_file(kind: str, object_id: UUID, user: ImagingReader, consultation_id: str | None = None) -> Response:
    if kind == "series":
        query = """
            SELECT se.study_id, se.sequence_type, se.modality, so.object_key, so.bucket, so.file_hash FROM storage_object so
            JOIN series se ON se.series_id = so.series_id
            WHERE so.storage_object_id = :id
        """
    elif kind == "mask":
        query = """
            SELECT study_id, object_key, mask_type FROM segmentation_mask
            WHERE mask_id = :id AND mask_type IN ('DATASET_REFERENCE','AI_DRAFT','HUMAN_REVISION')
        """
    else:
        raise HTTPException(status_code=404, detail="Unknown imaging source")
    with read_session() as db:
        row = db.execute(text(query), {"id": object_id}).mappings().first()
        if not row:
            raise HTTPException(status_code=404, detail="Unknown imaging source")
        if kind == "mask":
            require_working_mask(db, row["study_id"], user, consultation_id)
        else:
            can_read_working_mask(db, row["study_id"], user, consultation_id,
                                  original_series=str(row["sequence_type"] or row["modality"]).upper() in {"DWI", "ADC", "FLAIR"})
        stored = db.execute(text("SELECT state FROM app_state WHERE state_key=:key"),
                            {"key": f"imaging:{kind}:{object_id}"}).scalar_one_or_none()
        if stored and stored["key"] == row["object_key"]:
            data = base64.b64decode(stored["gzip"], validate=True)
            digest = hashlib.sha256(data).hexdigest()
            if digest != stored["sha256"] or (kind == "series" and digest != row["file_hash"]):
                raise HTTPException(status_code=503, detail="Imaging checksum mismatch")
            return Response(data, media_type="application/gzip", headers={"Cache-Control":"private, no-store"})
        if row.get("bucket", "isles-2022") != "isles-2022" or row.get("mask_type", "DATASET_REFERENCE") != "DATASET_REFERENCE":
            raise HTTPException(status_code=404, detail="MRI file unavailable")
        path = local_isles_file(row["object_key"])
    if path is None:
        raise HTTPException(status_code=404, detail="MRI file unavailable")
    return FileResponse(path, media_type="application/gzip", headers={"Cache-Control": "private, no-store"})


@router.get(
    "/inference-artifacts/{task_id}/{attempt_id}/mask.nii.gz",
    summary="Download a completed inference mask",
    description="Radiologists or consultation members with clinical access can retrieve the matching completed task artifact.",
    response_class=FileResponse,
    responses={**out.errors(401, 403, 404, 503), 200: out.GZIP_RESPONSE},
)
def inference_artifact(
    task_id: UUID, attempt_id: UUID, user: ImagingReader, consultation_id: str | None = None,
) -> FileResponse:
    if settings.inference_artifact_dir is None:
        raise HTTPException(status_code=404, detail="Inference artifact not found")
    key = f"{task_id}/{attempt_id}/mask.nii.gz"
    with read_session() as db:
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
    "/{study_id}",
    summary="List MRI series and available masks",
    description="Radiologists can view working masks. Ordering physicians can inspect original sequences before sign-off. Only members see working masks in consultation context.",
    response_model=out.SeriesList,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 503),
)
def list_series(
    study_id: str, response: Response, user: ImagingReader, consultation_id: str | None = None,
) -> dict[str, Any]:
    response.headers["Cache-Control"] = "private, no-store"
    series_sql = text("""
        SELECT
            st.study_id::text AS db_study_id,
            COALESCE(st.accession_no, st.accession_number, st.external_id) AS accession_no,
            EXISTS (SELECT 1 FROM report WHERE study_id=st.study_id AND status='SIGNED') AS signed,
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
        ORDER BY se.series_number ASC NULLS LAST, se.series_id, so.storage_object_id
    """)

    mask_sql = text("""
        SELECT
            sm.mask_id::text AS mask_id,
            EXISTS (SELECT 1 FROM app_state WHERE state_key='imaging:mask:' || sm.mask_id::text
                    AND state->>'key'=sm.object_key) AS embedded,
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
           AND (CAST(:base_id AS text) IS NULL OR sm.mask_id::text = :base_id)
           AND sm.mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
        ORDER BY (sm.mask_type = 'DATASET_REFERENCE'), sm.version_no DESC NULLS LAST,
                  sm.created_at DESC NULLS LAST, sm.mask_id
        LIMIT 1
    """)

    with read_session() as db:
        db_study_uuid = resolve_study_id(db, study_id)
        include_working_mask = can_read_working_mask(db, db_study_uuid, user, consultation_id, original_series=True)
        rows = db.execute(series_sql, {"study_id": db_study_uuid}).mappings().all()
        if not rows:
            return {"study_id": study_id.strip(), "series": []}

        if consultation_id is None and rows[0]["signed"]:
            include_working_mask = False
        accession_no = rows[0]["accession_no"] or study_id
        base_id = None
        if consultation_id:
            room = db.execute(text("""
                SELECT jsonb_build_object('mask_base_id', item->'mask_base_id',
                                          'mask_grid_hash', item->'mask_grid_hash')
                FROM app_state, jsonb_array_elements(state->'Consultation') item
                WHERE state_key = 'workspace' AND item->>'id' = :room
            """), {"room": consultation_id}).scalar_one_or_none()
            if room:
                base_id = room.get("mask_base_id")
                if room.get("mask_grid_hash") and not any(
                    row["sequence_type"] == "DWI" and row["file_hash"] == room["mask_grid_hash"] for row in rows
                ):
                    raise HTTPException(status_code=409, detail="Consultation MRI grid has changed")
        mask_row = db.execute(mask_sql, {"db_study_id": db_study_uuid, "base_id": base_id}).mappings().first() if include_working_mask else None
        if base_id and not mask_row:
            raise HTTPException(status_code=409, detail="Original consultation mask is unavailable")

    series_items: list[dict[str, Any]] = []
    detected_slices: int | None = None

    for row in rows:
        sequence = (str(row["sequence_type"] or "").strip() or str(row["modality"] or "").strip()).upper()
        slices = int(row["file_count"]) if row["file_count"] is not None else None
        if user.role == "physician" and not include_working_mask and sequence not in {"DWI", "ADC", "FLAIR"}:
            continue
        if slices is not None and detected_slices is None:
            detected_slices = slices

        resolved_url = imaging_url(
            row["file_url"], row["bucket"], row["object_key"], row["storage_object_id"]
        )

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
            else imaging_url(None, None, mask_row["object_key"])
        )
        if mask_row.get("embedded") or (mask_type == MaskType.DATASET_REFERENCE and local_isles_file(mask_row["object_key"])):
            mask_url = f"{settings.api_prefix}/series/local-files/mask/{mask_row['mask_id']}"
        if (settings.inference_artifact_dir is not None and mask_row["artifact_key"]
                and not mask_row["artifact_key"].startswith("predictions/")):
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
            "editable": user.role == "radiologist" and mask_type != MaskType.DATASET_REFERENCE
                        and mask_row["approval_status"] == MaskApproval.DRAFT,
        }
        if detected_slices is not None:
            mask_item["slices"] = detected_slices
        series_items.append(mask_item)

    return {
        "study_id": accession_no,
        "series": series_items,
    }


@router.get(
    "/{study_id}/signed-mask",
    summary="Read a signed mask snapshot",
    description="Radiologists and physicians can request a report version or the latest snapshot. The mask is null when absent.",
    response_model=out.SignedMaskResult,
    responses=out.errors(401, 403, 404, 503),
)
def signed_mask(
    study_id: str, response: Response, user: ClinicalReader, report_version: int | None = Query(None, ge=1),
) -> dict[str, Any]:
    response.headers["Cache-Control"] = "no-store"
    with read_session() as db:
        study_uuid = resolve_study_id(db, study_id)
        can_read_working_mask(db, study_uuid, user)
    return {"mask": get_signed_mask(str(study_uuid), report_version)}
