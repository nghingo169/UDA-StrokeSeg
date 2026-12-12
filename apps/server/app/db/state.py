"""Persist workspace events and consultation details in PostgreSQL."""
from __future__ import annotations

import json
from copy import deepcopy
from typing import Any, Callable

from sqlalchemy import text

from app.db.domain import load_consultations, sync_consultations, write_audit
from app.db.session import SessionLocal


# Retain the existing row key so deployed workspaces keep their saved activity.
_STATE_KEY = "demo"


def _workspace(db, saved: dict[str, Any] | None) -> dict[str, Any]:
    saved = saved or {}
    consultations = {item["id"]: item for item in load_consultations(db)}
    for item in saved.get("Consultation", []):
        if item["id"] in consultations:
            consultations[item["id"]] = item
    return {
        "Consultation": list(consultations.values()),
        "notifications": [
            item for item in saved.get("notifications", []) if item.get("consultation_id")
        ],
        "chart_addenda": saved.get("chart_addenda", {}),
        "hrm_last_sync": saved.get("hrm_last_sync"),
    }


def snapshot() -> dict[str, Any]:
    with SessionLocal() as db:
        saved = db.execute(
            text("SELECT state FROM app_state WHERE state_key = :key"), {"key": _STATE_KEY}
        ).scalar_one_or_none()
        return _workspace(db, saved)


def mutate(fn: Callable[[dict[str, Any]], Any]) -> Any:
    with SessionLocal.begin() as db:
        db.execute(
            text("INSERT INTO app_state (state_key, state) VALUES (:key, '{}') ON CONFLICT DO NOTHING"),
            {"key": _STATE_KEY},
        )
        saved = db.execute(
            text("SELECT state FROM app_state WHERE state_key = :key FOR UPDATE"), {"key": _STATE_KEY}
        ).scalar_one()
        state = _workspace(db, saved)
        before = {item["id"]: deepcopy(item) for item in state["Consultation"]}
        result = fn(state)
        sync_consultations(db, [item for item in state["Consultation"] if before.get(item["id"]) != item])
        db.execute(
            text("UPDATE app_state SET state = CAST(:state AS jsonb), updated_at = now() WHERE state_key = :key"),
            {"key": _STATE_KEY, "state": json.dumps(state)},
        )
        return result


def audit(event: str, actor: str, resource: str, result: str = "OK") -> None:
    write_audit(event, actor, resource, result)
