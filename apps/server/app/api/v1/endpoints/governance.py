from uuid import UUID
from app.core.config import settings
from app.services import governance as service
import re
from statistics import median
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.db import domain

from app.db.session import SessionLocal, read_session
from app.schemas.telemetry_schema import ReassignRequest
from sqlalchemy import text

router = APIRouter(prefix="/governance", tags=["governance"])

_CLOCK_ONLY = re.compile(r"^\d{1,2}:\d{2}$")


def _received_with_day(received: object, created: datetime | None) -> str:
    """Keep the recorded clock and put the calendar day beside it."""
    clock = received.strip() if isinstance(received, str) else ""
    if clock in {"", "now"}:
        clock = created.strftime("%H:%M") if created else ""
    if created is not None and _CLOCK_ONLY.fullmatch(clock):
        return f"{created.day} {created.strftime('%b')}, {clock}"
    return clock or "—"


def _database_overview(time_range: str) -> dict:
    now = datetime.now(timezone.utc)
    window = {"all": None, "shift": timedelta(hours=12), "24h": timedelta(hours=24), "7d": timedelta(days=7)}[time_range]
    cutoff = now - window if window else None
    with read_session() as db:
        # Fetch small projections together. Keep native timestamp types for the case rows.
        feedback = db.execute(text(f"""
            SELECT COUNT(*) AS feedback_count, AVG(clinical_utility_rating) AS mean_utility,
                (SELECT jsonb_agg(l) FROM ({service.LEAVE_ROWS_SQL}) l) AS absences,
                (SELECT to_jsonb(p) FROM ({service.CURRENT_POLICY_SQL}) p) AS policy,
                ARRAY({service.ESCALATIONS_SQL}) AS late,
                (SELECT jsonb_agg(u) FROM ({domain.ACTIVE_USERS_SQL}) u) AS directory
            FROM clinical_feedback
        """)).mappings().one()
        users = domain.directory_profiles(feedback["directory"] or [])
        leave = feedback["absences"] or []
        unavailable = {row["staffId"] for row in leave if row["current"] and row["status"] == "Approved"}
        policy = feedback["policy"]
        late = set(feedback["late"])
        studies = db.execute(text("""
            SELECT s.external_id AS id,
                   COALESCE(s.clinical_data->>'patient', p.external_patient_ref, '') AS patient,
                   s.status,
                   COALESCE(s.clinical_data->>'case_state', 'InProgress') AS case_state,
                   s.clinical_data->>'progress' AS progress,
                   COALESCE(NULLIF(u.full_name, ''), NULLIF(s.clinical_data->>'assignee', ''),
                            'Unassigned') AS assignee,
                   s.clinical_data->>'sla' AS sla,
                   s.clinical_data->>'received' AS received,
                   s.clinical_data->>'priority' AS clinical_priority,
                   COALESCE(latest_report.signed_at::text, s.clinical_data->>'signed') AS signed,
                   COALESCE(latest_report.content->>'signer', s.clinical_data->>'signer', 'Unknown') AS signer,
                   latest_report.signed_at AS report_signed_at,
                   s.created_at
            FROM study s
            LEFT JOIN patient p ON p.patient_id = s.patient_id
            LEFT JOIN app_user u ON u.user_id = s.assigned_user_id
            LEFT JOIN LATERAL (
                SELECT r.signed_at, r.content
                FROM report r
                WHERE r.study_id = s.study_id AND r.status = 'SIGNED'
                ORDER BY r.report_version DESC
                LIMIT 1
            ) latest_report ON true
            WHERE CAST(:cutoff AS timestamptz) IS NULL
               OR s.created_at IS NULL
               OR s.created_at >= CAST(:cutoff AS timestamptz)
            ORDER BY (s.clinical_data->>'sla')::int ASC NULLS LAST, s.created_at DESC
        """), {"cutoff": cutoff}).mappings().all()
    active_cases = []
    durations: list[int] = []
    by_day: dict[str, list[int]] = {}
    by_reader: dict[str, list[int]] = {}

    for study in studies:
        created_at = study["created_at"]
        created = None
        if created_at:
            created = created_at if created_at.tzinfo else created_at.replace(tzinfo=timezone.utc)

        status = str(study["status"] or "")
        case_state = str(study["case_state"] or "")
        signed_value = study["signed"]
        if signed_value and created:
            try:
                signed = study["report_signed_at"] or datetime.fromisoformat(str(signed_value).replace("Z", "+00:00"))
                if signed.tzinfo is None:
                    signed = signed.replace(tzinfo=timezone.utc)
                minutes = round((signed - created).total_seconds() / 60)
                if minutes >= 0:
                    durations.append(minutes)
                    by_day.setdefault(signed.date().isoformat(), []).append(minutes)
                    by_reader.setdefault(study["signer"] or "", []).append(minutes)
            except (ValueError, TypeError):
                pass
        if signed_value or status.lower() in {"signedoff", "signed off"} or case_state.lower() in {"signedoff", "signed off"}:
            continue

        progress = study["progress"]
        if progress not in {"waiting", "in_progress", "overdue"}:
            progress = "waiting" if case_state.lower() in {"received", "awaitingreview", "draftsaved"} else "in_progress"
        if study["id"] in late:
            progress = "overdue"
        assignee = study["assignee"]
        sla = study["sla"]
        try:
            sla_min = int(sla) if sla is not None else None
        except (TypeError, ValueError):
            sla_min = None
        if progress == "overdue" and sla_min is not None:
            sla_min = -abs(sla_min)
        received = _received_with_day(study["received"], created)
        priority = status if status in {"Critical", "Priority", "Routine"} else study["clinical_priority"]

        active_cases.append(
            {
                "id": study["id"],
                "patient": study["patient"] or "",
                "progress": progress,
                "assignee": assignee,
                "sla_min": sla_min,
                "received": received,
                "priority": priority,
                "window": time_range,
                "waitingMinutes": int((now - created).total_seconds() / 60) if created else None,
            }
        )

    doctors = [
        user for user in users
        if any(role in str(user.get("role", "")).lower() for role in ("radiolog", "physician"))
    ]
    roster = [
        {
            "staffId": user["id"],
            "name": user["display_name"],
            "openCases": sum(case["assignee"] == user["display_name"] for case in active_cases),
            "status": "On leave" if user["id"] in unavailable else "Active",
            "role": "Radiologist" if "radiolog" in user["role"].lower() else "Stroke physician",
            "email": user.get("email"),
            "specialty": user.get("department"),
            "median": round(median(times)) if (times := by_reader.get(user["display_name"])) else None,
        }
        for user in doctors
    ]
    counts = {
        progress: sum(case["progress"] == progress for case in active_cases)
        for progress in ("waiting", "in_progress", "overdue")
    }
    return {
        "time_range": time_range,
        "turnaround": [
            {"day": datetime.fromisoformat(day).strftime("%d %b" if time_range == "all" else "%a"), "minutes": round(median(times))}
            for day, times in sorted(by_day.items())
        ],
        "metrics": {
            "median": round(median(durations)) if durations else None,
            **counts,
            "active_cases": len(active_cases),
            "active_readers": sum(d["role"] == "Radiologist" for d in roster),
            "feedback_count": int(feedback["feedback_count"]),
            "mean_clinical_utility": (
                float(feedback["mean_utility"]) if feedback["mean_utility"] is not None else None
            ),
        },
        "cases": active_cases,
        "fallback_queue": [
            {
                "study_id": case["id"],
                "assignee": case["assignee"],
                "reason": "SLA overdue",
            }
            for case in active_cases
            if case["progress"] == "overdue" and case["assignee"] == "Unassigned"
        ],
        "roster": roster,
        "policies": [policy] if policy else [],
        "policy": policy,
        "criticalLimit": settings.critical_limit_minutes,
        "leave": [dict(row) for row in leave],
        "models": [],
    }


@router.get(
    "/overview",
    summary="Review department workload",
    description="Department heads filter active cases by time window, progress and doctor.",
    response_model=out.Overview,
    responses=out.errors(401, 403, 503),
)
def overview(
    time_range: str = Query(default="shift", pattern="^(all|shift|24h|7d)$"),
    progress: str = Query(default="All"),
    doctor: str = Query(default="All"),
    _user: CurrentUser = Depends(require_roles("hod")),
):
    data = _database_overview(time_range)
    cases = data["cases"]
    if progress != "All":
        cases = [case for case in cases if case["progress"] == progress]
    if doctor != "All":
        cases = [case for case in cases if case["assignee"] == doctor]
    counts = {
        key: sum(case["progress"] == key for case in cases)
        for key in ("waiting", "in_progress", "overdue")
    }
    data["cases"] = cases
    data["metrics"].update(counts)
    return data


@router.get(
    "/roster",
    summary="List department readers",
    description="Department heads can inspect radiologist availability and open case counts.",
    response_model=list[out.Reader],
    responses=out.errors(401, 403, 503),
)
def roster(_user: CurrentUser = Depends(require_roles("hod"))):
    return [d for d in _database_overview("7d")["roster"] if d["role"] == "Radiologist"]


@router.post(
    "/roster/{name}/toggle",
    summary="Request a shift status change",
    description="Department heads cannot change hospital-managed shifts through this API.",
    status_code=501,
    response_description="Feature not implemented",
    response_model=out.Error,
    responses=out.errors(401, 403, 503),
)
def toggle_roster(name: str, _user: CurrentUser = Depends(require_roles("hod"))):
    raise HTTPException(
        status_code=501,
        detail="Shift status is managed by the hospital directory and is not writable through this API",
    )


hod = Depends(require_roles("hod"))


@router.get("/policies", responses=out.errors(401, 403, 404, 409, 503))
def policies(_user: CurrentUser = hod) -> dict:
    """Read the current policy and configured threshold limit."""
    with read_session() as db:
        return {"policy": service.current_policy(db), "criticalLimit": settings.critical_limit_minutes}


@router.post("/policies/validate", responses=out.errors(401, 403, 404, 409, 503))
def validate_policy(body: service.Policy, _user: CurrentUser = hod) -> dict:
    """Check coverage and project workload using recent intake volume."""
    with read_session() as db:
        return service.validate_policy(db, body)


@router.post("/policies/activate", responses=out.errors(401, 403, 404, 409, 503))
def activate_policy(body: service.Policy, user: CurrentUser = hod) -> dict:
    """Validate and activate a new version for future studies only."""
    with SessionLocal.begin() as db:
        return service.activate(db, user, body)


@router.get("/escalations", responses=out.errors(401, 403, 404, 409, 503))
def alerts(_user: CurrentUser = hod) -> list[str]:
    """List unread studies past their assigned escalation threshold."""
    with read_session() as db:
        return service.escalations(db)


@router.post("/leave", status_code=201, responses=out.errors(401, 403, 404, 409, 503))
def create_leave(body: service.LeaveCreate, user: CurrentUser = hod) -> dict:
    """Record a pending leave request for an active doctor."""
    with SessionLocal.begin() as db:
        return service.save_leave(db, user, body)


@router.patch("/leave/{leave_id}", responses=out.errors(401, 403, 404, 409, 503))
def update_leave(leave_id: UUID, body: service.LeaveChange, user: CurrentUser = hod) -> dict:
    """Approve, reject or edit a leave request against its current revision."""
    with SessionLocal.begin() as db:
        return service.save_leave(db, user, body, leave_id)


@router.post(
    "/reassign",
    summary="Reassign a study",
    description="Department heads update the assigned reader and record an audit event.",
    response_model=out.Assignment,
    responses=out.errors(401, 403, 404, 503),
)
def reassign(body: ReassignRequest, user: CurrentUser = Depends(require_roles("hod"))):
    try:
        study = domain.reassign_study(body.study_id, body.assignee)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    if not study:
        raise HTTPException(status_code=404, detail="Study not found")
    domain.write_audit("REASSIGN", user.username, body.study_id, reason=body.reason)
    return {"study_id": body.study_id, "assignee": study.get("assignee", "Unassigned")}
