from fastapi import APIRouter, Depends, Response

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.api.study_access import ImagingReader, require_working_mask, resolve_study_id
from app.db.session import SessionLocal
from app.schemas.mask_schema import MaskRevisionOut, MaskRevisionRequest
from app.services import mask_service

router = APIRouter(prefix="/masks", tags=["masks"])


@router.get(
    "/{study_id}",
    summary="Read working mask metadata",
    description="Radiologists or clinical members of the specified consultation can inspect the current mask.",
    response_model=out.Mask,
    responses=out.errors(401, 403, 404, 503),
)
def get_mask(study_id: str, user: ImagingReader, consultation_id: str | None = None):
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
        require_working_mask(db, study_uuid, user, consultation_id)
    return mask_service.get_mask(str(study_uuid))


@router.get(
    "/{study_id}/revisions/latest",
    summary="Read the latest saved mask revision",
    description="Radiologists or clinical consultation members receive the compressed snapshot or a null revision.",
    response_model=out.LatestRevision,
    responses=out.errors(401, 403, 404, 503),
)
def latest_revision(study_id: str, response: Response, user: ImagingReader, consultation_id: str | None = None):
    response.headers["Cache-Control"] = "private, no-store"
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
        require_working_mask(db, study_uuid, user, consultation_id)
    revision = mask_service.get_latest_revision(str(study_uuid))
    return {"revision": revision}


@router.post(
    "/{study_id}/revisions",
    summary="Save a mask revision",
    description="Radiologists submit a gzip mask against the DWI grid. Reload on stale expected_parent_version_no or a locked study.",
    response_model=MaskRevisionOut,
    responses=out.errors(401, 403, 404, 409, 422, 503),
)
def revise(
    study_id: str,
    body: MaskRevisionRequest,
    user: CurrentUser = Depends(require_roles("radiologist")),
):
    return mask_service.revise_mask(study_id, body, user.username)
