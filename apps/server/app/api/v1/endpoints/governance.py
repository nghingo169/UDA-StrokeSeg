import re
from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends, HTTPException, Query

from app.api.deps import CurrentUser, require_roles
from app.db import domain
from app.db import state as store
from app.db.session import SessionLocal
from app.schemas.model_schema import ClinicalGateRequest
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
    studies = domain.list_studies()
    users = domain.list_users()
    now = datetime.now(timezone.utc)
    window = {"shift": timedelta(hours=12), "24h": timedelta(hours=24), "7d": timedelta(days=7)}[time_range]
    cutoff = now - window
    active_cases = []

    for study in studies:
        created_at = study.get("created_at")
        created = None
        if created_at:
            try:
                created = datetime.fromisoformat(created_at.replace("Z", "+00:00"))
                if created.tzinfo is None:
                    created = created.replace(tzinfo=timezone.utc)
                if created < cutoff:
                    continue
            except ValueError:
                pass

        status = str(study.get("status", ""))
        case_state = str(study.get("case_state", ""))
        if status.lower() in {"signedoff", "signed off"} or case_state.lower() in {"signedoff", "signed off"}:
            continue

        progress = study.get("progress")
        if progress not in {"waiting", "in_progress", "overdue"}:
            progress = "waiting" if case_state.lower() in {"received", "awaitingreview", "draftsaved"} else "in_progress"
        assignee = study.get("assignee") or "Unassigned"
        sla = study.get("sla")
        try:
            sla_min = int(sla) if sla is not None else None
        except (TypeError, ValueError):
            sla_min = None
        if progress == "overdue" and sla_min is not None:
            sla_min = -abs(sla_min)
        received = _received_with_day(study.get("received"), created)
        priority = status if status in {"Critical", "Priority", "Routine"} else study.get("priority")

        active_cases.append(
            {
                "id": study["id"],
                "patient": study.get("patient", ""),
                "progress": progress,
                "assignee": assignee,
                "sla_min": sla_min,
                "received": received,
                "priority": priority,
                "window": time_range,
            }
        )

    radiologists = [
        user for user in users
        if "radiolog" in str(user.get("role", "")).lower()
    ]
    with SessionLocal() as db:
        feedback = db.execute(text("""
            SELECT COUNT(*) AS feedback_count, AVG(clinical_utility_rating) AS mean_utility
            FROM clinical_feedback
        """)).mappings().one()
    roster = [
        {
            "staffId": user["id"],
            "name": user["display_name"],
            "openCases": sum(case["assignee"] == user["display_name"] for case in active_cases),
            "status": "Active",
        }
        for user in radiologists
    ]
    counts = {
        progress: sum(case["progress"] == progress for case in active_cases)
        for progress in ("waiting", "in_progress", "overdue")
    }
    return {
        "time_range": time_range,
        "metrics": {
            **counts,
            "active_cases": len(active_cases),
            "active_readers": len(radiologists),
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
        "policies": [],
        "models": [],
    }


@router.get("/overview")
def overview(
    time_range: str = Query(default="shift", pattern="^(shift|24h|7d)$"),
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


@router.get("/roster")
def roster(_user: CurrentUser = Depends(require_roles("hod"))):
    return _database_overview("7d")["roster"]


@router.post("/roster/{name}/toggle")
def toggle_roster(name: str, _user: CurrentUser = Depends(require_roles("hod"))):
    raise HTTPException(
        status_code=501,
        detail="Shift status is managed by the hospital directory and is not writable through this API",
    )


@router.get("/policies")
def policies(_user: CurrentUser = Depends(require_roles("hod"))):
    raise HTTPException(status_code=501, detail="Assignment policies are not exposed by the database API")


@router.post("/reassign")
def reassign(body: ReassignRequest, user: CurrentUser = Depends(require_roles("hod"))):
    try:
        study = domain.reassign_study(body.study_id, body.assignee)
    except ValueError as exc:
        raise HTTPException(status_code=404, detail=str(exc)) from exc
    if not study:
        raise HTTPException(status_code=404, detail="Study not found")
    store.audit("REASSIGN", user.username, body.study_id)
    return {"study_id": body.study_id, "assignee": study.get("assignee", "Unassigned")}


@router.post("/clinical-gate")
def clinical_gate(body: ClinicalGateRequest, user: CurrentUser = Depends(require_roles("hod"))):
    raise HTTPException(status_code=501, detail="Clinical model approval is not exposed by the database API")
