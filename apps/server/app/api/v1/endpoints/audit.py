from fastapi import APIRouter, Depends, HTTPException

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.services import audit_service

router = APIRouter(prefix="/audit", tags=["audit"])


@router.get(
    "",
    summary="List recent audit events",
    description="IT and department heads can read the latest 50 events, newest first.",
    response_model=list[out.AuditEntry],
    responses=out.errors(401, 403, 503),
)
def list_audit(_user: CurrentUser = Depends(require_roles("it", "hod"))):
    return audit_service.list_audit()


@router.delete(
    "",
    summary="Reject audit deletion",
    description="The audit log is append-only. Every deletion request is rejected without modifying records.",
    status_code=405,
    response_description="Method not allowed",
    response_model=out.Error,
)
def delete_forbidden():
    raise HTTPException(status_code=405, detail="Audit log is append-only", headers={"Allow": "GET"})
