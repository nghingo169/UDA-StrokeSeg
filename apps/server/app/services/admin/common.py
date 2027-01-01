import json

from fastapi import HTTPException
from sqlalchemy import text


def audit(db, user, action, resource, **details):
    db.execute(text("""
        INSERT INTO audit_log(user_id, action, entity_type, payload_snapshot)
        VALUES (:actor, :action, :resource, CAST(:details AS jsonb))
    """), dict(actor=user["id"], action=action, resource=str(resource)[:80],
               details=json.dumps(dict(result="OK", **details))))


def require(row, message="Record not found"):
    if row is None:
        raise HTTPException(404, message)
    return row


def lock(db, key):
    if not db.scalar(text("SELECT pg_try_advisory_xact_lock(hashtext(:key))"), {"key": key}):
        raise HTTPException(409, "Another administrator is updating this resource. Try again.")


def message(value):
    return {"message": value}
