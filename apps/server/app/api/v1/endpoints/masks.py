from fastapi import APIRouter, Depends, Response

from app.api.deps import CurrentUser, require_roles
from app.api.study_access import ClinicalReader, require_working_mask, resolve_study_id
from app.db.session import SessionLocal
from app.schemas.mask_schema import MaskRevisionOut, MaskRevisionRequest, MaskRevisionSnapshot
from app.services import mask_service

router = APIRouter(prefix="/masks", tags=["masks"])


@router.get("/{study_id}")
def get_mask(study_id: str, user: ClinicalReader, consultation_id: str | None = None):
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
        require_working_mask(db, study_uuid, user, consultation_id)
    return mask_service.get_mask(str(study_uuid))


@router.get("/{study_id}/revisions/latest", response_model=dict[str, MaskRevisionSnapshot | None])
def latest_revision(study_id: str, response: Response, user: ClinicalReader, consultation_id: str | None = None):
    response.headers["Cache-Control"] = "private, no-store"
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
        require_working_mask(db, study_uuid, user, consultation_id)
    revision = mask_service.get_latest_revision(str(study_uuid))
    return {"revision": revision}


@router.post("/{study_id}/revisions", response_model=MaskRevisionOut)
def revise(
    study_id: str,
    body: MaskRevisionRequest,
    user: CurrentUser = Depends(require_roles("radiologist")),
):
    return mask_service.revise_mask(study_id, body, user.username)
