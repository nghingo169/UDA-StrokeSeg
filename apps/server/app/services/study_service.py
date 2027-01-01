from fastapi import HTTPException, status

import json
from sqlalchemy import text
from app.db.session import SessionLocal
from app.db import domain
from app.db.study_lookup import resolve_study_uuid


def list_studies(priority: str | None = None, query: str | None = None) -> list[dict]:
    return domain.list_studies(priority, query)


def list_signed() -> list[dict]:
    studies = [study for study in domain.list_studies("SignedOff") if study["report_version"] is not None]
    for study in studies:
        study.pop("clinical_note_draft", None)
    return studies


def get_study(study_id: str) -> dict:
    study = domain.get_study(study_id)
    if not study:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Study not found")
    return study

def save_note(study_id: str, note: str, source: str, actor: str, assessment=None) -> dict:
    saved = {"note": note, "source": source, "updated_by": actor}
    if assessment is not None:
        if set(assessment) != {"source", "value"}:
            raise HTTPException(422, "Expected the original and edited assessments")
        saved["assessment"] = assessment
    with SessionLocal.begin() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        if study_uuid is None:
            raise HTTPException(404, "Study not found")
        row = db.execute(text("""
            SELECT study_id, clinical_data->'clinical_note_draft', status
            FROM study WHERE study_id = :id
            FOR UPDATE
        """), {"id": study_uuid}).first()
        if not row:
            raise HTTPException(404, "Study not found")
        sid, prior, state = row
        if state == "SignedOff" or db.scalar(text(
            "SELECT EXISTS(SELECT FROM report WHERE study_id=:id AND status='SIGNED')"
        ), {"id": sid}):
            raise HTTPException(409, "This study has already been signed")
        if prior == saved:
            return saved
        db.execute(text("""UPDATE study SET clinical_data=jsonb_set(
            coalesce(clinical_data,'{}'::jsonb),'{clinical_note_draft}',CAST(:draft AS jsonb)),
            updated_at=now() WHERE study_id=:id"""), {"draft": json.dumps(saved), "id": sid})
        db.execute(text("""INSERT INTO audit_log(user_id,study_id,action,entity_type,payload_snapshot)
            SELECT user_id,:id,'NOTE_SAVE',:key,'{"result":"OK"}'::jsonb FROM app_user WHERE username=:actor
        """), {"id": sid, "key": study_id, "actor": actor})
    return saved
