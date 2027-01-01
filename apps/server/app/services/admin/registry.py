"""Register staged artifacts without loading untrusted model code in the API."""
import hashlib
import json
import subprocess
import sys
from pathlib import Path
from typing import Literal

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text

from app.core.config import settings
from .common import audit, lock, message, require


class ImportVersion(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True)
    name: str = Field(min_length=1, max_length=160)
    version: str = Field(min_length=1, max_length=80)
    architecture: str = Field(min_length=1, max_length=120)
    filename: str = Field(pattern=r"^[\w-][\w.-]{0,175}\.(pt|pth|ckpt)$")
    sha256: str = Field(pattern=r"^[a-fA-F0-9]{64}$")
    dice: float | None = Field(default=None, ge=0, le=1)


class Deployment(BaseModel):
    action: Literal["enable", "disable"]
    reason: str = Field(default="", max_length=400)


def verify(filename, expected):
    if not settings.checkpoint_dir or not filename:
        raise HTTPException(409, "Stage the model in UDA_CHECKPOINT_DIR and import its filename first.")
    root = settings.checkpoint_dir.resolve()
    path = (root / filename).resolve()
    if path.parent != root or not path.is_file():
        raise HTTPException(409, "Checkpoint not found in the staging directory.")
    digest = hashlib.sha256()
    try:
        with path.open("rb") as stream:
            for chunk in iter(lambda: stream.read(1024 * 1024), b""):
                digest.update(chunk)
    except OSError:
        raise HTTPException(409, "Checkpoint could not be read.") from None
    if not path.stat().st_size or digest.hexdigest() != expected:
        raise HTTPException(409, "Checkpoint is empty or its SHA-256 does not match.")
    return expected


def validate_checkpoint(filename, checksum):
    root = Path(__file__).resolve().parents[5]
    runtime = settings.inference_python or Path(sys.executable)
    try:
        result = subprocess.run([str(runtime), "-m", "apps.ai_pipeline.pipeline.inference.check_readiness",
                                 str((settings.checkpoint_dir / filename).resolve()), checksum],
                                cwd=root, capture_output=True, timeout=120)
    except (OSError, subprocess.TimeoutExpired):
        raise HTTPException(503, "Check the inference runtime and UDA_INFERENCE_PYTHON.") from None
    if result.returncode:
        if b"ModuleNotFoundError" in result.stderr:
            raise HTTPException(503, "Configure UDA_INFERENCE_PYTHON with the worker dependencies.")
        raise HTTPException(409, "Checkpoint failed worker compatibility checks or is a smoke-test artifact.")


def register(db, user, body):
    checksum = verify(body.filename, body.sha256.lower())
    lock(db, "registry")
    model = db.scalar(text("""
        INSERT INTO model(model_name) VALUES (:name) ON CONFLICT(model_name)
        DO UPDATE SET model_name=excluded.model_name RETURNING model_id
    """), dict(name=body.name))
    uid = db.scalar(text("""
        INSERT INTO model_version(model_id,version_tag,architecture,hyperparameters,input_modalities,imported_at)
        VALUES (:model,:version,:arch,CAST(:params AS jsonb),'["DWI","ADC","FLAIR"]',now())
        ON CONFLICT(model_id,version_tag) DO NOTHING RETURNING version_id
    """), dict(model=model, version=body.version, arch=body.architecture,
               params=json.dumps(dict(checkpoint_sha256=checksum, filename=body.filename, dice=body.dice))))
    if not uid:
        raise HTTPException(409, "This version is already registered.")
    audit(db, user, "MODEL_IMPORT", uid)
    return message(f"Imported {body.version}. Run the readiness check.")


def get(db, uid):
    lock(db, "registry")
    return require(db.execute(text("""
        SELECT * FROM model_version WHERE version_id=:id FOR UPDATE
    """), {"id": uid}).mappings().first())


def gate(db, user, body):
    from uuid import UUID
    try:
        uid = UUID(body.version)
    except ValueError:
        raise HTTPException(422, "Use the registered version UUID.") from None
    row = get(db, uid)
    if row.deployment_status in ("ACTIVE", "DEPLOYED"):
        raise HTTPException(409, "Disable this version before changing readiness.")
    checksum = None
    if body.approve:
        hp = row.hyperparameters
        checksum = verify(hp.get("filename"), hp.get("checkpoint_sha256"))
        if set(row.input_modalities) != {"DWI", "ADC", "FLAIR"} or not row.architecture:
            raise HTTPException(409, "Required model inputs or architecture are missing.")
        validate_checkpoint(hp["filename"], checksum)
    db.execute(text("""
        UPDATE model_version SET checked_sha256=:sha,approved_sha256=NULL WHERE version_id=:id
    """), dict(sha=checksum, id=uid))
    audit(db, user, "TECHNICAL_GATE", uid, approved=body.approve, reason=body.note[:400])
    return message("Artifact and inputs verified." if checksum else "Readiness revoked.")


def deploy(db, user, uid, body):
    row = get(db, uid)
    enable = body.action == "enable"
    if enable == (row.deployment_status in ("ACTIVE", "DEPLOYED")):
        raise HTTPException(409, "Deployment state already changed. Refresh the registry.")
    if enable:
        hp = row.hyperparameters
        checksum = verify(hp.get("filename"), hp.get("checkpoint_sha256"))
        if not row.checked_sha256 or checksum != row.checked_sha256:
            raise HTTPException(409, "A passed readiness check is required for this checkpoint.")
    elif not body.reason.strip():
        raise HTTPException(422, "Enter the reason for disabling this version.")
    if enable:
        db.execute(text("SELECT version_id FROM model_version WHERE deployment_status IN ('ACTIVE','DEPLOYED') FOR UPDATE"))
    if db.scalar(text("""
        SELECT EXISTS(SELECT FROM inference_task t JOIN model_version v USING(version_id)
        WHERE t.status IN ('QUEUED','RUNNING') AND (v.version_id=:uid OR
        (:enable AND v.deployment_status IN ('ACTIVE','DEPLOYED'))))
    """), dict(uid=uid, enable=enable)):
        raise HTTPException(409, "Wait until queued and running work finishes.")
    if enable:
        db.execute(text("""
            UPDATE model_version SET deployment_status='INACTIVE'
            WHERE deployment_status IN ('ACTIVE','DEPLOYED')
        """))
    db.execute(text("""
        UPDATE model_version SET deployment_status=:status,
        deployed_at=CASE WHEN :enable THEN now() ELSE deployed_at END WHERE version_id=:uid
    """), dict(uid=uid, status="ACTIVE" if enable else "DISABLED", enable=enable))
    audit(db, user, "MODEL_" + body.action.upper(), uid, reason=body.reason)
    return message("Registry updated. Confirm the worker is running for this version.")
