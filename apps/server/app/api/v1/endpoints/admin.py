"""IT-only operations. Mutations and their audit entries commit together."""
from typing import Annotated, Literal
from uuid import UUID

from fastapi import APIRouter, Depends, HTTPException, Query
from pydantic import AwareDatetime, BaseModel, Field
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.api.deps import CurrentUser, require_roles
from app.db.session import SessionLocal, read_session
from app.schemas import responses as out
from app.services.admin import backups, directory, overview, registry
from app.services.admin.common import audit, lock, message, require
from app.services.inference_queue import enqueue

router = APIRouter(prefix="/admin", tags=["IT operations"], responses=out.errors(401,403,404,409,503))
Admin = Annotated[CurrentUser, Depends(require_roles("it"))]


def transaction():
    with SessionLocal.begin() as db:
        yield db


DB = Annotated[Session, Depends(transaction)]


def read_only():
    with read_session() as db:
        yield db


ReadDB = Annotated[Session, Depends(read_only)]


@router.get("/overview")
def read_workspace(user: Admin, db: ReadDB) -> dict:
    """Read operational counts, exceptions, identity metadata, backup history and personal maintenance."""
    return overview.snapshot(db, user)


@router.get("/events")
def read_events(user: Admin, db: ReadDB, before: UUID | None = None, target: str | None = None,
                limit: int = Query(200, ge=1, le=500)) -> list[dict]:
    """Read a cursor page of audit metadata, optionally restricted to one resource."""
    return overview.events(db, before, limit, target)


@router.post("/accounts/{uid}")
def change_access(uid: UUID, body: directory.Access, user: Admin, db: DB) -> dict:
    """Assign or remove an account role and change lock state."""
    return directory.access(db, user, uid, body)


@router.post("/models")
def import_version(body: registry.ImportVersion, user: Admin, db: DB) -> dict:
    """Verify a staged checkpoint digest and register the version as inactive."""
    return registry.register(db, user, body)


@router.post("/models/{uid}")
def deploy_version(uid: UUID, body: registry.Deployment, user: Admin, db: DB) -> dict:
    """Enable a verified, approved version or disable it with a reason."""
    return registry.deploy(db, user, uid, body)


def queue(db, user, study):
    versions = db.scalars(text("""
        SELECT version_id FROM model_version WHERE deployment_status IN ('ACTIVE','DEPLOYED')
        AND hyperparameters->>'checkpoint_sha256' ~ '^[a-fA-F0-9]{64}$'
    """)).all()
    if len(versions) != 1:
        raise HTTPException(409, "Enable a single model with a registered checkpoint first.")
    return enqueue(db, str(study), versions[0], user.username)


@router.post("/quarantine/{uid}/reprocess")
def reprocess(uid: UUID, user: Admin, db: DB) -> dict:
    """Recheck stored inputs and queue inference. Release only after worker success."""
    row = require(db.execute(text("""
        SELECT q.*,coalesce(q.study_id,s.study_id) AS linked FROM quarantine_log q
        LEFT JOIN study s ON s.external_id=q.details->>'accession'
        WHERE quarantine_id=:id FOR UPDATE OF q
    """), {"id": uid}).mappings().first())
    if row.resolved_at:
        raise HTTPException(409, "Already resolved.")
    if not row.linked:
        raise HTTPException(409, "Reimport the corrected study under the same accession first.")
    if row.reason_code != "MISSING_SEQUENCE" and not db.scalar(text("""
        SELECT qc_status='PASSED' AND updated_at>:held FROM study WHERE study_id=:id
    """), dict(id=row.linked, held=row.created_at)):
        raise HTTPException(409, "This study requires a passing QC update after quarantine.")
    job = queue(db, user, row.linked)
    db.execute(text("""
        UPDATE quarantine_log SET retry_task_id=:job,study_id=:study WHERE quarantine_id=:id
    """), dict(job=job["task_id"], study=row.linked, id=uid))
    audit(db, user, "QUARANTINE_RETRY", uid)
    return message("Reprocessing queued. The study stays held until inference succeeds.")


@router.post("/jobs/{uid}/retry")
def retry_job(uid: UUID, user: Admin, db: DB) -> dict:
    """Retry a failed job using the current registered model and the normal review guards."""
    row = require(db.execute(text("""
        SELECT study_id,created_at FROM inference_task
        WHERE task_id=:id AND status IN ('FAILED','ERROR') FOR UPDATE
    """), {"id": uid}).mappings().first())
    if db.scalar(text("""
        SELECT EXISTS(SELECT FROM inference_task WHERE study_id=:id AND created_at>:created)
        OR EXISTS(SELECT FROM quarantine_log WHERE study_id=:id AND resolved_at IS NULL)
    """), dict(id=row.study_id, created=row.created_at)):
        raise HTTPException(409, "A newer job or an unresolved quarantine exists for this study.")
    queue(db, user, row.study_id)
    audit(db, user, "INFERENCE_RETRY", row.study_id)
    return message("Inference queued.")


@router.post("/backups")
def create_backup(user: Admin, db: DB) -> dict:
    """Create a PostgreSQL database archive on the configured private volume."""
    return backups.create(db, user)


@router.post("/backups/{uid}/{action}")
def recover(uid: UUID, action: Literal["verify","request-recovery"], user: Admin, db: DB) -> dict:
    """Check archive integrity or request out-of-band recovery of a verified archive."""
    return backups.check(db, user, uid, action == "request-recovery")


class Maintenance(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    start: AwareDatetime
    length: int = Field(ge=1, le=12)


@router.post("/schedule")
def schedule(body: Maintenance, user: Admin, db: DB) -> dict:
    """Plan a non-overlapping maintenance window in the current administrator's schedule."""
    lock(db, "schedule:" + str(user["id"]))
    params = dict(owner=user["id"], title=body.name.strip(), start=body.start, hours=body.length)
    if not params["title"] or body.start.minute or body.start.second or body.start.microsecond:
        raise HTTPException(422, "Enter a title and an hourly start time.")
    if db.scalar(text("""
        SELECT EXISTS(SELECT FROM maintenance_task WHERE owner_id=:owner AND status='Planned'
        AND starts_at < :start + :hours * interval '1 hour' AND starts_at + hours * interval '1 hour' > :start)
    """), params):
        raise HTTPException(409, "This overlaps another planned task.")
    uid = db.scalar(text("""
        INSERT INTO maintenance_task(owner_id,title,starts_at,hours)
        VALUES (:owner,:title,:start,:hours) RETURNING task_id
    """), params)
    audit(db, user, "TASK_PLANNED", uid)
    return message("Maintenance scheduled.")


@router.post("/schedule/{uid}/{status}")
def close_task(uid: UUID, status: Literal["Completed","Cancelled"], user: Admin, db: DB) -> dict:
    """Complete or cancel a planned task belonging to this administrator."""
    require(db.scalar(text("""
        UPDATE maintenance_task SET status=:status WHERE task_id=:id AND owner_id=:owner
        AND status='Planned' RETURNING task_id
    """), dict(status=status, id=uid, owner=user["id"])))
    audit(db, user, "TASK_" + status.upper(), uid)
    return message("Task " + status.lower() + ".")
