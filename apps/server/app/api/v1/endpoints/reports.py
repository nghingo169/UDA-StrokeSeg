from fastapi import APIRouter, Depends, HTTPException

from app.api.deps import CurrentUser, require_roles
from app.api.study_access import ClinicalReader, resolve_study_id
from app.db.session import SessionLocal

from app.services import report_service

router = APIRouter(prefix="/Report", tags=["Report"])


@router.get("/{study_id}/draft")
def draft(study_id: str, _user: CurrentUser = Depends(require_roles("radiologist"))):
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
    return report_service.draft_report(str(study_uuid))


@router.get("/{study_id}")
def signed(study_id: str, _user: ClinicalReader):
    with SessionLocal() as db:
        study_uuid = resolve_study_id(db, study_id)
    return report_service.signed_pdf_meta(str(study_uuid))


@router.get("/{study_id}/pdf")
def pdf(study_id: str, user: ClinicalReader, draft: bool = False):
    if draft and user.role != "radiologist":
        raise HTTPException(status_code=403, detail="Draft reports require radiologist access")
    raise HTTPException(status_code=501, detail="PDF report export is not configured")
