from fastapi import APIRouter, Depends

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal
from sqlalchemy import text

router = APIRouter(prefix="/quarantine", tags=["quarantine"])


@router.get(
    "",
    summary="List quarantine records",
    description="IT and department heads can inspect the latest 200 intake exceptions and resolution times.",
    response_model=list[out.QuarantineRecord],
    responses=out.errors(401, 403, 503),
)
def list_quarantine(_user: CurrentUser = Depends(require_roles("it", "hod"))):
    with SessionLocal() as db:
        rows = db.execute(text("""
            SELECT q.quarantine_id, q.reason_code, q.details, q.created_at,
                   s.external_id AS study_id, q.resolved_at
            FROM quarantine_log q
            LEFT JOIN study s ON s.study_id = q.study_id
            ORDER BY q.created_at DESC
            LIMIT 200
        """)).mappings().all()
    return [
        {
            "id": str(row["quarantine_id"]),
            "study_id": row["study_id"],
            "reason": row["reason_code"],
            "details": row["details"],
            "created_at": row["created_at"].isoformat(),
            "resolved_at": row["resolved_at"].isoformat() if row["resolved_at"] else None,
        }
        for row in rows
    ]
