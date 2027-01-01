"""HRM owns identity fields. Only an administrator can change local access."""
from typing import Literal
from uuid import UUID

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field, ValidationError
from sqlalchemy import text
from sqlalchemy.exc import IntegrityError

from app.core.config import settings
from app.schemas.auth_schema import Password
from app.core.security import hash_password
from app.db.session import SessionLocal
from .common import audit, lock, message, require


class Employee(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")
    employee_id: str = Field(min_length=1, max_length=80)
    username: str = Field(min_length=1, max_length=120)
    full_name: str = Field(min_length=1, max_length=200)
    email: str = Field(pattern=r"^[^@\s]+@[^@\s]+$", max_length=320)
    department: str = Field(min_length=1, max_length=160)
    job_title: str = Field(min_length=1, max_length=160)


class Sync(BaseModel):
    employees: list[Employee] = Field(min_length=1, max_length=5000)


class Access(BaseModel):
    role: Literal["it", "hod", "physician", "radiologist"] | None
    active: bool
    initial_password: Password | None = Field(default=None, min_length=12, max_length=256)


def status(db):
    return db.scalar(text("SELECT state FROM app_state WHERE state_key='hrm_sync'")) or {}


def sync(body, user):
    if body is None:
        if not settings.hrm_export:
            raise HTTPException(409, "Select a hospital HRM JSON export or configure UDA_HRM_EXPORT.")
        try:
            body = Sync.model_validate_json(settings.hrm_export.read_bytes())
        except (OSError, ValidationError):
            raise HTTPException(422, "The configured HRM export is missing or invalid.") from None
    created = updated = 0
    if len({e.employee_id for e in body.employees}) != len(body.employees):
        raise HTTPException(409, "Duplicate employee IDs. Directory unchanged.")
    try:
        with SessionLocal.begin() as db:
            lock(db, "directory")
            for employee in body.employees:
                params = employee.model_dump()
                existing = db.execute(text("""
                    SELECT username,full_name,email,department,job_title FROM app_user
                    WHERE employee_id=:employee_id FOR UPDATE
                """), params).mappings().first()
                if not existing:
                    db.execute(text("""
                        INSERT INTO app_user(employee_id,username,full_name,email,department,job_title)
                        VALUES (:employee_id,:username,:full_name,:email,:department,:job_title)
                    """), params)
                    created += 1
                elif existing["username"] != employee.username:
                    raise HTTPException(409, "Employee ID and username disagree. Directory unchanged.")
                elif any(params[k] != v for k, v in existing.items()):
                    db.execute(text("""
                        UPDATE app_user SET full_name=:full_name,email=:email,department=:department,
                            job_title=:job_title,updated_at=now() WHERE employee_id=:employee_id
                    """), params)
                    updated += 1
            db.execute(text("""
                INSERT INTO app_state(state_key,state)
                VALUES ('hrm_sync', jsonb_build_object('at',now(),'created',CAST(:c AS int),'updated',CAST(:u AS int)))
                ON CONFLICT(state_key) DO UPDATE SET state=excluded.state,updated_at=now()
            """), dict(c=created, u=updated))
            audit(db, user, "HRM_SYNC", "directory", created=created, updated=updated)
    except IntegrityError:
        raise HTTPException(409, "Conflicting username or email. Directory unchanged.") from None
    return message(f"HRM sync complete. {created} new accounts, {updated} updated.")


def access(db, user, uid: UUID, body: Access):
    lock(db, "directory")
    if str(uid) == str(user["id"]):
        raise HTTPException(409, "Another administrator must change your access.")
    params = dict(uid=uid, role=body.role, active=body.active)
    name = require(db.scalar(text("SELECT username FROM app_user WHERE user_id=:uid FOR UPDATE"), params))
    if db.scalar(text("SELECT count(*) FROM user_role WHERE user_id=:uid"), params) > 1:
        raise HTTPException(409, "Multi-role accounts require a directory review.")
    if body.initial_password:
        if not db.scalar(text("""
            UPDATE app_user SET password_hash=:password WHERE user_id=:uid AND password_hash IS NULL
            RETURNING user_id
        """), {"uid": uid, "password": hash_password(body.initial_password)}):
            raise HTTPException(409, "Credentials already exist. No access changes were made.")
    db.execute(text("UPDATE app_user SET is_active=:active,updated_at=now() WHERE user_id=:uid"), params)
    db.execute(text("DELETE FROM user_role WHERE user_id=:uid"), params)
    if body.role:
        require(db.scalar(text("""
            INSERT INTO user_role(user_id,role_id) SELECT :uid,role_id FROM role WHERE role_name=:role
            RETURNING role_id
        """), params), "Role not configured")
    audit(db, user, "ACCOUNT_ACCESS", name, role=body.role, active=body.active)
    return message("Account access updated.")
