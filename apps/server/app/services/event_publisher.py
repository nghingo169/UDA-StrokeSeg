"""Persist domain events for workspace consumers."""

from __future__ import annotations

from datetime import datetime, timezone
import json
from contextlib import nullcontext

from sqlalchemy import text

from app.db.session import SessionLocal

def publish(topic: str, payload: dict, *, session=None) -> dict:
    event = {
        "topic": topic,
        "payload": payload,
        "ts": datetime.now(timezone.utc).isoformat(),
    }
    with (SessionLocal.begin() if session is None else nullcontext(session)) as db:
        db.execute(text("""
            INSERT INTO app_state(state_key, state) VALUES ('domain_events', '{"events":[]}'::jsonb)
            ON CONFLICT DO NOTHING
        """))
        saved = db.execute(text("SELECT state FROM app_state WHERE state_key = 'domain_events' FOR UPDATE")).scalar_one()
        events = [event, *(saved or {}).get("events", [])][:100]
        db.execute(text("""
            UPDATE app_state SET state = CAST(:state AS jsonb), updated_at = now()
            WHERE state_key = 'domain_events'
        """), {"state": json.dumps({"events": events})})
    return event


def recent(limit: int = 20) -> list[dict]:
    with SessionLocal() as db:
        state = db.execute(text("SELECT state FROM app_state WHERE state_key = 'domain_events'")).scalar_one_or_none()
    return (state or {}).get("events", [])[:limit]
