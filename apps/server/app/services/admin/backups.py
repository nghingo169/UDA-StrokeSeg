"""PostgreSQL custom archives. Recovery always targets a fresh database."""
import hashlib
import os
import shutil
import subprocess
from pathlib import Path
from uuid import UUID, uuid4
from sqlalchemy.engine import make_url

import psycopg
from fastapi import HTTPException
from psycopg import sql
from sqlalchemy import text

from app.core.config import settings
from .common import audit, lock, message, require


def archive(uid):
    if not settings.backup_dir:
        raise HTTPException(409, "Configure UDA_BACKUP_DIR on a private volume first.")
    settings.backup_dir.mkdir(mode=0o700, exist_ok=True, parents=True)
    return settings.backup_dir / f"{uid}.dump"


def run(db, tool, *args, target=None):
    exe = shutil.which(tool, path=str(settings.pg_bin) if settings.pg_bin else None)
    if not exe and os.name == "nt" and not settings.pg_bin:
        exe = shutil.which(tool, path=str(Path(os.environ["ProgramFiles"]) / "PostgreSQL/17/bin"))
    if not exe:
        raise HTTPException(503, f"Install {tool} or set UDA_PG_BIN.")
    url = make_url(settings.recovery_database_url) if target and settings.recovery_database_url else db.get_bind().url
    env = os.environ.copy()
    env.update(PGHOST=url.host or "", PGPORT=str(url.port or 5432), PGUSER=url.username or "",
               PGPASSWORD=url.password or "", PGDATABASE=target or url.database, PGCONNECT_TIMEOUT="10")
    for key in ("sslmode", "sslrootcert", "sslcert", "sslkey"):
        if key in url.query:
            env["PG" + key.upper()] = url.query[key]
    try:
        subprocess.run([exe, *args], check=True, env=env, timeout=900, stdin=subprocess.DEVNULL,
                       stdout=subprocess.DEVNULL, stderr=subprocess.PIPE)
    except (OSError, subprocess.SubprocessError):
        raise HTTPException(503, f"{tool} failed. Check PostgreSQL client version, access and disk space.") from None


def digest(path):
    h = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            h.update(chunk)
    return h.hexdigest()


def create(db, user):
    lock(db, "backups")
    uid = uuid4()
    path = archive(uid)
    with path.open("xb"):
        pass
    try:
        path.chmod(0o600)
        run(db, "pg_dump", "--format=custom", "--schema=public", "--schema=app_runtime",
            "--no-owner", "--no-acl", "--file", str(path))
        db.execute(text("""
            INSERT INTO database_backup(backup_id,sha256,bytes) VALUES (:uid,:sha,:size)
        """), dict(uid=uid, sha=digest(path), size=path.stat().st_size))
        audit(db, user, "BACKUP_CREATED", uid)
    except Exception:
        path.unlink(missing_ok=True)
        raise
    return message("Database archive created. Verify integrity before recovery.")


def check(db, user, uid, request_recovery=False):
    lock(db, "backups")
    row = require(db.execute(text("SELECT * FROM database_backup WHERE backup_id=:id"),
                             {"id": uid}).mappings().first())
    if request_recovery and not row.verified_at:
        raise HTTPException(409, "Verify this backup before restoring.")
    path = archive(uid)
    if not path.is_file() or digest(path) != row.sha256:
        raise HTTPException(409, "Archive missing or checksum mismatch. Recovery blocked.")
    run(db, "pg_restore", "--file", os.devnull, str(path))
    db.execute(text("UPDATE database_backup SET verified_at=now() WHERE backup_id=:id"), {"id": uid})
    if not request_recovery:
        audit(db, user, "BACKUP_VERIFIED", uid)
        return message("Checksum and PostgreSQL archive verified.")
    request_id = db.scalar(text("""
        INSERT INTO audit_log(user_id,action,entity_type,entity_id)
        VALUES (:actor,'RECOVERY_REQUESTED',:resource,:uid) RETURNING log_id
    """), dict(actor=user["id"], resource=str(uid), uid=uid))
    return message(f"Recovery requested. Reference {request_id}. Complete on the recovery host.")


def restore(db, request_id):
    """Out-of-band only. Require a verified archive and an outstanding IT request."""
    lock(db, "backups")
    request = require(db.execute(text("""
        SELECT a.entity_id,a.user_id,b.verified_at,b.sha256 FROM audit_log a
        JOIN database_backup b ON b.backup_id=a.entity_id
        WHERE a.action='RECOVERY_REQUESTED' AND a.log_id=:id
        AND NOT EXISTS(SELECT FROM audit_log WHERE action='BACKUP_RESTORED' AND entity_type=:ref)
    """), dict(id=request_id, ref=str(request_id))).mappings().first(), "No outstanding recovery request.")
    path = archive(request.entity_id)
    if not request.verified_at or not path.is_file() or digest(path) != request.sha256:
        raise HTTPException(409, "Archive unavailable or changed since verification.")
    target = "uda_recovery_" + uuid4().hex[:16]
    source = db.get_bind().url
    if "supabase" in (source.host or "") and not settings.recovery_database_url:
        raise HTTPException(409, "Configure UDA_RECOVERY_DATABASE_URL for an isolated PostgreSQL recovery server.")
    url = (make_url(settings.recovery_database_url) if settings.recovery_database_url else source).set(drivername="postgresql")
    try:
        with psycopg.connect(url.render_as_string(hide_password=False), autocommit=True) as conn:
            conn.execute(sql.SQL("CREATE DATABASE {} TEMPLATE template0").format(sql.Identifier(target)))
            conn.execute(sql.SQL("REVOKE CONNECT ON DATABASE {} FROM PUBLIC").format(sql.Identifier(target)))
    except psycopg.Error:
        raise HTTPException(503, "Could not create an isolated recovery database. Check CREATEDB access.") from None
    # The newly created template0 database already contains the empty public schema.
    run(db, "pg_restore", "--clean", "--if-exists", "--no-owner", "--no-acl", "--single-transaction",
        "--dbname", target, str(path), target=target)
    audit(db, {"id":request.user_id}, "BACKUP_RESTORED", request_id, database=target, backup=str(request.entity_id))
    return message(f"Restored to {target}. Live database unchanged.")


if __name__ == "__main__":
    import argparse
    from app.db.session import SessionLocal

    parser = argparse.ArgumentParser(description="Recover a verified archive into a fresh PostgreSQL database.")
    parser.add_argument("request_id", type=UUID)
    args = parser.parse_args()
    try:
        with SessionLocal.begin() as session:
            result = restore(session, args.request_id)
        print(result["message"])
    except HTTPException as exc:
        parser.error(exc.detail)

