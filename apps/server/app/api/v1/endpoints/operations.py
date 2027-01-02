from fastapi import APIRouter, Depends, HTTPException, Response

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.db import domain
from app.db.session import SessionLocal, probe_database
from sqlalchemy import text
from app.schemas.telemetry_schema import SuspendRequest

router = APIRouter(prefix="/operations", tags=["operations"])


@router.get(
    "/health",
    summary="Check API and database health",
    description="Public API and database probe. A successful result may be served by the edge for "
                "up to five seconds. Use fresh=true to check the origin directly.",
    response_model=out.Health,
)
def health(response: Response, fresh: bool = False):
    probe_database()
    # The CDN may reuse only public successes. The browser always revalidates.
    response.headers["Cache-Control"] = "no-store" if fresh else "public, max-age=0, must-revalidate"
    response.headers["Vercel-CDN-Cache-Control"] = (
        "no-store" if fresh else "public, s-maxage=5, must-revalidate"
    )
    return {
        "status": "ok",
        "components": {"api": "healthy", "database": "healthy"},
    }


@router.get(
    "/dashboard",
    summary="Read operational metrics",
    description="IT and department heads can inspect task counts, storage, quarantine and recent audit events.",
    response_model=out.Dashboard,
    responses=out.errors(401, 403, 503),
)
def dashboard(_user: CurrentUser = Depends(require_roles("it", "hod"))):
    with SessionLocal() as db:
        study_count = db.execute(text("SELECT COUNT(*) FROM study")).scalar_one()
        task_counts = db.execute(text("""
            SELECT status, COUNT(*) AS count
            FROM inference_task
            GROUP BY status
        """)).mappings().all()
        object_stats = db.execute(text("""
            SELECT COUNT(*) AS object_count, COALESCE(SUM(file_size), 0) AS bytes_used
            FROM storage_object
        """)).mappings().one()
        quarantine = db.execute(text("""
            SELECT q.reason_code, q.created_at, s.external_id AS study_id
            FROM quarantine_log q
            LEFT JOIN study s ON s.study_id = q.study_id
            WHERE q.resolved_at IS NULL
            ORDER BY q.created_at DESC
            LIMIT 20
        """)).mappings().all()
    tasks = {str(row["status"]).lower(): int(row["count"]) for row in task_counts}
    return {
        "health": {"api": "healthy", "database": "healthy"},
        "inference_control_available": False,
        "study_count": int(study_count),
        "inference_tasks": tasks,
        "storage": {
            "object_count": int(object_stats["object_count"]),
            "bytes_used": int(object_stats["bytes_used"]),
        },
        "quarantine_count": len(quarantine),
        "quarantine": [
            {
                "study_id": row["study_id"] or "Unknown study",
                "reason": row["reason_code"],
                "created_at": row["created_at"].isoformat(),
            }
            for row in quarantine
        ],
        "events": domain.list_audit(10),
    }


@router.post(
    "/suspension",
    summary="Request inference suspension",
    description="IT and department heads cannot suspend inference while worker control is disconnected.",
    status_code=503,
    response_description="Service unavailable",
    response_model=out.Error,
    responses=out.errors(401, 403, 503),
)
def suspension(body: SuspendRequest, user: CurrentUser = Depends(require_roles("hod", "it"))):
    raise HTTPException(
        status_code=503,
        detail="Inference worker control is not connected to the database API",
    )
