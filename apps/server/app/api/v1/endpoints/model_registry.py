from app.services.admin import registry
from fastapi import APIRouter, Depends
from fastapi import HTTPException

from app.schemas import responses as out
from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal
from app.schemas.model_schema import ClinicalGateRequest
from sqlalchemy import text

router = APIRouter(prefix="/model-registry", tags=["model-registry"])


@router.get(
    "",
    summary="List registered model versions",
    description="IT and department heads can inspect deployment state and model parameters.",
    response_model=list[out.ModelVersion],
    responses=out.errors(401, 403, 503),
)
def list_models(_user: CurrentUser = Depends(require_roles("it", "hod"))):
    with SessionLocal() as db:
        rows = db.execute(text("""
            SELECT m.model_name, mv.version_id, mv.version_tag, mv.architecture,
                   mv.deployment_status, mv.deployed_at, mv.hyperparameters, mv.checked_sha256, mv.approved_sha256
            FROM model_version mv
            JOIN model m ON m.model_id = mv.model_id
            ORDER BY mv.deployed_at DESC NULLS LAST, m.model_name, mv.version_tag
        """)).mappings().all()
    return [
        {
            "name": row["model_name"],
            "version_id": str(row["version_id"]),
            "version": row["version_tag"],
            "architecture": row["architecture"],
            "deployment_status": row["deployment_status"],
            "deployed_at": row["deployed_at"].isoformat() if row["deployed_at"] else None,
            "hyperparameters": row["hyperparameters"],
            "ready": bool(row["checked_sha256"] and row["checked_sha256"] == row["hyperparameters"].get("checkpoint_sha256")),
            "approved": bool(row["approved_sha256"] and row["approved_sha256"] == row["checked_sha256"]),
        }
        for row in rows
    ]


@router.post("/technical-gate", responses=out.errors(401,403,404,409,503))
def technical_gate(body: ClinicalGateRequest, user: CurrentUser = Depends(require_roles("it"))) -> dict:
    """Record the technical decision against a specific registered artifact checksum."""
    with SessionLocal.begin() as db:
        return registry.gate(db, user, body)
