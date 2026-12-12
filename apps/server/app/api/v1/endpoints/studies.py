from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import BaseModel
from sqlalchemy import text

from app.api.deps import CurrentUser, require_roles
from app.api.study_access import ClinicalReader, can_read_working_mask, resolve_study_id
from app.db.session import SessionLocal
from app.schemas.study_schema import NoteDraftRequest
from app.services import study_service

router = APIRouter(prefix="/studies", tags=["studies"])


class InferenceRequest(BaseModel):
    model_version_id: UUID


@router.post("/{study_id}/inference", status_code=202)
def queue_inference(
    study_id: str,
    body: InferenceRequest,
    user: CurrentUser = Depends(require_roles("it")),
):
    with SessionLocal.begin() as db:
        study = db.execute(text("""
            SELECT study_id, status, clinical_data->>'case_state' AS case_state
            FROM study
            WHERE external_id = :key OR study_id::text = :key
            FOR UPDATE
        """), {"key": study_id}).mappings().first()
        if study is None:
            raise HTTPException(status_code=404, detail="Study not found")
        params = {"study": study["study_id"], "version": body.model_version_id, "actor": user.username}
        has_review = db.execute(text("""
            SELECT EXISTS (SELECT 1 FROM report WHERE study_id = :study AND status = 'SIGNED')
                OR EXISTS (
                    SELECT 1 FROM segmentation_mask WHERE study_id = :study
                    AND (parent_mask_id IS NOT NULL OR approval_status = 'APPROVED')
                    AND mask_type <> 'DATASET_REFERENCE'
                )
        """), params).scalar_one()
        if has_review or "SignedOff" in (study["status"], study["case_state"]):
            raise HTTPException(status_code=409, detail="Study already has a reviewed mask or signed report")
        approved = db.execute(text("""
            SELECT 1 FROM model_version
            WHERE version_id = :version AND deployment_status IN ('ACTIVE', 'DEPLOYED')
                AND (hyperparameters->>'checkpoint_sha256') ~ '^[a-fA-F0-9]{64}$'
        """), params).scalar()
        if not approved:
            raise HTTPException(status_code=409, detail="Select an active model version with a registered checkpoint")
        active = db.execute(text("""
            SELECT task_id, status, version_id FROM inference_task
            WHERE study_id = :study AND status IN ('QUEUED', 'RUNNING')
            ORDER BY created_at DESC LIMIT 1
        """), params).mappings().first()
        if active is not None:
            if active["version_id"] != body.model_version_id:
                raise HTTPException(status_code=409, detail="A different model version is already queued for this study")
            return {"task_id": active["task_id"], "status": active["status"]}
        sequence_count = db.execute(text("""
            SELECT count(DISTINCT upper(se.sequence_type)) FROM series se
            JOIN storage_object so ON so.series_id = se.series_id
            WHERE se.study_id = :study AND upper(se.sequence_type) IN ('DWI', 'ADC', 'FLAIR')
        """), params).scalar_one()
        if sequence_count != 3:
            raise HTTPException(status_code=409, detail="The study needs stored DWI, ADC and FLAIR")
        task = db.execute(text("""
            INSERT INTO inference_task(
                study_id, version_id, status, execution_status, execution_queue, triggered_by, input_modalities
            )
            VALUES (:study, :version, 'QUEUED', 'QUEUED', 'scientific-strokeseg',
                (SELECT user_id FROM app_user WHERE username = :actor), '["DWI","ADC","FLAIR"]')
            RETURNING task_id, status
        """), params).mappings().one()
        return dict(task)


@router.get("")
def list_studies(
    priority: str | None = Query(default=None),
    q: str | None = Query(default=None),
    user: CurrentUser = Depends(require_roles("radiologist", "physician", "hod", "it")),
):
    if user.role == "physician":
        if priority not in (None, "All", "Critical"):
            return []
        # Physicians use this list to select a case for emergency consultation.
        return [{"id": study["id"], "status": study["status"]}
                for study in study_service.list_studies(priority="Critical", query=q)]
    return study_service.list_studies(priority=priority, query=q)


@router.get("/signed")
def list_signed(_user: ClinicalReader):
    return study_service.list_signed()


@router.get("/{study_id}")
def get_study(study_id: str, user: ClinicalReader, consultation_id: str | None = None):
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
        include_working_mask = can_read_working_mask(db, study_uuid, user, consultation_id)
    study = study_service.get_study(str(study_uuid))
    if not include_working_mask:
        study.pop("clinical_note_draft", None)
    return study


@router.put("/{study_id}/notes")
def save_note(
    study_id: str,
    body: NoteDraftRequest,
    user: CurrentUser = Depends(require_roles("radiologist")),
):
    return study_service.save_note(study_id, body.note, body.source, user.username)
