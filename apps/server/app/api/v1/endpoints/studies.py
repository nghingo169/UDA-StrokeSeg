from app.db import domain
from app.services.report_sections import review_gaps
import asyncio
from app.services.inference_queue import enqueue
from uuid import UUID, uuid4
import json
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, Query, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from fastapi.security import HTTPAuthorizationCredentials
from pydantic import BaseModel, Field
from sqlalchemy import text

from app.schemas import responses as out
from app.api.deps import CurrentUser, get_current_user, require_roles
from app.api.study_access import ImagingReader, can_read_working_mask, resolve_study_id
from app.db.session import SessionLocal, read_session
from app.schemas.study_schema import NoteDraftRequest
from app.services import study_service

router = APIRouter(prefix="/studies", tags=["studies"])


def _authorize_inference_watch(token: str):
    user = get_current_user(HTTPAuthorizationCredentials(scheme="Bearer", credentials=token))
    require_roles("it", "radiologist")(user)


def _finished_inference(ids: list[str]) -> str | None:
    with read_session() as db:
        return db.scalar(text("""
            SELECT job.status FROM study s
            JOIN LATERAL (
                SELECT status FROM inference_task WHERE study_id=s.study_id
                  AND execution_queue='scientific-strokeseg'
                ORDER BY created_at DESC,task_id DESC LIMIT 1
            ) job ON true
            WHERE s.external_id=ANY(:ids) AND job.status IN ('COMPLETED','FAILED')
            LIMIT 1
        """), {"ids": ids})


@router.websocket("/inference/ws")
async def inference_updates(websocket: WebSocket):
    """One-shot invalidation. No access token in URLs or clinical records on the socket."""
    await websocket.accept()
    try:
        data = await asyncio.wait_for(websocket.receive_json(), timeout=8)
        token = data.get("token") if isinstance(data, dict) else None
        if not isinstance(token, str) or not 0 < len(token) <= 8192:
            await websocket.close(code=4401)
            return
        await run_in_threadpool(_authorize_inference_watch, token)
        ids = data.get("pending")
        if not (isinstance(ids, list) and 0 < len(ids) <= 100
                and all(isinstance(i, str) and 0 < len(i) <= 128 for i in ids)):
            await websocket.close(code=4400)
            return
        # Check immediately to cover a worker commit between the HTTP read and subscribe.
        for _ in range(90):
            status = await run_in_threadpool(_finished_inference, ids)
            if status:
                await run_in_threadpool(_authorize_inference_watch, token)
                await websocket.send_json({"event": "InferenceCompleted" if status == "COMPLETED" else "InferenceFailed"})
                break
            try:
                if (await asyncio.wait_for(websocket.receive(), timeout=2))["type"] == "websocket.disconnect":
                    return
                break
            except asyncio.TimeoutError:
                continue
        await websocket.close()
    except HTTPException as error:
        await websocket.close(code=4403 if error.status_code == 403 else 4401)
    except (ValueError, asyncio.TimeoutError, KeyError):
        await websocket.close(code=4400)
    except WebSocketDisconnect:
        return


class InferenceRequest(BaseModel):
    model_version_id: UUID


@router.post(
    "/{study_id}/inference",
    summary="Queue study inference",
    description="IT can queue an active model for an unreviewed study with DWI, ADC and FLAIR. Reuses an active task for the same model.",
    response_model=out.InferenceTask,
    status_code=202,
    response_description="Accepted for processing",
    responses=out.errors(401, 403, 404, 409, 503),
)
def queue_inference(
    study_id: str,
    body: InferenceRequest,
    user: CurrentUser = Depends(require_roles("it")),
):
    with SessionLocal.begin() as db:
        return enqueue(db, study_id, body.model_version_id, user.username)


@router.get(
    "",
    summary="Search the worklist",
    description="Radiologists, IT and department heads receive study records. Physicians receive critical and ordered study references.",
    response_model=list[out.Study | out.StudyReference],
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 503),
)
def list_studies(
    priority: str | None = Query(default=None),
    q: str | None = Query(default=None),
    user: CurrentUser = Depends(require_roles("radiologist", "physician", "hod", "it")),
):
    if user.role == "physician":
        return domain.physician_worklist(user["id"], priority, q)
    return study_service.list_studies(priority=priority, query=q)


@router.get(
    "/signed",
    summary="List signed studies",
    description="Radiologists, physicians, and department heads receive signed cases without working note drafts.",
    response_model=list[out.Study],
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 503),
)
def list_signed(_user: CurrentUser = Depends(require_roles("radiologist", "physician", "hod"))):
    studies = study_service.list_signed()
    if _user.role == "radiologist" and studies:
        # Aggregate only this signer's feedback, scoped to the release shown on each row.
        with read_session() as db:
            rows = db.execute(text("""
                SELECT s.external_id, r.report_version, r.correction_reason, count(m.message_id) AS total
                FROM report r JOIN study s ON s.study_id = r.study_id
                LEFT JOIN report_message m ON m.report_id = r.report_id AND m.kind = 'feedback'
                WHERE r.signed_by = :actor AND r.status = 'SIGNED' AND s.external_id = ANY(:ids)
                GROUP BY s.external_id, r.report_version, r.correction_reason
            """), {"actor": _user["id"], "ids": [s["id"] for s in studies]}).mappings()
            counts = {(r["external_id"], r["report_version"]): r for r in rows}
        for study in studies:
            row = counts.get((study["id"], study["report_version"]))
            study["feedback_count"] = row["total"] if row else None
            study["correction_reason"] = row["correction_reason"] if row else None
            study["review_gaps"] = review_gaps(study.get("clinical_note"))
    if _user.role != "physician" or not studies:
        return studies
    # Feedback without a treatment must never supersede a recorded decision.
    with read_session() as db:
        rows = db.execute(text("""
            SELECT DISTINCT ON (f.study_id) s.external_id, f.treatment_decision,
                   f.comments, f.created_at, u.full_name
            FROM clinical_feedback f
            JOIN study s ON s.study_id = f.study_id
            JOIN app_user u ON u.user_id = f.author_id
            WHERE u.username = :username AND s.external_id = ANY(:ids)
              AND NULLIF(trim(f.treatment_decision), '') IS NOT NULL
            ORDER BY f.study_id, f.created_at DESC, f.feedback_id DESC
        """), {"username": _user.username, "ids": [s["id"] for s in studies]}).mappings()
        plans = {row["external_id"]: {
            "treatment": row["treatment_decision"], "assessment": row["comments"] or "",
            "recorded": row["created_at"].isoformat(), "author": row["full_name"],
        } for row in rows}
        replies = db.execute(text("""
            SELECT s.external_id, r.report_version, max(m.created_at) AS latest
            FROM report_message m
            JOIN report r ON r.report_id = m.report_id
            JOIN study s ON s.study_id = r.study_id
            WHERE m.kind = 'reply' AND m.physician_id = :physician AND r.status = 'SIGNED'
            GROUP BY s.external_id, r.report_version
        """), {"physician": _user["id"]}).mappings()
        latest = {(r["external_id"], r["report_version"]): r["latest"].isoformat() for r in replies}
    for study in studies:
        if study["id"] in plans:
            study["plan"] = plans[study["id"]]
        reply = latest.get((study["id"], study["report_version"]))
        if reply:
            study["reply_at"] = reply
    return studies


@router.get(
    "/{study_id}",
    summary="Read a study and its addenda",
    description="Radiologists can read working cases. Physicians need a signed report or matching consultation membership. Drafts require working access.",
    response_model=out.Study,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 503),
)
def get_study(study_id: str, user: ImagingReader, consultation_id: str | None = None):
    with read_session() as db:
        study_uuid = resolve_study_id(db, study_id)
        include_working_mask = can_read_working_mask(db, study_uuid, user, consultation_id)
        study = domain.get_study_by_uuid(db, study_uuid)
        if study is None:
            raise HTTPException(status_code=404, detail="Study not found")
        # Resolve aliases before reading the signed case history. Leave diagnostic reports intact.
        study["consultation_addenda"] = db.execute(text("""
            SELECT state -> 'chart_addenda' -> CAST(:case_id AS text)
            FROM app_state WHERE state_key = 'workspace'
        """), {"case_id": study["id"]}).scalar_one_or_none() or []
    if not include_working_mask:
        study.pop("clinical_note_draft", None)
    return study


@router.put(
    "/{study_id}/notes",
    summary="Save a clinical note draft",
    description="Radiologists update the working note and record an audit event.",
    response_model=out.Note,
    responses=out.errors(401, 403, 404, 503),
)
def save_note(
    study_id: str,
    body: NoteDraftRequest,
    user: CurrentUser = Depends(require_roles("radiologist")),
):
    return study_service.save_note(study_id, body.note, body.source, user.username, body.assessment)


class CriticalAlertRequest(BaseModel):
    message: str = Field(min_length=1, max_length=4000)


@router.post(
    "/{study_id}/critical-alerts",
    summary="Record a critical finding",
    description="Record a study alert and audit event in PostgreSQL. No external dispatch.",
    response_model=out.AlertEvent,
    status_code=202,
    response_description="Accepted for processing",
    responses=out.errors(401, 403, 404, 422, 503),
)
def flag_critical_finding(study_id: str, body: CriticalAlertRequest,
                          user: CurrentUser = Depends(require_roles("radiologist", "physician"))):
    message = body.message.strip()
    if not message:
        raise HTTPException(status_code=422, detail="Enter a clinical finding")
    event = {"topic": "CriticalClinicalAlert", "ts": datetime.now(timezone.utc).isoformat(),
             "payload": {"alert_id": str(uuid4()), "study_id": study_id, "actor": user.username,
                         "message": message, "recipients": [],
                         "status": "recorded", "external_delivery": "none"}}
    with SessionLocal.begin() as db:
        study = resolve_study_id(db, study_id)
        if study is None:
            raise HTTPException(status_code=404, detail="Study not found")
        event["payload"]["recipients"] = list(db.scalars(text("""
            SELECT DISTINCT username FROM app_user WHERE is_active AND user_id IN (
                SELECT assigned_user_id FROM study WHERE study_id=:study
                UNION SELECT user_id FROM study_responsibility WHERE study_id=:study
            ) ORDER BY username
        """), {"study": study}))
        db.execute(text("""UPDATE study SET clinical_data = clinical_data ||
            jsonb_build_object('critical_alert_at',CAST(:ts AS text),'critical_alert_message',CAST(:message AS text))
            WHERE study_id=:study"""), {"study":study,"ts":event["ts"],"message":message})
        db.execute(text("INSERT INTO app_state(state_key, state) VALUES ('domain_events', '{\"events\":[]}'::jsonb) ON CONFLICT DO NOTHING"))
        saved = db.execute(text("SELECT state FROM app_state WHERE state_key = 'domain_events' FOR UPDATE")).scalar_one()
        db.execute(text("UPDATE app_state SET state = CAST(:state AS jsonb), updated_at = now() WHERE state_key = 'domain_events'"),
                   {"state": json.dumps({"events": [event, *(saved or {}).get("events", [])][:100]})})
        db.execute(text("""INSERT INTO audit_log(study_id, user_id, action, entity_type, entity_id, payload_snapshot)
            VALUES (:study, (SELECT user_id FROM app_user WHERE username = :actor), 'CRITICAL_FINDING_FLAGGED', 'study', :study, CAST(:payload AS jsonb))"""),
            {"study": study, "actor": user.username, "payload": json.dumps(event)})
    return event
