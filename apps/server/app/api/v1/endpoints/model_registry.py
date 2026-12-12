from fastapi import APIRouter, Depends
from fastapi import HTTPException

from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal
from app.schemas.model_schema import ClinicalGateRequest
from sqlalchemy import text

router = APIRouter(prefix="/model-registry", tags=["model-registry"])


@router.get("")
def list_models(_user: CurrentUser = Depends(require_roles("it", "hod"))):
    with SessionLocal() as db:
        rows = db.execute(text("""
            SELECT m.model_name, mv.version_id, mv.version_tag, mv.architecture,
                   mv.deployment_status, mv.deployed_at, mv.hyperparameters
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
        }
        for row in rows
    ]


@router.post("/technical-gate")
def technical_gate(body: ClinicalGateRequest, user: CurrentUser = Depends(require_roles("it"))):
    raise HTTPException(status_code=501, detail="Technical model approval is not exposed by the database API")
