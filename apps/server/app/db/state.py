"""Persist workspace events and consultation details in PostgreSQL."""
from __future__ import annotations

import json
from uuid import uuid4
from copy import deepcopy
from typing import Any, Callable

from sqlalchemy import text

from app.db.domain import insert_audit, consultation_summaries, load_consultations, sync_consultations, write_audit
from app.db.session import SessionLocal, read_session


_STATE_KEY = "workspace"
_INLINE_MASK_LIMIT = 4096


def _hydrate(db, rooms):
    """Attach immutable, closed-room voxels only for detail reads and signing."""
    refs = [room["_mask_ref"] for room in rooms if "_mask_ref" in room]
    if not refs:
        return
    if not all(isinstance(key, str) and key.startswith("room-mask:") for key in refs):
        raise RuntimeError("Invalid stored consultation mask reference")
    masks = dict(db.execute(text("""
        SELECT state_key, state FROM app_state WHERE state_key = ANY(:refs)
    """), {"refs": refs}).all())
    for room in rooms:
        if "_mask_ref" not in room:
            continue
        saved = masks.get(room["_mask_ref"])
        if (not saved or saved["id"] != room["id"] or saved["revision"] != room["mask_revision"]
                or saved["base"] != room.get("mask_base_id") or saved["grid"] != room.get("mask_grid_hash")):
            raise RuntimeError("Stored consultation mask does not match the room")
        room["mask_overrides"] = saved["overrides"]


def _stored(db, room):
    # Never rewrite a large frozen voxel map for an unrelated presence event.
    # Keep small overlays inline. Archive in the same transaction as the room.
    if "_mask_ref" in room:
        if room["status"] == "LIVE":
            raise RuntimeError("An archived consultation cannot be edited")
        return {k: v for k, v in room.items() if k != "mask_overrides"}
    if (room["status"] not in {"AWAITING_CONCLUSION", "COMPLETED", "FINALIZED"}
            or len(room.get("mask_overrides") or {}) < _INLINE_MASK_LIMIT or not room.get("mask_revision")):
        return room
    key = "room-mask:" + str(uuid4())
    payload = {"id": room["id"], "revision": room["mask_revision"],
               "grid": room.get("mask_grid_hash"), "base": room.get("mask_base_id"),
               "overrides": room["mask_overrides"]}
    db.execute(text("INSERT INTO app_state(state_key, state) VALUES (:key, CAST(:data AS jsonb))"),
               {"key": key, "data": json.dumps(payload)})
    return {**{k: v for k, v in room.items() if k != "mask_overrides"}, "_mask_ref": key}


def _workspace(db, saved: dict[str, Any] | None) -> dict[str, Any]:
    saved = saved or {}
    consultations = {item["id"]: item for item in load_consultations(db)}
    for item in saved.get("Consultation", []):
        if item["id"] in consultations:
            consultations[item["id"]] = item
    return {
        "Consultation": list(consultations.values()),
        "notifications": [
            item for item in saved.get("notifications", []) if item.get("consultation_id") or (item.get("study_id") and item.get("recipient"))
        ],
        "chart_addenda": saved.get("chart_addenda", {}),
    }


def room_summaries():
    with read_session() as db:
        return consultation_summaries(db, _STATE_KEY)


def notifications():
    with read_session() as db:
        items = db.scalar(text("SELECT state->'notifications' FROM app_state WHERE state_key = :key"),
                          {"key": _STATE_KEY}) or []
        return [item for item in items if item.get("consultation_id") or
                (item.get("study_id") and item.get("recipient"))]


def snapshot() -> dict[str, Any]:
    with read_session() as db:
        saved = db.execute(
            text("SELECT state FROM app_state WHERE state_key = :key"), {"key": _STATE_KEY}
        ).scalar_one_or_none()
        result = _workspace(db, saved)
        _hydrate(db, result["Consultation"])
        return result


def _saved_room(db, consultation_id: str, *, lock: bool = False):
    # Match _workspace: the last saved version wins, provided the room still exists.
    query = """
        SELECT room, position_no - 1 AS idx
        FROM app_state AS a
        CROSS JOIN LATERAL jsonb_array_elements(a.state->'Consultation')
            WITH ORDINALITY AS rooms(room, position_no)
        WHERE a.state_key = :key AND room->>'id' = :room_id
          AND EXISTS (
              SELECT 1 FROM consultation_session c
              JOIN study s ON s.study_id = c.study_id
              WHERE COALESCE(c.external_id, c.consultation_id::text) = :room_id
          )
        ORDER BY position_no DESC LIMIT 1
    """
    if lock:
        query += " FOR UPDATE OF a"
    return db.execute(text(query), {"key": _STATE_KEY, "room_id": consultation_id}).mappings().first()


def room_snapshot(consultation_id: str) -> dict[str, Any]:
    with read_session() as db:
        row = _saved_room(db, consultation_id)
        if row is not None:
            _hydrate(db, [row["room"]])
    if row is not None:
        return {"Consultation": [row["room"]]}
    return snapshot()


def mutate_room(consultation_id: str, fn: Callable[[dict[str, Any]], Any], *, audit_entry=None) -> Any:
    """For callbacks changing only one room. Keep the existing workspace write lock."""
    with SessionLocal.begin() as db:
        row = _saved_room(db, consultation_id, lock=True)
        if row is not None:
            room = row["room"]
            _hydrate(db, [room])
            before = deepcopy(room)
            result = fn({"Consultation": [room]})
            if room != before:
                sync_consultations(db, [room])
                updated = db.execute(text("""
                    UPDATE app_state
                    SET state = jsonb_set(state, ARRAY['Consultation', CAST(:idx AS text)],
                                          CAST(:room AS jsonb), false), updated_at = now()
                    WHERE state_key = :key
                      AND state->'Consultation'->CAST(:idx AS integer)->>'id' = :room_id
                """), {"key": _STATE_KEY, "idx": row["idx"], "room_id": consultation_id,
                       "room": json.dumps(_stored(db, room))})
                if updated.rowcount != 1:
                    raise RuntimeError("Consultation changed during update")
            if audit_entry:
                insert_audit(db, *audit_entry)
            return result
    # Seeded rooms can exist only in normalized tables until their first write.
    return mutate(fn, audit_entry=audit_entry)


def mutate_canvas(consultation_id: str, fn: Callable, *, mask: bool = False) -> Any:
    """Authorize against the locked room and persist only the changed canvas fields."""
    with SessionLocal.begin() as db:
        row = db.execute(text("""
            SELECT position_no - 1 AS idx,
                   jsonb_build_object(
                       'id', room->'id', 'study_id', room->'study_id',
                       'members', room->'members', 'status', room->'status',
                       'viewport', room->'viewport',
                       'viewport_revision', COALESCE(room->'viewport_revision', '0'::jsonb),
                       'mask_revision', COALESCE(room->'mask_revision', '0'::jsonb)
                   ) || jsonb_strip_nulls(jsonb_build_object(
                       'mask_base_id', room->'mask_base_id',
                       'mask_voxels', room->'mask_voxels'
                   )) AS canvas
            FROM app_state AS a
            CROSS JOIN LATERAL jsonb_array_elements(a.state->'Consultation')
                WITH ORDINALITY AS rooms(room, position_no)
            WHERE a.state_key = :key AND room->>'id' = :room_id
              AND EXISTS (
                  SELECT 1 FROM consultation_session c JOIN study s ON s.study_id = c.study_id
                  WHERE COALESCE(c.external_id, c.consultation_id::text) = :room_id
              )
            ORDER BY position_no DESC LIMIT 1 FOR UPDATE OF a
        """), {"key": _STATE_KEY, "room_id": consultation_id}).mappings().first()
        if not row:
            return None
        canvas = row["canvas"]
        result = fn(canvas, db)
        if result is None:
            return None
        fields = ("mask_revision", "mask_base_id", "mask_voxels", "mask_grid_hash") if mask else (
            "viewport", "viewport_revision"
        )
        patch = {k: canvas[k] for k in fields if k in canvas}
        # Merge voxel deltas in PostgreSQL. Do not transfer the previous mask, rewrite
        # attendance, or touch signed member rows for a slice change or brush stroke.
        updated = db.execute(text("""
            WITH mirror AS (
                UPDATE consultation_session
                SET provider_metadata = COALESCE(provider_metadata, '{}'::jsonb) || CAST(:patch AS jsonb)
                WHERE NOT :mask AND COALESCE(external_id, consultation_id::text) = :room_id
                RETURNING consultation_id
            )
            UPDATE app_state
            SET state = jsonb_set(state, ARRAY['Consultation', CAST(:idx AS text)],
                (state->'Consultation'->CAST(:idx AS integer)) || CAST(:patch AS jsonb) ||
                CASE WHEN :mask THEN jsonb_build_object('mask_overrides',
                    COALESCE(state->'Consultation'->CAST(:idx AS integer)->'mask_overrides',
                             '{}'::jsonb) || CAST(:delta AS jsonb))
                ELSE '{}'::jsonb END, false), updated_at = now()
            WHERE state_key = :key AND (:mask OR EXISTS (SELECT 1 FROM mirror))
              AND state->'Consultation'->CAST(:idx AS integer)->>'id' = :room_id
        """), {"key": _STATE_KEY, "room_id": consultation_id, "idx": row["idx"],
               "mask": mask, "patch": json.dumps(patch),
               "delta": json.dumps(canvas.get("mask_overrides", {}))})
        if updated.rowcount != 1:
            raise RuntimeError("Canvas changed during update")
        return result


def canvas_state(consultation_id: str) -> dict[str, Any] | None:
    """Read only the shared view and access data, without loading MRI overrides."""
    with read_session() as db:
        row = db.execute(text("""
            SELECT room->'viewport' AS viewport, room->'members' AS members,
                   room->>'status' AS status,
                   COALESCE((room->>'viewport_revision')::bigint, 0) AS viewport_revision,
                   COALESCE((room->>'mask_revision')::bigint, 0) AS mask_revision
            FROM app_state
            CROSS JOIN LATERAL jsonb_array_elements(state->'Consultation') AS rooms(room)
            WHERE state_key = :key AND room->>'id' = :room_id
            LIMIT 1
        """), {"key": _STATE_KEY, "room_id": consultation_id}).mappings().first()
        return dict(row) if row else None


def mutate(fn: Callable[[dict[str, Any]], Any], *, signing_room=None, audit_entry=None) -> Any:
    with SessionLocal.begin() as db:
        db.execute(
            text("INSERT INTO app_state (state_key, state) VALUES (:key, '{}') ON CONFLICT DO NOTHING"),
            {"key": _STATE_KEY},
        )
        saved = db.execute(
            text("SELECT state FROM app_state WHERE state_key = :key FOR UPDATE"), {"key": _STATE_KEY}
        ).scalar_one()
        state = _workspace(db, saved)
        if signing_room is not None:
            _hydrate(db, [r for r in state["Consultation"] if r["id"] == signing_room])
        before = {item["id"]: deepcopy(item) for item in state["Consultation"]}
        result = fn(state)
        sync_consultations(db, [item for item in state["Consultation"] if before.get(item["id"]) != item])
        state["Consultation"] = [_stored(db, room) for room in state["Consultation"]]
        if audit_entry:
            insert_audit(db, *audit_entry)
        db.execute(
            text("UPDATE app_state SET state = CAST(:state AS jsonb), updated_at = now() WHERE state_key = :key"),
            {"key": _STATE_KEY, "state": json.dumps(state)},
        )
        return result


def audit(event: str, actor: str, resource: str, result: str = "OK") -> None:
    write_audit(event, actor, resource, result)
