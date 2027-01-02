"""Consultation lifecycle REST + WebSocket room sync.

Phases:
1. Radiologists and department heads request rooms. Physicians may request a review of a signed
   report or a critical study (PENDING_ASSIGNMENT).
2. Head of Department assigns the Chairman and participants (ASSIGNED).
   The standing chairman may assign themselves on a Critical study they opened.
3. Authorized members receive private LiveKit tokens. The chair ends and signs.
"""

from __future__ import annotations

import hashlib
import hmac
import json
import math
from datetime import datetime, timezone
from typing import Any

import asyncio
from time import perf_counter
from app.core.logging import logger
from fastapi import APIRouter, Depends, HTTPException, Response, WebSocket, WebSocketDisconnect

from typing import Literal
from uuid import uuid4
from sqlalchemy import text
from app.db.session import SessionLocal
from app.api.study_access import resolve_study_id
from app.schemas import responses as out
from app.api.deps import CurrentUser, get_current_user, require_roles
from pydantic import BaseModel, Field
from app.core.config import settings
from app.services.auth_service import authenticated_user
from app.db import domain, state as store
from app.models.consultation import RoleInSession, empty_member, empty_session
from app.schemas.consultation_schema import (
    AgreementRequest,
    AssignConsultationRequest,
    ConclusionRequest,
    ConsensusRequest,
    CreateConsultationRequest,
    DiscussionRequest,
    InviteMemberRequest,
    InvitationResponse,
)
from app.services import auth_service, user_service
from app.services.consultation_hub import consultation_hub
from app.services.room_canvas import RoomCanvas
from app.services.livekit_room import issue_token, close_room

router = APIRouter(prefix="/consultation", tags=["consultation"])


class PrivateDraft(BaseModel):
    note: str = Field(max_length=12000)


def private_key(draft_id: str, user: CurrentUser = Depends(require_roles("physician", "radiologist", "hod"))) -> str:
    ref, _, kind = draft_id.rpartition(":")
    if not ref or len(ref) > 128:
        raise HTTPException(422, "Invalid draft reference")
    if kind == "consultation-request":
        with SessionLocal() as db:
            ref = str(resolve_study_id(db, ref))
    elif kind in {"agreement", "diagnostic-note"}:
        _require_member(_find_session(store.room_snapshot(ref), ref), user)
    else:
        raise HTTPException(422, "Unknown draft type")
    scope = json.dumps([str(user["id"]), user.role, ref, kind])
    return "draft:" + hashlib.sha256(scope.encode()).hexdigest()


@router.get("/drafts/private", responses=out.errors(401, 403, 404))
def read_private_draft(key: str = Depends(private_key)) -> PrivateDraft:
    """Read the current clinician's private consultation note."""
    with SessionLocal() as db:
        state = db.scalar(text("SELECT state FROM app_state WHERE state_key=:key"), {"key": key})
        return PrivateDraft(note=state["note"] if state else "")


@router.put("/drafts/private", status_code=204, responses=out.errors(401, 403, 404))
def save_private_draft(body: PrivateDraft, key: str = Depends(private_key)):
    """Replace or clear a private draft without submitting a consultation."""
    with SessionLocal.begin() as db:
        if body.note.strip():
            db.execute(text("""
                INSERT INTO app_state(state_key, state) VALUES (:key, CAST(:state AS jsonb))
                ON CONFLICT(state_key) DO UPDATE SET state=excluded.state, updated_at=now()
            """), {"key": key, "state": json.dumps({"note": body.note})})
        else:
            db.execute(text("DELETE FROM app_state WHERE state_key=:key"), {"key": key})

_TERMINAL = {"FINALIZED", "COMPLETED", "CANCELLED", "ENDED_WITHOUT_CONSENSUS"}
_CLINICIANS = {"physician", "radiologist", "hod"}
_AGREEMENTS = {
    "agree": "Agree",
    "partial": "Partial",
    "disagree": "Disagree",
}
_NOTE_REQUIRED = {"Partial", "Disagree"}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


def _public_session(item: dict[str, Any]) -> dict[str, Any]:
    # Filter legacy provider credentials from older snapshots.
    public = {k: v for k, v in item.items() if k not in {"invitations", "_mask_ref"} and not k.startswith("zoom_")}
    public["invited"] = [
        {"user_id": uid, "display_name": invite.get("display_name", "Clinician"),
         "department": invite.get("department")}
        for uid, invite in item.get("invitations", {}).items()
        if invite["status"] == "pending" and item["status"] not in _TERMINAL | {"AWAITING_CONCLUSION"}
    ]
    return public


def _can_view_session(session, user):
    return (_can_assign(user) or _find_member(session, user) is not None
            or (user.get("id") and user.get("id") == session.get("requested_by_id"))
            or str(user["id"]) in session.get("invitations", {}))


def _visible_session(session, user):
    invitation = session.get("invitations", {}).get(str(user["id"]))
    if invitation and not _find_member(session, user):
        chair = next((m for m in session["members"] if m["role_in_session"] == "Chair"), {})
        status = invitation["status"]
        if status == "pending" and session["status"] in _TERMINAL | {"AWAITING_CONCLUSION"}:
            status = "expired"
        return {"id": session["id"], "study_id": "", "status": session["status"],
                "members": [], "trigger_reason": "", "created_at": invitation["sent_at"],
                "invitation_status": status, "inviter": chair.get("display_name"),
                "department": chair.get("department"), "scheduled_at": session.get("scheduled_at"),
                "meeting_method": session.get("meeting_method"), "consultation_form": session.get("consultation_form")}
    if invitation and invitation["status"] == "accepted":
        return {**_public_session(session), "accepted_invitation": True}
    result = _public_session(session)
    if _is_chair(session, user):
        result["declines"] = [invite.get("display_name", "Clinician") for invite in session.get("invitations", {}).values()
                              if invite["status"] == "declined"]
    return result


def _find_session(state: dict[str, Any], consultation_id: str) -> dict[str, Any]:
    for item in state["Consultation"]:
        if item["id"] == consultation_id:
            return item
    raise HTTPException(status_code=404, detail="Consultation not found")


def _same_person(member: dict[str, Any], user: CurrentUser) -> bool:
    """Match a panel member to the signed-in account."""
    username = str(member.get("username") or "").strip().lower()
    if username and username == str(user.username or "").strip().lower():
        return True
    user_id = str(user.get("id") or "")
    if user_id and str(member.get("user_id") or "") == user_id:
        return True
    employee_id = str(user.get("employee_id") or "").strip()
    return bool(employee_id) and str(member.get("employee_id") or "").strip() == employee_id


def _find_member(session: dict[str, Any], user: CurrentUser) -> dict[str, Any] | None:
    for member in session.get("members", []):
        if isinstance(member, dict) and _same_person(member, user):
            return member
    return None


def _require_member(session: dict[str, Any], user: CurrentUser) -> dict[str, Any]:
    member = _find_member(session, user)
    if not member:
        raise HTTPException(status_code=403, detail="Not a consultation member")
    return member


def _is_chair(session: dict[str, Any], user: CurrentUser) -> bool:
    member = _find_member(session, user)
    if not member:
        return False
    if not member.get("role_in_session"):
        return bool(session.get("lead_chair_id")) and session["lead_chair_id"] == user.get("id")
    return member["role_in_session"] == "Chair"


def _is_emergency_self_assign(
    user: CurrentUser,
    session: dict[str, Any],
    chairman_user_id: str,
) -> bool:
    """Standing chairman opens a Critical study without waiting for HoD."""
    if user.role != "physician":
        return False
    if user.get("id") != session.get("requested_by_id"):
        return False
    if chairman_user_id != user.get("id"):
        return False
    study = domain.get_study(str(session.get("study_id") or ""))
    return bool(study) and study.get("status") == "Critical"


def _next_id(state: dict[str, Any]) -> str:
    n = len(state["Consultation"]) + 1
    return f"CON-{datetime.now().strftime('%m%d')}-{n:03d}"


def _staff_id(user: dict[str, Any]) -> str:
    return str(user.get("employee_id") or "")


def _can_assign(user: CurrentUser) -> bool:
    return user.role == "hod"


def _chart_signature(consultation_id: str, username: str, signed_at: str, conclusion: str) -> str:
    secret = settings.auth_secret
    if len(secret) < 32:
        raise HTTPException(status_code=503, detail="Authentication signing key is not configured")
    message = f"{consultation_id}|{username}|{signed_at}|{conclusion}".encode()
    digest = hmac.new(secret.encode("utf-8"), message, hashlib.sha256).hexdigest()
    return f"sig-v1:{digest}"


def _member_from_user(profile: dict[str, Any], role: RoleInSession) -> dict[str, Any]:
    member = empty_member(
        user_id=profile["id"],
        username=profile["username"],
        display_name=profile["display_name"],
        role_in_session=role,
        initials=profile.get("initials", "??"),
        employee_id=_staff_id(profile),
    )
    member["department"] = profile.get("department")
    return member


def _notify(
    state: dict[str, Any],
    *,
    recipient: str,
    title: str,
    body: str,
    consultation_id: str,
) -> None:
    state.setdefault("notifications", []).insert(
        0,
        {
            "id": f"n-{consultation_id}-{recipient}-{len(state.get('notifications', []))}",
            "title": title,
            "body": body,
            "read": False,
            "recipient": recipient,
            "consultation_id": consultation_id,
            "join_path": f"Consultation/session/{consultation_id}",
        },
    )


def _require_assigned(session: dict[str, Any]) -> None:
    if session["status"] in _TERMINAL or session["status"] == "AWAITING_CONCLUSION":
        raise HTTPException(status_code=409, detail="Consultation already ended")
    if session["status"] == "PENDING_ASSIGNMENT" or not session.get("lead_chair_id"):
        raise HTTPException(status_code=409, detail="Chairman has not been assigned")


def _presence_message(session, member, action):
    session.setdefault("discussion", []).append({
        "id": str(uuid4()), "author": "System", "role_in_session": "System",
        "username": "system", "sent_at": _now(), "text": f"{member['display_name']} {action} the meeting."
    })


def _record_attendance(session: dict[str, Any], user: CurrentUser, media_role: str) -> None:
    session.setdefault("attendance", []).append(
        {
            "username": user.username,
            "employee_id": _staff_id(user),
            "display_name": user.display_name,
            "media_role": media_role,
            "joined_at": _now(),
        }
    )


def _mark_awaiting(session: dict[str, Any], reason: str) -> None:
    if session["status"] in _TERMINAL:
        return
    session["status"] = "AWAITING_CONCLUSION"
    session["lifecycle_phase"] = "closure"
    session["ended_at"] = session.get("ended_at") or _now()
    session["ended_reason"] = reason
    for member in session.get("members", []):
        if isinstance(member, dict) and member.get("presence") == "IN_ROOM":
            member["presence"] = "LEFT"


def _write_chart(state: dict[str, Any], session: dict[str, Any], user: CurrentUser) -> None:
    entry = {
        "consultation_id": session["id"],
        "study_id": session["study_id"],
        "conclusion": session.get("conclusion") or "",
        "signed_by": user.username,
        "employee_id": _staff_id(user),
        "digital_signature": session.get("digital_signature"),
        "signed_at": session.get("signed_at"),
    }
    if session.get("mask_digest"):
        entry.update(mask_digest=session["mask_digest"], mask_revision=session["mask_revision"],
                     mask_base_id=session["mask_base_id"])
    session["emr_entry"] = entry
    state.setdefault("chart_addenda", {}).setdefault(session["study_id"], []).append(entry)


def _apply_conclusion(
    state: dict[str, Any],
    consultation_id: str,
    user: CurrentUser,
    *,
    conclusion: str,
    step_up_password: str,
    agreement: str,
    agreement_note: str,
    consensus_mask_id=None,
) -> dict[str, Any]:
    session = _find_session(state, consultation_id)
    if not _is_chair(session, user):
        raise HTTPException(status_code=403, detail="Only the Chairman can sign the consultation")
    if session["status"] in _TERMINAL:
        raise HTTPException(status_code=409, detail="Already finalized")
    if session["status"] not in {"LIVE", "AWAITING_CONCLUSION"}:
        raise HTTPException(status_code=409, detail="Consultation is not ready for conclusion")
    auth_service.verify_step_up(user.username, step_up_password or "")
    if not conclusion.strip():
        raise HTTPException(status_code=400, detail="A conclusion is required")
    member = _require_member(session, user)
    # Signing must never replace an existing ballot or imply an affirmative vote.
    if agreement.strip() and not member.get("agreement_with_ai"):
        normalized = _AGREEMENTS.get(agreement.strip().lower())
        if not normalized or (normalized in _NOTE_REQUIRED and not agreement_note.strip()):
            raise HTTPException(status_code=400, detail="Invalid agreement or missing note")
        member["agreement_with_ai"] = normalized
        member["agreement_note"] = agreement_note
        session.setdefault("agreements", {})[user.username] = {
            "agreement": normalized,
            "note": agreement_note,
        }
    signed_at = _now()
    text = conclusion.strip()
    session["conclusion"] = text
    session["consensus_notes"] = text
    signed_content = text
    if consensus_mask_id is not None:
        if session.get("mask_revision"):
            raise HTTPException(409, "Save the room edits as a mask revision before selecting consensus evidence")
        session["consensus_mask_id"] = str(consensus_mask_id)
        signed_content = json.dumps({"conclusion": text, "consensus_mask_id": str(consensus_mask_id)}, sort_keys=True)
    if session.get("mask_revision"):
        # Bind the signed addendum to the room's own immutable working copy.
        snapshot = {k: session[k] for k in (
            "mask_base_id", "mask_grid_hash", "mask_revision", "mask_overrides"
        )}
        digest = hashlib.sha256(json.dumps(snapshot, sort_keys=True, separators=(",", ":")).encode()).hexdigest()
        session["mask_digest"] = digest
        signed_content = json.dumps({"conclusion": text, "mask_sha256": digest}, sort_keys=True)
    session["digital_signature"] = _chart_signature(session["id"], user.username, signed_at, signed_content)
    session["signed_by"] = user.username
    session["signed_at"] = signed_at
    session["status"] = "COMPLETED"
    session["lifecycle_phase"] = "closure"
    session["ended_at"] = session.get("ended_at") or signed_at
    for person in session.get("members", []):
        if isinstance(person, dict) and person.get("presence") == "IN_ROOM":
            person["presence"] = "LEFT"
    _write_chart(state, session, user)
    return {"session": _public_session(session)}


@router.get(
    "",
    summary="List consultation sessions",
    description="Lists room summaries by default. Use the room detail endpoint for mask and chat, "
                "or summary=false for the legacy full list.",
    response_model=list[out.Consultation],
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 503),
)
def list_Consultation(response: Response, _user: CurrentUser = Depends(get_current_user), summary: bool = True):
    response.headers["Cache-Control"] = "private, no-store"
    response.headers["X-Consultation-View"] = "summary" if summary else "full"
    if _user.role == "it":
        raise HTTPException(status_code=403, detail="Clinical access required")
    rooms = store.room_summaries() if summary else store.snapshot()["Consultation"]
    return [_visible_session(item, _user) for item in rooms
            if _can_view_session(item, _user)]


@router.get(
    "/{consultation_id}",
    summary="Read a consultation session",
    description="Clinical staff and department heads can inspect participants and meeting state.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 503),
)
def get_consultation(consultation_id: str, _user: CurrentUser = Depends(get_current_user)):
    if _user.role == "it":
        raise HTTPException(status_code=403, detail="Clinical access required")
    session = _find_session(store.room_snapshot(consultation_id), consultation_id)
    if not _can_view_session(session, _user):
        raise HTTPException(status_code=403, detail="Not a consultation member")
    return _visible_session(session, _user)


@router.post(
    "",
    summary="Request a consultation",
    description=(
        "Request a session or reopen the study's active session for a member. "
        "A nonmember receives 409 without session details. Physicians need a signed or critical study."
    ),
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
def create_consultation(
    body: CreateConsultationRequest,
    user: CurrentUser = Depends(get_current_user),
):
    if user.role not in _CLINICIANS:
        raise HTTPException(
            status_code=403,
            detail="Only clinicians can request consultations.",
        )

    # Keep unscheduled legacy requests compatible. A scheduled request must be complete.
    if not body.trigger_reason.strip():
        raise HTTPException(422, "A consultation reason is required.")
    if any((body.meeting_method, body.consultation_form, body.scheduled_at, body.venue, body.issues)):
        if not all((body.meeting_method, body.consultation_form, body.scheduled_at,
                    body.venue.strip(), body.issues.strip())):
            raise HTTPException(422, "Enter the issues, meeting details and scheduled time.")

    def write(state):
        study = domain.get_study(body.study_id)
        if not study:
            raise HTTPException(status_code=404, detail="Study not found")
        if user.role == "physician" and study.get("status") != "Critical" and study.get("report_version") is None:
            raise HTTPException(
                status_code=403,
                detail="A signed report or critical study is required.",
            )
        # store.mutate holds the workspace row lock across lookup and insertion.
        for existing in state["Consultation"]:
            if existing["study_id"] != study["id"] or existing["status"] in _TERMINAL:
                continue
            if not _find_member(existing, user):
                raise HTTPException(status_code=409, detail="A consultation is already open for this study.")
            return {**_public_session(existing), "reopened": True}

        profile = dict(user)
        consultation_id = _next_id(state)
        session = empty_session(
            consultation_id=consultation_id,
            study_id=study["id"],
            trigger_reason=body.trigger_reason.strip(),
            requested_by_id=profile["id"],
            members=[_member_from_user(profile, "Requester")],
        )
        session["created_at"] = _now()
        session["study_priority"] = study.get("status")
        session.update(body.model_dump(mode="json", include={"issues", "consultation_form", "meeting_method", "venue", "scheduled_at"}, exclude_none=True))
        session["case_summary"] = {k: study[k] for k in (
            "patient", "age", "sex", "admission_time", "department", "room", "bed", "diagnosis", "current_condition"
        ) if study.get(k) is not None}
        if body.take_chair:
            if user.role != "physician" or study.get("status") != "Critical":
                raise HTTPException(403, "Emergency chair requires a critical case and stroke physician.")
            session.update(lead_chair_id=profile["id"], status="ASSIGNED", assigned_at=_now(),
                           assigned_by=user.username, lifecycle_phase="assignment")
            session["members"][0]["role_in_session"] = "Chair"
        state["Consultation"].insert(0, session)
        return {**_public_session(session), "reopened": False}

    result = store.mutate(write)
    store.audit("CONSULT_REOPEN" if result["reopened"] else "CONSULT_CREATE", f"{user.username}|{_staff_id(user)}", result["id"])
    return result


@router.post(
    "/{consultation_id}/assign",
    summary="Assign a chair and participants",
    description="Department heads assign clinicians and notify participants. A requesting physician may self-assign on a critical study.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 503),
)
async def assign_consultation(
    consultation_id: str,
    body: AssignConsultationRequest,
    user: CurrentUser = Depends(get_current_user),
):
    def write(state):
        session = _find_session(state, consultation_id)
        emergency = _is_emergency_self_assign(user, session, body.chairman_user_id)
        if not _can_assign(user) and (not emergency or body.participant_user_ids or session["status"] != "PENDING_ASSIGNMENT"):
            raise HTTPException(
                status_code=403,
                detail="Only the Head of Department can assign the Chairman",
            )
        if session["status"] not in {"DRAFT", "PENDING_ASSIGNMENT"}:
            raise HTTPException(status_code=409, detail="Consultation can no longer be assigned")

        chairman = user_service.get_user(body.chairman_user_id)
        if not chairman or str(chairman.get("role") or "").lower() not in _CLINICIANS:
            raise HTTPException(status_code=400, detail="Chairman must be a clinician")

        members: list[dict[str, Any]] = []
        seen: set[str] = set()

        def add(profile: dict[str, Any], role: RoleInSession) -> None:
            identity = str(profile.get("username") or profile["id"]).strip().lower()
            if profile["id"] in seen or identity in seen:
                return
            if str(profile.get("role") or "").lower() not in _CLINICIANS:
                raise HTTPException(status_code=400, detail="Choose a clinician")
            if profile["id"] != session.get("requested_by_id"):
                _check_invitee(session, profile)
            seen.add(profile["id"])
            seen.add(identity)
            if role == "Member" and profile["id"] == session.get("requested_by_id"):
                role = "Requester"
            members.append(_member_from_user(profile, role))

        add(chairman, "Chair")
        for participant_id in body.participant_user_ids:
            profile = user_service.get_user(participant_id)
            if not profile:
                raise HTTPException(status_code=400, detail=f"Unknown participant {participant_id}")
            add(profile, "Member")
        requester_id = session.get("requested_by_id")
        if requester_id:
            requester = user_service.get_user(requester_id)
            if requester:
                add(requester, "Member")

        session["members"] = members
        session["lead_chair_id"] = chairman["id"]
        session["status"] = "ASSIGNED"
        session["lifecycle_phase"] = "assignment"
        session["assigned_by"] = user.username
        session["assigned_at"] = _now()

        for member in members:
            role_label = "Chairman (host)" if member["role_in_session"] == "Chair" else "Participant"
            _notify(
                state,
                recipient=member["username"],
                title=f"Consultation {session['id']} assigned",
                body=(
                    f"You are the {role_label} for {session['study_id']}. "
                    f"Open Consultation and enter room {session['id']}."
                ),
                consultation_id=session["id"],
            )
        return _public_session(session)

    result = await asyncio.to_thread(
        store.mutate, write,
        audit_entry=("CONSULT_ASSIGN", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "session.status",
        {"status": result["status"], "consultation": result},
    )
    return result


@router.post(
    "/{consultation_id}/lobby",
    summary="Enter the consultation lobby",
    description="An assigned member enters the lobby. Presence and session status are broadcast.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
async def enter_lobby(consultation_id: str, user: CurrentUser = Depends(get_current_user)):
    def write(state):
        session = _find_session(state, consultation_id)
        _require_assigned(session)
        member = _require_member(session, user)
        if member.get("presence") != "IN_ROOM":
            member["presence"] = "IN_LOBBY"
        if session["status"] in {"WAITING", "SCHEDULED", "DRAFT"}:
            session["status"] = "ASSIGNED"
            session["lifecycle_phase"] = "assignment"
        return _public_session(session)

    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_LOBBY", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "member.presence",
        {"consultation": result},
    )
    await consultation_hub.broadcast(consultation_id, "session.status", {"status": result["status"]})
    return result


@router.post(
    "/{consultation_id}/start",
    summary="Start a consultation",
    description="The assigned chair starts the session and receives LiveKit credentials when configured.",
    response_model=out.RoomAccess,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
async def start_consultation(consultation_id: str, user: CurrentUser = Depends(get_current_user)):
    def write(state):
        session = _find_session(state, consultation_id)
        _require_assigned(session)
        if not _is_chair(session, user):
            raise HTTPException(status_code=403, detail="Only the Chairman can start")
        member = _require_member(session, user)
        session["status"] = "LIVE"
        session["lifecycle_phase"] = "active"
        session["started_at"] = session.get("started_at") or _now()
        if member.get("presence") != "IN_ROOM":
            member["presence"] = "IN_ROOM"
            member["joined_at"] = _now()
            _presence_message(session, member, "joined")
            _record_attendance(session, user, "host")
        return {"session": _public_session(session), "livekit": issue_token(consultation_id, user, True)}

    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_START", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "session.status",
        {"status": "LIVE", "consultation": result["session"]},
    )
    return result


@router.post(
    "/{consultation_id}/join",
    summary="Join a consultation",
    description="Members wait until the session starts. LiveKit credentials are issued only when available.",
    response_model=out.RoomAccess,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
async def join_consultation(consultation_id: str, user: CurrentUser = Depends(get_current_user)):
    joined_at = perf_counter()
    logger.info("consultation.join stage=authorized")
    started = False

    def write(state):
        nonlocal started
        session = _find_session(state, consultation_id)
        _require_assigned(session)
        member = _require_member(session, user)
        if session["status"] != "LIVE" and not _is_chair(session, user):
            member["presence"] = "IN_LOBBY"
            if session["status"] in {"WAITING", "SCHEDULED"}:
                session["status"] = "ASSIGNED"
            return {"session": _public_session(session), "livekit": None, "waiting": True}

        if session["status"] != "LIVE" and _is_chair(session, user):
            started = True
            session["status"] = "LIVE"
            session["lifecycle_phase"] = "active"
            session["started_at"] = session.get("started_at") or _now()

        is_host = _is_chair(session, user)
        if member.get("presence") != "IN_ROOM":
            member["presence"] = "IN_ROOM"
            member["joined_at"] = _now()
            _presence_message(session, member, "joined")
            _record_attendance(session, user, "host" if is_host else "participant")
        return {"session": _public_session(session), "livekit": issue_token(consultation_id, user, is_host), "waiting": False}

    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_JOIN", user.username, consultation_id),
    )
    persisted_at = perf_counter()
    logger.info("consultation.join stage=persisted db_ms=%.0f", (persisted_at - joined_at) * 1000)
    await consultation_hub.broadcast(
        consultation_id,
        "member.presence",
        {"consultation": result["session"]},
    )
    if started:
        await consultation_hub.broadcast(
            consultation_id,
            "session.status",
            {"status": "LIVE", "consultation": result["session"]},
        )
    logger.info("consultation.join stage=complete broadcast_ms=%.0f total_ms=%.0f",
                (perf_counter() - persisted_at) * 1000, (perf_counter() - joined_at) * 1000)
    return result


@router.post(
    "/{consultation_id}/leave",
    summary="Leave a consultation",
    description="A member updates presence and broadcasts departure.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 503),
)
async def leave_consultation(consultation_id: str, user: CurrentUser = Depends(get_current_user)):
    def write(state):
        session = _find_session(state, consultation_id)
        member = _require_member(session, user)
        if session["status"] in _TERMINAL or session["status"] == "AWAITING_CONCLUSION":
            return _public_session(session)
        if session["status"] == "LIVE" and member["presence"] == "IN_ROOM":
            _presence_message(session, member, "left")
        member["presence"] = "LEFT"
        return _public_session(session)

    canvas = consultation_hub.canvases.get(consultation_id)
    if canvas:
        await canvas.flush()
    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_LEAVE", user.username, consultation_id),
    )
    if canvas:
        canvas.presence(result)
    await consultation_hub.broadcast(
        consultation_id,
        "member.presence",
        {"consultation": result},
    )
    return result


@router.post(
    "/{consultation_id}/end",
    summary="End a live consultation",
    description="The chair closes the meeting and moves the session toward conclusion.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
async def end_consultation(consultation_id: str, user: CurrentUser = Depends(get_current_user)):
    def write(state):
        session = _find_session(state, consultation_id)
        if not _is_chair(session, user):
            raise HTTPException(status_code=403, detail="Only the Chairman can end the meeting")
        if session["status"] in _TERMINAL or session["status"] == "AWAITING_CONCLUSION":
            return {"session": _public_session(session)}
        if session["status"] != "LIVE":
            raise HTTPException(status_code=409, detail="Consultation is not live")
        _mark_awaiting(session, "chair_end")
        return {"session": _public_session(session)}

    canvas = consultation_hub.canvases.get(consultation_id)
    if canvas:
        if not _is_chair(canvas.state, user):
            raise HTTPException(status_code=403, detail="Only the Chairman can end the meeting")
        # No new stroke may slip in between the last save and closing the room.
        async with canvas.lock:
            await canvas.flush()
            if canvas.failed:
                raise HTTPException(status_code=409, detail="Reload the saved outline before ending the meeting")
            result = await asyncio.to_thread(
                store.mutate_room, consultation_id, write,
                audit_entry=("CONSULT_END", user.username, consultation_id),
            )
            canvas.presence(result["session"])
    else:
        result = await asyncio.to_thread(
            store.mutate_room, consultation_id, write,
            audit_entry=("CONSULT_END", user.username, consultation_id),
        )
    await consultation_hub.broadcast(
        consultation_id,
        "session.status",
        {"status": result["session"]["status"], "consultation": result["session"]},
    )
    await close_room(consultation_id)
    return result["session"]


def _check_invitee(session, profile):
    if profile.get("role") == "physician":
        study = domain.get_study(session["study_id"])
        if not study or study.get("report_version") is None:
            raise HTTPException(409, "Physician invitations require a signed study")


@router.post(
    "/{consultation_id}/invitation-response",
    summary="Accept or decline an invitation",
    description="Only the recipient may respond. Acceptance creates membership. Repeating the same decision is safe.",
    response_model=out.Consultation, response_model_exclude_unset=True,
    responses=out.errors(401, 403, 404, 409, 503),
)
async def respond_to_invitation(consultation_id: str, body: InvitationResponse,
                                user: CurrentUser = Depends(get_current_user)):
    def write(state):
        session = _find_session(state, consultation_id)
        invite = session.get("invitations", {}).get(str(user["id"]))
        if not invite or user.role == "it":
            raise HTTPException(403, "Invitation required")
        _require_assigned(session)
        decision = "accepted" if body.decision == "accept" else "declined"
        if invite["status"] == decision:
            return _visible_session(session, user)
        if invite["status"] != "pending" or _find_member(session, user):
            raise HTTPException(409, "Invitation is no longer pending")
        if decision == "accepted":
            _check_invitee(session, user)
            session["members"].append(_member_from_user(user, "Member"))
        invite.update(status=decision, responded_at=_now())
        chair = next(m for m in session["members"] if m["role_in_session"] == "Chair")
        _notify(state, recipient=chair["username"], title="Consultation invitation",
                body=f"{user.username} {decision} the invitation.", consultation_id=session["id"])
        return _visible_session(session, user)

    result = await asyncio.to_thread(
        store.mutate, write,
        audit_entry=("CONSULT_INVITATION_RESPONSE", user.username, consultation_id),
    )
    await consultation_hub.broadcast(consultation_id, "member.presence",
        {"consultation": _public_session(_find_session(await asyncio.to_thread(store.room_snapshot, consultation_id), consultation_id))})
    return result


@router.post(
    "/{consultation_id}/invite",
    summary="Invite an on-duty clinician",
    description="Only the chair may send an invitation. A physician invitation requires a signed study.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 503),
)
async def invite_member(
    consultation_id: str,
    body: InviteMemberRequest,
    user: CurrentUser = Depends(get_current_user),
):
    """Send a pending invitation without granting room membership."""

    def write(state):
        session = _find_session(state, consultation_id)
        if session["status"] in _TERMINAL or session["status"] in {"PENDING_ASSIGNMENT", "AWAITING_CONCLUSION"}:
            raise HTTPException(status_code=409, detail="This room is not open for new invitations")
        if not _is_chair(session, user):
            raise HTTPException(status_code=403, detail="Only the chair can invite clinicians")
        profile = user_service.get_user(body.user_id)
        if not profile or str(profile.get("role") or "").lower() not in _CLINICIANS:
            raise HTTPException(status_code=400, detail="Choose an on-duty clinician")
        existing = next(
            (
                member
                for member in session.get("members", [])
                if member.get("user_id") == profile["id"]
                or (
                    member.get("username")
                    and str(member.get("username")).lower() == str(profile.get("username") or "").lower()
                )
                or (
                    profile.get("employee_id")
                    and member.get("employee_id") == profile.get("employee_id")
                )
            ),
            None,
        )
        if existing:
            return _public_session(session)
        _check_invitee(session, profile)
        invitations = session.setdefault("invitations", {})
        key = str(profile["id"])
        if invitations.get(key, {}).get("status") == "pending":
            return _public_session(session)
        invitations[key] = {
            "status": "pending", "sent_at": _now(), "display_name": profile["display_name"],
            "department": profile.get("department"),
        }
        _notify(
            state,
            recipient=profile["username"],
            title=f"Invited to consultation {session['id']}",
            body=f"Open Consultation to respond to the invitation for {session['id']}.",
            consultation_id=session["id"],
        )
        return _public_session(session)

    result = await asyncio.to_thread(
        store.mutate, write,
        audit_entry=("CONSULT_INVITE", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "member.presence",
        {"consultation": result},
    )
    return result


@router.post(
    "/{consultation_id}/discussion",
    summary="Post a discussion entry",
    description="Members add a message while discussion is open. The entry is broadcast to the room.",
    response_model=out.DiscussionEntry,
    responses=out.errors(401, 403, 404, 409, 503),
)
async def post_discussion(
    consultation_id: str,
    body: DiscussionRequest,
    user: CurrentUser = Depends(get_current_user),
):
    text = body.text.strip()

    def write(state):
        session = _find_session(state, consultation_id)
        if session["status"] != "LIVE":
            raise HTTPException(status_code=409, detail="Discussion is closed")
        member = _find_member(session, user)
        if not member:
            raise HTTPException(status_code=403, detail="Not a consultation member")
        entry = {
            "id": f"d-{session['id']}-{len(session.get('discussion') or []) + 1}",
            "author": user.display_name,
            "username": user.username,
            "role_in_session": "Secretary" if session.get("secretary_id") == member["user_id"] else member.get("role_in_session") or "Member",
            "employee_id": _staff_id(user),
            "text": text,
            "sent_at": _now(),
        }
        session.setdefault("discussion", []).append(entry)
        return {"entry": entry, "session": _public_session(session)}

    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_NOTE", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "discussion.message",
        {"message": result["entry"], "consultation": result["session"]},
    )
    return result["entry"]


@router.post(
    "/{consultation_id}/agreement",
    summary="Record an agreement vote",
    description="Members vote during a live session. Partial agreement and disagreement require a note.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 503),
)
async def save_agreement(
    consultation_id: str,
    body: AgreementRequest,
    user: CurrentUser = Depends(get_current_user),
):
    normalized = _AGREEMENTS.get(body.agreement.strip().lower(), "")
    if not normalized:
        raise HTTPException(status_code=400, detail="Invalid agreement value")
    if normalized in _NOTE_REQUIRED and not body.note.strip():
        raise HTTPException(status_code=400, detail="Note required for this vote")

    def write(state):
        session = _find_session(state, consultation_id)
        if session["status"] != "LIVE":
            raise HTTPException(status_code=409, detail="Voting is only open while the room is live")
        member = _require_member(session, user)
        member["agreement_with_ai"] = normalized
        member["agreement_note"] = body.note
        session.setdefault("agreements", {})[user.username] = {
            "agreement": normalized,
            "note": body.note,
        }
        return _public_session(session)

    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_AGREEMENT", user.username, consultation_id),
    )
    await consultation_hub.broadcast(consultation_id, "poll.updated", {"consultation": result})
    return result


@router.post(
    "/{consultation_id}/conclusion",
    summary="Sign the consultation conclusion",
    description="The chair confirms their password and signs the conclusion. Records a chart addendum and audit event.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 503),
)
async def save_conclusion(
    consultation_id: str,
    body: ConclusionRequest,
    user: CurrentUser = Depends(get_current_user),
):
    def write(state):
        return _apply_conclusion(
            state,
            consultation_id,
            user,
            conclusion=body.conclusion,
            consensus_mask_id=body.consensus_mask_id,
            step_up_password=body.step_up_password,
            agreement=body.agreement,
            agreement_note=body.agreement_note,
        )

    result = await asyncio.to_thread(
        store.mutate, write, signing_room=consultation_id,
        audit_entry=("CONSULT_CONCLUSION", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "session.status",
        {"status": "COMPLETED", "consultation": result["session"]},
    )
    await close_room(consultation_id)
    return result["session"]


@router.post(
    "/{consultation_id}/consensus",
    summary="Finalize consensus notes",
    description="The chair confirms their password to sign consensus notes and append the audited conclusion to the chart.",
    response_model=out.Consultation,
    response_model_exclude_unset=True,
    responses=out.errors(400, 401, 403, 404, 409, 503),
)
async def save_consensus(
    consultation_id: str,
    body: ConsensusRequest,
    user: CurrentUser = Depends(get_current_user),
):
    def write(state):
        return _apply_conclusion(
            state,
            consultation_id,
            user,
            conclusion=body.notes,
            consensus_mask_id=body.consensus_mask_id,
            step_up_password=body.step_up_password,
            agreement=body.agreement,
            agreement_note=body.agreement_note,
        )

    result = await asyncio.to_thread(
        store.mutate, write, signing_room=consultation_id,
        audit_entry=("CONSULT_CONSENSUS", user.username, consultation_id),
    )
    await consultation_hub.broadcast(
        consultation_id,
        "session.status",
        {"status": "COMPLETED", "consultation": result["session"]},
    )
    await close_room(consultation_id)
    return result["session"]


@router.get("/{consultation_id}/candidates", response_model=dict,
            description="Return the report signing status and eligible clinicians to the assigned chair.",
            responses=out.errors(401, 403, 404, 409, 503))
def invitation_candidates(consultation_id: str, user: CurrentUser = Depends(get_current_user)):
    session = _find_session(store.room_snapshot(consultation_id), consultation_id)
    _require_assigned(session)
    if not _is_chair(session, user):
        raise HTTPException(403, "Chair required")
    study = domain.get_study(session["study_id"]) or {}
    return {"signed": study.get("report_version") is not None, "clinicians": [
        {k: p.get(k) for k in ("id", "display_name", "department", "role")}
        for p in user_service.list_users() if p.get("role") in _CLINICIANS
    ]}


class PanelEntry(BaseModel):
    choice: Literal["Agree", "Partially agree", "Disagree"] | None = None
    action: Literal["opinion", "secretary", "external", "withdraw"]
    target: str = Field(default="", max_length=150)
    text: str = Field(default="", max_length=5000)
    organization: str = Field(default="", max_length=200)


@router.post("/{consultation_id}/panel", response_model=out.Consultation,
             description="Record a member opinion, secretary assignment, external contribution or withdrawal according to panel permissions.",
             responses=out.errors(400, 401, 403, 404, 409, 503))
async def update_panel(consultation_id: str, body: PanelEntry, user: CurrentUser = Depends(get_current_user)):
    def write(state):
        session = _find_session(state, consultation_id)
        _require_assigned(session)
        actor = _require_member(session, user)
        chair = actor["role_in_session"] == "Chair"
        secretary = session.get("secretary_id") == actor["user_id"]
        if not chair and (body.action != "opinion" or (body.target and not secretary)):
            raise HTTPException(403, "Insufficient session permissions")
        value = body.text.strip()
        if body.action == "withdraw":
            invite = session.get("invitations", {}).get(body.target)
            if not invite or invite["status"] != "pending":
                raise HTTPException(409, "Invitation no longer pending")
            invite["status"] = "withdrawn"
        elif body.action == "secretary":
            if not any(
                m["user_id"] == body.target and m["role_in_session"] in {"Member", "Requester"}
                for m in session["members"]
            ):
                raise HTTPException(400, "Choose a member")
            session["secretary_id"] = body.target
        elif body.action == "external":
            if not value or not body.organization.strip() or len(value) > 150:
                raise HTTPException(400, "Name and organization required")
            session.setdefault("external", []).append({"id": str(uuid4()), "name": value, "unit": body.organization.strip()})
        else:
            if session["status"] != "LIVE" or not (value or body.choice) or actor["presence"] != "IN_ROOM":
                raise HTTPException(409, "Join the live meeting and enter your opinion")
            external = next((p for p in session.get("external", []) if p["id"] == body.target), None)
            if body.target and not external:
                raise HTTPException(400, "Unknown participant")
            role = "Secretary" if secretary else actor["role_in_session"]
            opinions = session.setdefault("opinions", [])
            if body.choice:
                if external:
                    raise HTTPException(400, "Only members can submit an outline choice")
                # An individual panel opinion is independent of implicit report evaluation.
                previous = next((o for o in opinions if o.get("choice") and o.get("author_id") == actor["user_id"]), None)
                if previous:
                    previous.update(choice=body.choice, text=value, sent_at=_now(), role=role)
                    return _public_session(session)
            opinions.append({
                **({"choice": body.choice, "author_id": actor["user_id"]} if body.choice else {}),
                "id": str(uuid4()), "text": value, "sent_at": _now(),
                "author": external["name"] if external else actor["display_name"],
                "role": "External participant" if external else role,
                "unit": external["unit"] if external else actor.get("department"),
                "recorded_by": f"{actor['display_name']} · {role}" if external else None,
            })
        return _public_session(session)

    result = await asyncio.to_thread(
        store.mutate_room, consultation_id, write,
        audit_entry=("CONSULT_" + body.action.upper(), user.username, consultation_id),
    )
    await consultation_hub.broadcast(consultation_id, "member.presence", {"consultation": result})
    return result


def _canvas_access(session, actor):
    member = _find_member(session, actor)
    return session["status"] == "LIVE" and member and member.get("presence") == "IN_ROOM"


def _mask_sources(study_id, db):
    study = resolve_study_id(db, study_id)
    rows = db.execute(text("""
        SELECT se.metadata->'dims' AS dims, so.file_hash, sm.mask_id::text AS mask_id
        FROM series se JOIN storage_object so ON so.series_id = se.series_id
        JOIN segmentation_mask sm ON sm.study_id = se.study_id
        WHERE se.study_id = :study AND se.sequence_type = 'DWI'
          AND (sm.approval_status = 'DRAFT' OR sm.mask_type = 'DATASET_REFERENCE')
    """), {"study": study}).mappings()
    return {r["mask_id"]: (math.prod(r["dims"]), r["file_hash"]) for r in rows
            if r["dims"] and len(r["dims"]) == 3}


def _load_sources(study_id):
    with SessionLocal() as db:
        return _mask_sources(study_id, db)


def _persist_canvas(room_id, write, *, mask):
    def checked(session, db):
        first = mask and not session.get("mask_base_id")
        revision = write(session, db)
        if first and revision is not None:
            source = _mask_sources(session["study_id"], db).get(session["mask_base_id"])
            if source != (session["mask_voxels"], session["mask_grid_hash"]):
                return None
        return revision
    return store.mutate_canvas(room_id, checked, mask=mask)


@router.websocket("/{consultation_id}/ws")
async def consultation_ws(websocket: WebSocket, consultation_id: str):
    from app.core.config import settings
    token = "" if settings.cloud_api else websocket.query_params.get("token")
    if not token:
        await websocket.accept()
        try:
            token = (await asyncio.wait_for(websocket.receive_json(), 8))["token"]
        except WebSocketDisconnect:
            return
        except (TimeoutError, ValueError, KeyError, TypeError):
            await websocket.close(code=4401)
            return
    try:
        user = await asyncio.to_thread(authenticated_user, token)
        role, username = user["role"], user["username"]
    except Exception:
        await websocket.close(code=4401)
        return

    actor = CurrentUser(user)
    try:
        snapshot = _public_session(_find_session(await asyncio.to_thread(store.room_snapshot, consultation_id), consultation_id))
        if role == "it" or not _find_member(snapshot, actor):
            await websocket.close(code=4403)
            return
    except HTTPException:
        await websocket.close(code=4404)
        return

    canvases = consultation_hub.canvases
    canvas = canvases.get(consultation_id)
    if canvas is None:
        canvas = RoomCanvas(consultation_id, snapshot, _persist_canvas, consultation_hub.broadcast, _canvas_access)
        canvases[consultation_id] = canvas
    canvas.users += 1
    sources = None
    if role == "radiologist" and snapshot.get("study_id") and not canvas.state.get("mask_base_id"):
        sources = asyncio.create_task(asyncio.to_thread(_load_sources, snapshot["study_id"]))

    def log_latency(kind: str, started: float):
        elapsed = (perf_counter() - started) * 1000
        if elapsed >= 500:
            logger.warning("canvas.%s broadcast_ms=%.0f", kind, elapsed)

    async def sync_snapshot(through):
        saved = canvas.state
        member = _find_member(saved, actor)
        if saved["status"] != "LIVE" or not member or member.get("presence") != "IN_ROOM":
            return
        await websocket.send_json({"event": "canvas.sync", "payload": {
            "viewport": saved["viewport"],
            "viewport_revision": saved.get("viewport_revision", 0),
            "mask_revision": saved.get("mask_revision", 0),
            "through": through,
        }})

    # Cursor samples are transient. Keep them off the ordered edit queue.
    events = asyncio.Queue(maxsize=16)

    async def receive_events():
        try:
            while True:
                raw = await websocket.receive_text()
                try:
                    message = json.loads(raw)
                except json.JSONDecodeError:
                    continue
                if not isinstance(message, dict):
                    continue
                event = message.get("event")
                payload = message.get("payload") or {}
                if not isinstance(payload, dict):
                    continue
                sent = message.get("sent_ms")
                timing = {"sent_ms": sent} if type(sent) is int and 0 < sent < 2**53 else {}
                if event == "canvas.cursor":
                    point = {}
                    world = payload.get("world")
                    sequence = payload.get("sequence")
                    position = payload.get("slice")
                    if (isinstance(world, list) and len(world) == 3
                            and all(type(v) in (int, float) and abs(v) <= 1e9 for v in world)
                            and type(sequence) is int and 0 <= sequence <= 2
                            and type(position) is int and position >= 0):
                        point = {"world": world, "sequence": sequence, "slice": position}
                    await consultation_hub.broadcast(
                        consultation_id,
                        "canvas.cursor",
                        {
                            **point,
                            **timing,
                            "x": payload.get("x", 0),
                            "y": payload.get("y", 0),
                            "actor": username,
                            "display_name": user["display_name"],
                            "initials": user.get("initials", "??"),
                        },
                    )
                else:
                    await events.put((event, payload, timing))
        except Exception as exc:
            await events.put(exc)

    receiver = None
    try:
        async with canvas.lock:
            await consultation_hub.connect(consultation_id, websocket)
            await websocket.send_json({"event": "session.snapshot", "payload": {
                "consultation": canvas.snapshot(snapshot),
            }})
            if canvas.failed:
                await websocket.send_json({"event": "canvas.rejected", "payload": {}})
        receiver = asyncio.create_task(receive_events())
        while True:
            item = await events.get()
            if isinstance(item, Exception):
                raise item
            event, payload, timing = item

            if event == "canvas.sync":
                await sync_snapshot(payload.get("through"))

            elif event == "canvas.viewport":
                def write_viewport(session):
                    member = _find_member(session, actor)
                    if session["status"] != "LIVE" or not member or member.get("presence") != "IN_ROOM":
                        return None
                    current = session["viewport"]
                    viewport = {key: payload.get(key, current[key]) for key in ("slice", "zoom", "pan_x", "pan_y")}
                    layout = payload.get("layout", current.get("layout", "triple"))
                    sequence = payload.get("sequence", current.get("sequence", 0))
                    if (layout not in ("single", "triple")
                            or type(sequence) is not int or not 0 <= sequence <= 2
                            or type(viewport["slice"]) is not int or viewport["slice"] < 0
                            or any(type(v) not in (int, float) or abs(v) > 1e9 or not math.isfinite(v)
                                   for v in viewport.values())
                            or viewport["zoom"] <= 0):
                        return None
                    viewport.update(layout=layout, sequence=sequence)
                    session["viewport"] = viewport
                    session["viewport_revision"] = session.get("viewport_revision", 0) + 1
                    return {
                        "viewport_revision": session["viewport_revision"],
                        "viewport": viewport,
                        "actor": username,
                        "display_name": user["display_name"],
                    }

                async with canvas.lock:
                    started = perf_counter()
                    updated = None if canvas.failed else write_viewport(canvas.state)
                    request_id = payload.get("request_id")
                    if isinstance(request_id, str) and len(request_id) <= 64:
                        if updated:
                            updated["request_id"] = request_id
                        else:
                            await websocket.send_json({"event": "canvas.viewport_rejected",
                                                       "payload": {"request_id": request_id}})
                    if updated:
                        canvas.enqueue(actor)
                        await consultation_hub.broadcast(consultation_id, "canvas.viewport", {**updated, **timing})
                        log_latency("viewport", started)

            elif event == "room.signal":
                signal = payload.get("signal")
                if signal not in ("raise", "lower", "👍", "👏", "❤️", "👋"):
                    continue
                session = _find_session(await asyncio.to_thread(store.room_snapshot, consultation_id), consultation_id)
                member = _find_member(session, actor)
                if session["status"] != "LIVE" or not member or member.get("presence") != "IN_ROOM":
                    continue
                await consultation_hub.broadcast(consultation_id, event, {
                    "actor": username, "display_name": user["display_name"], "signal": signal,
                })

            elif event == "canvas.mask_stroke":
                if role != "radiologist":
                    await websocket.send_json({"event": "canvas.rejected", "payload": {}})
                    continue
                raw_indices = payload.get("indices")
                val = payload.get("value")
                mask_id = payload.get("mask_id")
                if (not isinstance(raw_indices, list) or not 0 < len(raw_indices) <= 50000
                        or any(type(idx) is not int or idx < 0 for idx in raw_indices)
                        or type(val) is not int or val not in (0, 1) or not isinstance(mask_id, str)):
                    await websocket.send_json({"event": "canvas.rejected", "payload": {}})
                    continue
                clean_indices = list(dict.fromkeys(raw_indices))

                if sources and not canvas.state.get("mask_base_id"):
                    await sources
                async with canvas.lock:
                    started = perf_counter()
                    state = canvas.state
                    if (canvas.failed or not _canvas_access(state, actor)
                            or state.get("mask_base_id", mask_id) != mask_id):
                        await websocket.send_json({"event": "canvas.rejected", "payload": {}})
                        continue
                    if not state.get("mask_base_id"):
                        source = sources.result().get(mask_id) if sources else None
                        if not source or max(clean_indices) >= source[0]:
                            await websocket.send_json({"event": "canvas.rejected", "payload": {}})
                            continue
                        state["mask_voxels"], state["mask_grid_hash"] = source
                        state["mask_base_id"] = mask_id
                    if max(clean_indices) >= state["mask_voxels"]:
                        await websocket.send_json({"event": "canvas.rejected", "payload": {}})
                        continue
                    delta = {str(idx): val for idx in clean_indices}
                    state["mask_overrides"].update(delta)
                    state["mask_revision"] = state.get("mask_revision", 0) + 1
                    canvas.enqueue(actor, delta=delta)
                    await consultation_hub.broadcast(
                        consultation_id, "canvas.mask_stroke",
                        {**timing, "indices": clean_indices, "value": val, "actor": username,
                         "revision": state["mask_revision"], "pending": True,
                         "display_name": user["display_name"]},
                    )
                    log_latency("mask_stroke", started)
    except WebSocketDisconnect:
        pass
    except Exception as exc:
        logger.warning("Canvas connection interrupted (%s)", type(exc).__name__)
        if websocket.application_state.name == "CONNECTED":
            await websocket.close(code=1011)
    finally:
        tasks = [t for t in (receiver, sources) if t]
        for task in tasks:
            task.cancel()

        async def cleanup():
            await asyncio.gather(*tasks, return_exceptions=True)
            await consultation_hub.disconnect(consultation_id, websocket)
            canvas.users -= 1
            if not canvas.users:
                await canvas.flush()
                if not canvas.users and canvases.get(consultation_id) is canvas:
                    canvases.pop(consultation_id, None)

        await asyncio.shield(cleanup())
