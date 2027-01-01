"""Version-specific correspondence between a physician and the report signer."""
from datetime import datetime
from typing import Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.api.deps import CurrentUser, require_roles
from app.api.study_access import resolve_study_id
from app.db.session import SessionLocal
from app.schemas import responses as out

router = APIRouter(prefix="/reports", tags=["report correspondence"])
reader = require_roles("physician", "radiologist")
Kind = Literal["private", "feedback", "reply"]


class MessageInput(BaseModel):
    kind: Kind
    body: str = Field(min_length=1, max_length=4000)
    physician_id: UUID | None = None


class Message(BaseModel):
    message_id: UUID
    physician_id: UUID
    author: str
    kind: Kind
    body: str
    created_at: datetime


def _report(db, study_id, version, user):
    study = resolve_study_id(db, study_id)
    row = db.execute(text("""
        SELECT report_id, signed_by, study_id FROM report
        WHERE study_id = :study AND report_version = :version AND status = 'SIGNED'
    """), {"study": study, "version": version}).mappings().one_or_none()
    if not row:
        raise HTTPException(404, "Signed report not found")
    if not row["signed_by"]:
        raise HTTPException(409, "No verified signer for this report")
    if user.role == "radiologist" and str(row["signed_by"]) != str(user["id"]):
        raise HTTPException(403, "Only the signer can open this correspondence")
    return row


@router.get("/{study_id}/versions/{version}/messages", response_model=list[Message],
            summary="Read report correspondence",
            description="Physicians see their own thread. The signer sees threads for this report.",
            responses=out.errors(401, 403, 404, 409, 503))
def messages(study_id: str, version: int, user: CurrentUser = Depends(reader)):
    with SessionLocal() as db:
        report = _report(db, study_id, version, user)
        return db.execute(text("""
            SELECT m.message_id, m.physician_id, u.full_name AS author, m.kind, m.body, m.created_at
            FROM report_message m JOIN app_user u ON u.user_id = m.author_id
            WHERE m.report_id = :report AND (:signer OR m.physician_id = :actor)
            ORDER BY m.created_at, m.message_id
        """), {"report": report["report_id"], "signer": user.role == "radiologist",
               "actor": user["id"]}).mappings().all()


@router.post("/{study_id}/versions/{version}/messages", response_model=Message, status_code=201,
             summary="Send report correspondence",
             description="Send a private comment or feedback to the signer, or reply to an existing physician thread.",
             responses=out.errors(401, 403, 404, 409, 422, 503))
def send_message(study_id: str, version: int, body: MessageInput, user: CurrentUser = Depends(reader)):
    content = body.body.strip()
    if not content:
        raise HTTPException(422, "Enter a message")
    with SessionLocal.begin() as db:
        report = _report(db, study_id, version, user)
        physician = user["id"]
        if user.role == "radiologist":
            physician = body.physician_id
            if body.kind != "reply" or not physician or not db.execute(text("""
                SELECT 1 FROM report_message WHERE report_id = :report AND physician_id = :physician
                LIMIT 1
            """), {"report": report["report_id"], "physician": physician}).first():
                raise HTTPException(403, "Select an existing physician thread")
        elif body.kind == "reply" or body.physician_id is not None:
            raise HTTPException(403, "The signer is determined by the report")
        params = {"report": report["report_id"], "study": report["study_id"], "actor": user["id"],
                  "physician": physician, "kind": body.kind, "body": content}
        saved = db.execute(text("""
            INSERT INTO report_message(report_id, physician_id, author_id, kind, body)
            VALUES (:report, :physician, :actor, :kind, :body)
            RETURNING message_id, physician_id, kind, body, created_at
        """), params).mappings().one()
        if body.kind == "feedback":
            db.execute(text("""
                INSERT INTO clinical_feedback(study_id, mask_id, author_id, comments)
                SELECT study_id, approved_mask_id, :actor, :body FROM report WHERE report_id=:report
            """), params)
        db.execute(text("""
            INSERT INTO audit_log(user_id, study_id, action, entity_type, entity_id, payload_snapshot)
            VALUES (:actor, :study, 'REPORT_MESSAGE', 'report', :report, '{}'::jsonb)
        """), params)
        return {**saved, "author": user.display_name}

