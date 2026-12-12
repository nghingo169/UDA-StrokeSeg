from typing import Annotated
from uuid import UUID

from fastapi import Depends, HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import CurrentUser, require_roles


ClinicalReader = Annotated[CurrentUser, Depends(require_roles("radiologist", "physician"))]


def resolve_study_id(db: Session, study_id: str) -> UUID:
    key = study_id.strip()
    study_uuid = db.execute(text("""
        SELECT study_id FROM study
        WHERE :key IN (study_id::text, external_id, accession_no, accession_number)
        ORDER BY (study_id::text = :key) DESC, (external_id = :key) DESC NULLS LAST,
                 (accession_no = :key) DESC NULLS LAST, study_id
        LIMIT 1
    """), {"key": key}).scalar_one_or_none()
    if study_uuid is None:
        raise HTTPException(status_code=404, detail="Study not found")
    return study_uuid


def can_read_working_mask(
    db: Session, study_uuid: UUID, user: CurrentUser, consultation_id: str | None = None,
) -> bool:
    """Authorize an imaging read and return whether it includes working masks."""
    if consultation_id is not None:
        member = db.execute(text("""
            SELECT EXISTS (
                SELECT 1 FROM consultation_session c
                JOIN consultation_member cm ON cm.consultation_id = c.consultation_id
                WHERE c.study_id = :study
                  AND :consultation IN (c.external_id, c.consultation_id::text)
                  AND (cm.user_id::text = :user_id
                       OR (cm.user_id IS NULL AND cm.external_user_id = :user_id))
            )
        """), {"study": study_uuid, "consultation": consultation_id, "user_id": user["id"]}).scalar_one()
        if not member:
            raise HTTPException(status_code=403, detail="No access to this study in the consultation")
        return True
    if user.role == "radiologist":
        return True
    signed = db.execute(text("""
        SELECT EXISTS (SELECT 1 FROM report WHERE study_id = :study AND status = 'SIGNED')
    """), {"study": study_uuid}).scalar_one()
    if not signed:
        raise HTTPException(status_code=403, detail="Study requires a signed report or consultation access")
    return False


def require_working_mask(db: Session, study_uuid: UUID, user: CurrentUser, consultation_id: str | None) -> None:
    if not can_read_working_mask(db, study_uuid, user, consultation_id):
        raise HTTPException(status_code=403, detail="Working masks require radiologist or consultation access")
