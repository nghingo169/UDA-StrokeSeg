"""Department availability, assignment and escalation. Writes share the intake transaction."""
from datetime import date
from typing import Literal
from uuid import UUID

from fastapi import HTTPException
from pydantic import BaseModel, ConfigDict, Field
from sqlalchemy import text

from app.core.config import settings
from app.services.admin.common import audit, require


class LeaveDates(BaseModel):
    model_config = ConfigDict(populate_by_name=True)
    starts: date = Field(alias="from")
    to: date
    kind: Literal["Annual leave", "Sick leave", "Conference", "Other"]


class LeaveCreate(LeaveDates):
    staffId: UUID


class LeaveChange(BaseModel):
    revision: int
    status: Literal["Approved", "Rejected"] | None = None
    dates: LeaveDates | None = None


class Policy(BaseModel):
    method: Literal["By specialty", "Least workload", "Round robin"]
    minutes: int = Field(gt=0, strict=True)
    routine: bool
    revision: int = Field(ge=0)


def serialize(db):
    db.execute(text("SELECT pg_advisory_xact_lock(hashtext('hod-assignment'))"))


LEAVE_ROWS_SQL = """
        SELECT id::text, staff_id::text AS "staffId", starts AS "from", ends AS "to",
               kind, status, revision,
               (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN starts AND ends AS current
        FROM hod_leave ORDER BY starts, id
    """


def leave_rows(db):
    return db.execute(text(LEAVE_ROWS_SQL)).mappings().all()


def save_leave(db, user, body, leave_id=None):
    serialize(db)
    if leave_id is None:
        staff, dates, status = body.staffId, body, "Pending"
    else:
        old = require(db.execute(text("SELECT * FROM hod_leave WHERE id=:id FOR UPDATE"),
                                 {"id": leave_id}).mappings().first())
        if old["revision"] != body.revision:
            raise HTTPException(409, "This request changed. Refresh before deciding.")
        if bool(body.status) == bool(body.dates):
            raise HTTPException(422, "Provide either a decision or edited dates.")
        if body.status and old["status"] != "Pending":
            raise HTTPException(409, "Only pending requests can be decided.")
        staff = old["staff_id"]
        dates = body.dates or LeaveDates(starts=old["starts"], to=old["ends"], kind=old["kind"])
        # Editing approved leave keeps it approved and rechecks overlaps.
        status = body.status or ("Approved" if old["status"] == "Approved" else "Pending")
    if dates.starts > dates.to:
        raise HTTPException(422, "Leave must end on or after the start date.")
    params = dict(staff=staff, start=dates.starts, end=dates.to, kind=dates.kind,
                  status=status, actor=user["id"], id=leave_id)
    require(db.scalar(text("""
        SELECT u.user_id FROM app_user u JOIN user_role ur USING(user_id) JOIN role r USING(role_id)
        WHERE u.user_id=:staff AND u.is_active
          AND lower(coalesce(nullif(r.role_name,''),r.role_code)) IN ('radiologist','physician')
    """), params), "Active clinician not found.")
    if status != "Rejected" and db.scalar(text("""
        SELECT EXISTS(SELECT FROM hod_leave WHERE staff_id=:staff AND status!='Rejected'
            AND id IS DISTINCT FROM CAST(:id AS uuid) AND starts<=:end AND ends>=:start)
    """), params):
        raise HTTPException(409, "This clinician already has leave covering these dates.")
    if leave_id is None:
        leave_id = db.scalar(text("""
            INSERT INTO hod_leave(staff_id,starts,ends,kind,changed_by)
            VALUES (:staff,:start,:end,:kind,:actor) RETURNING id
        """), params)
    else:
        db.execute(text("""
            UPDATE hod_leave SET starts=:start, ends=:end, kind=:kind, status=:status,
                revision=revision+1, changed_by=:actor, changed_at=now() WHERE id=:id
        """), params)
    audit(db, user, "LEAVE_CHANGE", leave_id, status=status)
    return {"id": str(leave_id), "status": status}


CURRENT_POLICY_SQL = """
        SELECT method, minutes, routine, revision, last_reader::text AS cursor
        FROM hod_policy ORDER BY revision DESC LIMIT 1
    """


def current_policy(db):
    row = db.execute(text(CURRENT_POLICY_SQL)).mappings().first()
    return dict(row) if row else None


def candidates(db):
    return [dict(row) for row in db.execute(text("""
        SELECT u.user_id::text AS id,
               lower(coalesce(u.department,'') || ' ' || coalesce(to_jsonb(u)->>'job_title','')) LIKE '%neuroradiolog%' AS neuro,
               (SELECT count(*) FROM study s WHERE s.assigned_user_id=u.user_id
                AND lower(s.status) NOT IN ('signedoff','signed off')
                AND NOT EXISTS (SELECT FROM report r WHERE r.study_id=s.study_id AND r.status='SIGNED')) AS load
        FROM app_user u WHERE u.is_active AND EXISTS (
            SELECT FROM user_role ur JOIN role r USING(role_id) WHERE ur.user_id=u.user_id
            AND lower(coalesce(nullif(r.role_name,''),r.role_code))='radiologist')
        AND NOT EXISTS (SELECT FROM hod_leave l WHERE l.staff_id=u.user_id AND l.status='Approved'
            AND (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN l.starts AND l.ends)
        ORDER BY u.user_id
    """)).mappings()]


def pick(readers, method, cursor):
    if method == "Round robin":
        return next((r for r in readers if r["id"] > (cursor or "")), readers[0])
    return min(readers, key=lambda r: (method == "By specialty" and not r["neuro"], r["load"], r["id"]))


def validate_policy(db, body):
    if body.minutes >= settings.critical_limit_minutes:
        raise HTTPException(422, "Threshold must be below the configured critical limit.")
    active = current_policy(db)
    if body.revision != (active["revision"] if active else 0):
        raise HTTPException(409, "Policy changed. Refresh before activating.")
    readers = candidates(db)
    if not readers:
        raise HTTPException(409, "No available radiologist. Review coverage first.")
    arrivals = db.scalar(text("SELECT count(*) FROM study WHERE created_at >= now() - interval '7 days'"))
    cursor = None
    for _ in range(arrivals):
        chosen = pick(readers, body.method, cursor)
        cursor = chosen["id"]
        chosen["load"] += 1
    return {"projection": {r["id"]: r["load"] for r in readers}, "arrivals": arrivals}


def activate(db, user, body):
    serialize(db)
    validate_policy(db, body)
    revision = body.revision + 1
    db.execute(text("""
        INSERT INTO hod_policy(revision,method,minutes,routine,activated_by)
        VALUES (:revision,:method,:minutes,:routine,:actor)
    """), {**body.model_dump(), "revision": revision, "actor": user["id"]})
    audit(db, user, "ACTIVATE_POLICY", revision, method=body.method, minutes=body.minutes, routine=body.routine)
    return {"revision": revision}


def assign_intake(db, study_id):
    serialize(db)
    policy = current_policy(db)
    if not policy:
        return
    # The provisional creator must not count toward workload for this new study.
    db.execute(text("UPDATE study SET assigned_user_id=NULL WHERE study_id=:id"), {"id": study_id})
    readers = candidates(db)
    reader = pick(readers, policy["method"], policy["cursor"])["id"] if readers else None
    params = dict(id=study_id, reader=reader, revision=policy["revision"])
    db.execute(text("""
        UPDATE study SET assigned_user_id=:reader,
            clinical_data=clinical_data || '{"progress":"waiting"}'::jsonb WHERE study_id=:id
    """), params)
    db.execute(text("""
        INSERT INTO hod_assignment(study_id,revision,reader_id) VALUES (:id,:revision,:reader)
    """), params)
    if reader:
        db.execute(text("UPDATE hod_policy SET last_reader=:reader WHERE revision=:revision"), params)


ESCALATIONS_SQL = """
        SELECT s.external_id FROM hod_assignment a JOIN study s USING(study_id)
        JOIN hod_policy p ON p.revision=a.revision
        WHERE NOT EXISTS (SELECT FROM report r WHERE r.study_id=s.study_id AND r.status='SIGNED')
          AND lower(s.status) NOT IN ('signedoff','signed off')
          AND coalesce(s.clinical_data->>'progress','waiting') IN ('waiting','overdue')
          AND (lower(coalesce(s.clinical_data->>'priority',s.status))='critical'
               OR (p.routine AND lower(coalesce(s.clinical_data->>'priority',s.status))='routine'))
          AND now() >= s.created_at + make_interval(mins => p.minutes)
    """


def escalations(db):
    return db.execute(text(ESCALATIONS_SQL)).scalars().all()

