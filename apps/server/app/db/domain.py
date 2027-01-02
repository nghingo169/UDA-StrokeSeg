"""SQL helpers for the PostgreSQL-backed domain services."""

from __future__ import annotations

import json
from typing import Any
from uuid import UUID, uuid4

from fastapi import HTTPException
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.db.session import SessionLocal, read_session
from app.services.governance import assign_intake, serialize
from app.services.imaging_sources import MRI_MODALITIES, imaging_url
from app.services.retained_measurements import attach_measurements
from app.db.signed_reports import (
    ReportCorrectionForbidden,
    ReportReleaseConflict,
    current_mask,
    get_signed_report,
    registered_dwi_grid,
    save_signed_report,
    signed_snapshot_fields,
)
from app.db.study_lookup import resolve_study_uuid

_USER_COLUMNS = """
    u.user_id, u.username, u.email, u.full_name, u.department,
    u.employee_id, u.is_active,
    COALESCE(NULLIF(r.role_name, ''), r.role_code) AS role_name
"""


def _initials(display_name: str | None) -> str:
    parts = [
        part
        for part in (display_name or "").replace(".", " ").split()
        if part and part.lower() not in {"dr"}
    ]
    letters = "".join(part[0] for part in parts[:2]).upper()
    return letters or "??"


def _directory_user(row: Any) -> dict[str, Any]:
    display_name = row["full_name"] or row["username"]
    return {
        "id": str(row["user_id"]),
        "username": row["username"],
        "email": row["email"],
        "display_name": display_name,
        "department": row["department"],
        "employee_id": row["employee_id"] or "",
        "is_active": row["is_active"],
        "role": row["role_name"],
        "initials": _initials(display_name),
    }


ACTIVE_USERS_SQL = f"""
            SELECT {_USER_COLUMNS}
            FROM app_user u
            LEFT JOIN user_role ur ON ur.user_id = u.user_id
            LEFT JOIN role r ON r.role_id = ur.role_id
            WHERE u.is_active = true
            ORDER BY u.user_id, r.access_level DESC NULLS LAST
        """


def list_users() -> list[dict[str, Any]]:
    with read_session() as db:
        return directory_profiles(db.execute(text(ACTIVE_USERS_SQL)).mappings().all())


def directory_profiles(rows):
    users: dict[str, dict[str, Any]] = {}
    for row in rows:
        key = str(row["user_id"])
        item = users.get(key)
        if item is None:
            users[key] = _directory_user(row)
            continue
        if not item.get("role") and row["role_name"]:
            item["role"] = row["role_name"]
    return sorted(users.values(), key=lambda item: (item.get("display_name") or "").lower())


def find_user(username: str, role: str | None = None, password: str | None = None) -> dict[str, Any] | None:
    # The credential never enters the directory profile, even on login.
    credential = ", u.password_hash" if password is not None else ""
    role_filter = "AND COALESCE(NULLIF(r.role_name, ''), r.role_code) = :role" if role else ""
    params: dict[str, Any] = {"username": username}
    if role:
        params["role"] = role
    with read_session() as db:
        row = db.execute(text(f"""
            SELECT {_USER_COLUMNS}{credential}
            FROM app_user u
            JOIN user_role ur ON ur.user_id = u.user_id
            JOIN role r ON r.role_id = ur.role_id
            WHERE u.username = :username AND u.is_active = true
              {role_filter}
            ORDER BY r.access_level DESC LIMIT 1
        """), params).mappings().first()
    if row and password is not None:
        from app.core.security import verify_password
        if not verify_password(password, row["password_hash"]):
            return None
    return _directory_user(row) if row else None


def session_user(username: str, role: str, digest: str, sid: str, legacy: bool, *, include_page=False):
    """Check revocation, expiry and the current directory role in one round trip."""
    with read_session() as db:
        row = db.execute(text(f"""
            SELECT {_USER_COLUMNS}, us.last_state->>'page' AS saved_page
            FROM app_user u
            JOIN user_role ur ON ur.user_id = u.user_id
            JOIN role r ON r.role_id = ur.role_id
            LEFT JOIN user_session us ON us.token_hash = :digest
            WHERE u.username = :username AND u.is_active = true
              AND COALESCE(NULLIF(r.role_name, ''), r.role_code) = :role
              AND ((us.user_id = u.user_id AND us.status = 'ACTIVE' AND us.expires_at > now()
                    AND us.session_id::text = :sid)
                   OR (:legacy AND us.token_hash IS NULL))
            ORDER BY r.access_level DESC LIMIT 1
        """), {"username": username, "role": role, "digest": digest,
               "sid": sid, "legacy": legacy}).mappings().first()
        if not row:
            return None
        profile = _directory_user(row)
        if include_page:
            profile["page"] = row["saved_page"]
        return profile


def password_hash_for(username: str) -> str | None:
    with read_session() as db:
        return db.execute(text("""
            SELECT password_hash FROM app_user
            WHERE username = :username AND is_active = true
        """), {"username": username}).scalar_one_or_none()


def get_directory_user(user_id: str) -> dict[str, Any] | None:
    """Resolve a production HRM user by UUID, username, or employee id."""
    key = str(user_id or "").strip()
    if not key:
        return None
    with read_session() as db:
        row = db.execute(text(f"""
            SELECT {_USER_COLUMNS}
            FROM app_user u
            LEFT JOIN user_role ur ON ur.user_id = u.user_id
            LEFT JOIN role r ON r.role_id = ur.role_id
            WHERE u.is_active = true
              AND (
                lower(u.user_id::text) = lower(:key)
                OR lower(u.username) = lower(:key)
                OR u.employee_id = :key
              )
            ORDER BY r.access_level DESC NULLS LAST
            LIMIT 1
        """), {"key": key}).mappings().first()
    return _directory_user(row) if row else None


def write_audit(action: str, actor: str, resource: str, result: str = "OK", *, reason: str | None = None) -> None:
    with SessionLocal.begin() as db:
        insert_audit(db, action, actor, resource, result, reason=reason)


def insert_audit(db, action, actor, resource, result="OK", *, reason=None):
    db.execute(text("""
        INSERT INTO audit_log(user_id, study_id, action, entity_type, payload_snapshot)
        VALUES ((SELECT user_id FROM app_user WHERE username = :username),
                (SELECT study_id FROM study WHERE external_id = :entity_type),
                :action, :entity_type, CAST(:payload AS jsonb))
    """), {"username": actor, "action": action, "entity_type": resource,
           "payload": json.dumps({"result": result, "reason": reason} if reason else {"result": result})})



def list_audit(limit: int = 50) -> list[dict[str, Any]]:
    with SessionLocal() as db:
        rows = db.execute(text("""
            SELECT a.created_at, a.action, a.entity_type, a.payload_snapshot,
                   u.username
            FROM audit_log a LEFT JOIN app_user u ON u.user_id = a.user_id
            ORDER BY a.created_at DESC LIMIT :limit
        """), {"limit": limit}).mappings().all()
    return [{"ts": row["created_at"].isoformat(), "event": row["action"],
             "actor": row["username"] or "system", "resource": row["entity_type"],
             "result": (row["payload_snapshot"] or {}).get("result", "OK")}
            for row in rows]


_STUDY_SELECT = """
    SELECT
        s.study_id,
        s.external_id,
        s.accession_no,
        s.status,
        s.baseline_nihss,
        s.qc_status,
        s.clinical_data,
        s.created_at,
        s.updated_at,
        p.external_patient_ref AS patient_ref,
        u.full_name AS assignee_name,
        NULLIF(concat_ws(' ', scanner.vendor, scanner.model_name), '') AS scanner_name,
        sm.mask_id,
        sm.task_id = job.task_id AS current_inference_mask,
        job.output_metadata->>'artifact_sha256' AS artifact_digest,
        job.output_metadata->'input_sha256' AS inference_inputs,
        sm.mask_type,
        sm.approval_status AS mask_approval_status,
        sm.version_no AS mask_version_no,
        sm.dice_score AS db_dice_score,
        lm.lesion_volume AS db_volume,
        lm.cluster_count AS db_clusters,
        lm.laterality AS db_laterality,
        lm.vascular_territory AS db_territory,
        lm.diameter AS db_diameter,
        lm.surface_area AS db_surface_area,
        lm.suggested_text AS db_suggestion,
        job.status AS inference_status, job.version_id::text AS inference_version_id,
        job.output_metadata->>'checkpoint_sha256' AS inference_checkpoint,
        COALESCE(job.output_metadata->>'mode',CASE WHEN job.task_id IS NOT NULL THEN 'primary' END) AS inference_mode,
        CASE WHEN job.output_metadata->>'mode'='comparison' AND job.status='COMPLETED'
             THEN jsonb_build_object('volume_ml',job.output_metadata->'lesion_volume_ml',
                                     'clusters',job.output_metadata->'cluster_count') END AS inference_comparison,
        latest_report.content - 'document' AS report_content,
        latest_report.signed_at AS report_signed_at,
        latest_report.report_version AS report_version,
        latest_report.signed_mask_measurements,
        latest_report.signoff_request_sha256,
        COALESCE(latest_report.has_signed_mask, false) AS has_signed_mask,
        COALESCE(sr.sources, '[]'::jsonb) AS series_sources
    FROM study s
    JOIN patient p ON p.patient_id = s.patient_id
    LEFT JOIN app_user u ON u.user_id = s.assigned_user_id
    LEFT JOIN scanner ON scanner.scanner_id = s.scanner_id
    LEFT JOIN LATERAL (
        SELECT status,version_id,task_id,output_metadata FROM inference_task
        WHERE study_id=s.study_id AND execution_queue='scientific-strokeseg'
        ORDER BY created_at DESC,task_id DESC LIMIT 1
    ) job ON true
    LEFT JOIN LATERAL (
        SELECT content, signed_at, report_version, signed_mask_measurements, signoff_request_sha256,
               final_mask_data IS NOT NULL AS has_signed_mask
        FROM report
        WHERE study_id = s.study_id AND status = 'SIGNED'
        ORDER BY report_version DESC
        LIMIT 1
    ) latest_report ON true
    LEFT JOIN LATERAL (
        SELECT mask_id, mask_type, approval_status, version_no, dice_score, task_id
        FROM segmentation_mask
        WHERE study_id = s.study_id AND object_key IS NOT NULL
          AND mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
        ORDER BY (mask_type = 'DATASET_REFERENCE'), version_no DESC, created_at DESC, mask_id
        LIMIT 1
    ) sm ON latest_report.report_version IS NULL
    LEFT JOIN LATERAL (
        SELECT m.lesion_volume, m.cluster_count, m.laterality, m.vascular_territory, m.diameter, m.surface_area,
               d.suggested_text
        FROM lesion_measurement m
        LEFT JOIN diagnostic_suggestion d ON d.mask_id=m.mask_id
            AND d.measurement_no=m.measurement_no AND d.study_id=s.study_id
        WHERE m.mask_id = sm.mask_id
        ORDER BY m.measured_at DESC NULLS LAST, m.measurement_no DESC, d.generated_at DESC NULLS LAST
        LIMIT 1
    ) lm ON true
    LEFT JOIN LATERAL (
        SELECT
            jsonb_agg(jsonb_build_object(
                'modality', upper(btrim(COALESCE(NULLIF(btrim(ser.sequence_type), ''), ser.modality))),
                'storage_id', so.storage_object_id, 'file_url', so.file_url, 'object_key', so.object_key, 'bucket', so.bucket, 'depth', ser.file_count
            ) ORDER BY ser.series_number NULLS LAST, ser.series_id, so.storage_object_id) AS sources
        FROM series ser
        JOIN storage_object so ON so.series_id = ser.series_id
        WHERE ser.study_id = s.study_id
    ) sr ON true
"""


def _study(row: Any) -> dict[str, Any]:
    data = dict(row._mapping)
    clinical = data.pop("clinical_data", {}) or {}
    series_urls = {}
    series_depth = None
    for source in data.pop("series_sources"):
        modality = source["modality"]
        if modality not in MRI_MODALITIES or modality.lower() in series_urls:
            continue
        url = imaging_url(source["file_url"], source["bucket"], source["object_key"], source["storage_id"])
        if url:
            series_urls[modality.lower()] = url
            if modality == "DWI":
                series_depth = source["depth"]

    db_volume = data.pop("db_volume", None)
    db_clusters = data.pop("db_clusters", None)
    db_laterality = data.pop("db_laterality", None)
    db_territory = data.pop("db_territory", None)
    db_diameter = data.pop("db_diameter", None)
    db_surface_area = data.pop("db_surface_area", None)
    db_dice_score = data.pop("db_dice_score", None)
    mask_type = data.pop("mask_type", None)
    assignee_name = data.pop("assignee_name", None)
    scanner_name = data.pop("scanner_name", None)
    baseline_nihss = data.pop("baseline_nihss", None)
    qc_status = data.pop("qc_status", None)
    accession_no = data.pop("accession_no", None)
    created_at = data.pop("created_at", None)
    updated_at = data.pop("updated_at", None)
    report_content = data.pop("report_content", None) or {}
    report_signed_at = data.pop("report_signed_at", None)
    report_version = data.pop("report_version", None)

    ordered_series = [seq for seq in MRI_MODALITIES if seq.lower() in series_urls]

    result = {
        **clinical,
        "id": data.pop("external_id"),
        "accession_no": accession_no or clinical.get("accession_no"),
        "suggested_note": data.pop("db_suggestion", None) or clinical.get("suggested_note"),
        **{k: data.get(k) for k in ("inference_status","inference_version_id","inference_checkpoint",
                                   "inference_mode","inference_comparison")},
        "status": data.pop("status"),
        "patient": clinical.get("patient", data.pop("patient_ref", "")),
        "nihss": baseline_nihss if baseline_nihss is not None else clinical.get("nihss", 0),
        "qc_status": qc_status or clinical.get("qc_status"),
        "scanner": scanner_name or clinical.get("scanner"),
        "assignee": assignee_name or clinical.get("assignee", "Unassigned"),
        "volume": float(db_volume) if db_volume is not None else clinical.get("volume", 0),
        "clusters": int(db_clusters) if db_clusters is not None else clinical.get("clusters", 0),
        "side": db_laterality or clinical.get("side", "Undetermined"),
        "territory": db_territory or clinical.get("territory", "-"),
        "diameter_mm": float(db_diameter) if db_diameter is not None else clinical.get("diameter_mm"),
        "surface_area_mm2": float(db_surface_area) if db_surface_area is not None else clinical.get("surface_area_mm2"),
        "dice_score": float(db_dice_score) if db_dice_score is not None else clinical.get("dice_score"),
        "mask_id": str(data["mask_id"]) if data["mask_id"] else None,
        "mask_type": mask_type,
        "mask_approval_status": data["mask_approval_status"],
        "mask_version": {
            "DATASET_REFERENCE": "ISLES-2022 reference",
            "AI_DRAFT": f"AI draft {data['mask_version_no'] or 1:02d}",
            "HUMAN_REVISION": f"Revision {data['mask_version_no'] or 1:02d}",
        }.get(mask_type, "No mask"),
        "case_state": clinical.get("case_state", "InProgress"),
        "series": ordered_series or clinical.get("series") or [],
        "series_urls": series_urls,
        "series_depth": series_depth,
        "measurement_available": db_volume is not None,
        "signed": report_signed_at.isoformat() if report_signed_at else clinical.get("signed", ""),
        "signer": report_content.get("signer") or clinical.get("signer", "Unknown"),
        "report_version": report_version,
        "has_signed_mask": data.pop("has_signed_mask", False),
        "treatment": clinical.get("treatment"),
        "created_at": created_at.isoformat() if created_at else None,
        "updated_at": updated_at.isoformat() if updated_at else None,
        "_db_id": str(data.pop("study_id")),
    }
    if report_version is not None or "SignedOff" in (result["status"], result["case_state"]):
        result.update(signed_snapshot_fields({
            **data, "content": report_content, "has_signed_mask": result["has_signed_mask"],
        }))
        result["clinical_note"] = report_content.get("clinical_note", "")
        result["case_state"] = "SignedOff"
    else:
        attach_measurements(result, data)
    return result


def physician_worklist(user_id, priority=None, query=None):
    # Physicians only receive identifiers, status and their own order flag.
    conditions = ["(sr.user_id IS NOT NULL OR s.status = 'Critical')"]
    params = {"actor": user_id}
    if priority and priority != "All":
        conditions.append("s.status = :priority")
        params["priority"] = priority
    if query:
        conditions.append("(lower(s.external_id) LIKE lower(:q) OR lower(p.external_patient_ref) LIKE lower(:q))")
        params["q"] = f"%{query}%"
    with read_session() as db:
        rows = db.execute(text(f"""
            SELECT s.external_id, s.status, sr.user_id IS NOT NULL AS ordered
            FROM study s JOIN patient p ON p.patient_id = s.patient_id
            LEFT JOIN (SELECT DISTINCT study_id, user_id FROM study_responsibility
                       WHERE user_id = :actor AND responsibility = 'ORDERING_PHYSICIAN') sr
              ON sr.study_id = s.study_id
            WHERE {' AND '.join(conditions)}
            ORDER BY (s.clinical_data->>'sla')::int ASC NULLS LAST, s.created_at DESC
        """), params)
        return [{"id": row.external_id, "status": row.status,
                 **({"originals_available": True} if row.ordered else {})} for row in rows]


def list_studies(priority: str | None = None, query: str | None = None) -> list[dict[str, Any]]:
    conditions = ["1 = 1"]
    params: dict[str, Any] = {}
    if priority and priority != "All":
        conditions.append("s.status = :priority")
        params["priority"] = priority
    if query:
        conditions.append(
            "(lower(s.external_id) LIKE lower(:like_query) OR lower(p.external_patient_ref) LIKE lower(:like_query))"
        )
        params["like_query"] = f"%{query}%"
    sql = f"""
        {_STUDY_SELECT}
        WHERE {' AND '.join(conditions)}
        ORDER BY (s.clinical_data->>'sla')::int ASC NULLS LAST, s.created_at DESC
    """
    with read_session() as db:
        rows = db.execute(text(sql), params).all()
    return [_study(row) for row in rows]


def signed_worklist(role: str, actor: str) -> list[dict[str, Any]]:
    """Join only this actor's release data in the same snapshot as the signed study."""
    extra, join = "", ""
    if role == "radiologist":
        extra = ", feedback.total, feedback.correction_reason"
        join = """
            LEFT JOIN (
                SELECT r.study_id, r.report_version, r.correction_reason, count(m.message_id) AS total
                FROM report r
                LEFT JOIN report_message m ON m.report_id = r.report_id AND m.kind = 'feedback'
                WHERE r.signed_by = :actor AND r.status = 'SIGNED'
                GROUP BY r.study_id, r.report_version, r.correction_reason
            ) feedback USING (study_id, report_version)
        """
    elif role == "physician":
        extra = ", plan.treatment_decision, plan.comments, plan.recorded, plan.full_name, replies.latest"
        join = """
            LEFT JOIN (
                SELECT DISTINCT ON (f.study_id) f.study_id, f.treatment_decision, f.comments,
                       f.created_at AS recorded, u.full_name
                FROM clinical_feedback f JOIN app_user u ON u.user_id = f.author_id
                WHERE f.author_id = :actor AND NULLIF(trim(f.treatment_decision), '') IS NOT NULL
                ORDER BY f.study_id, f.created_at DESC, f.feedback_id DESC
            ) plan USING (study_id)
            LEFT JOIN (
                SELECT r.study_id, r.report_version, max(m.created_at) AS latest
                FROM report_message m JOIN report r ON r.report_id = m.report_id
                WHERE m.kind = 'reply' AND m.physician_id = :actor AND r.status = 'SIGNED'
                GROUP BY r.study_id, r.report_version
            ) replies USING (study_id, report_version)
        """
    with read_session() as db:
        rows = db.execute(text(f"""
            SELECT base.*{extra}
            FROM ({_STUDY_SELECT} WHERE s.status = 'SignedOff'
                  AND latest_report.report_version IS NOT NULL) base
            {join}
            ORDER BY (base.clinical_data->>'sla')::int ASC NULLS LAST, base.created_at DESC
        """), {"actor": actor}).all()
    studies = []
    for row in rows:
        study = _study(row)
        study.pop("clinical_note_draft", None)
        if role == "radiologist":
            study.update(feedback_count=row.total, correction_reason=row.correction_reason)
        elif role == "physician":
            if row.treatment_decision:
                study["plan"] = {"treatment": row.treatment_decision, "assessment": row.comments or "",
                                 "recorded": row.recorded.isoformat(), "author": row.full_name}
            if row.latest:
                study["reply_at"] = row.latest.isoformat()
        studies.append(study)
    return studies


def get_study(study_id: str) -> dict[str, Any] | None:
    with SessionLocal() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        row = db.execute(text(f"{_STUDY_SELECT} WHERE s.study_id = :study_id"),
                         {"study_id": study_uuid}).first() if study_uuid else None
    return _study(row) if row else None


def get_study_by_uuid(db: Session, study_uuid: UUID) -> dict[str, Any] | None:
    row = db.execute(text(f"{_STUDY_SELECT} WHERE s.study_id = :study_id"),
                     {"study_id": study_uuid}).first()
    return _study(row) if row else None


def reassign_study(study_id: str, assignee: str) -> dict[str, Any] | None:
    key = str(assignee or "").strip()
    with SessionLocal.begin() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        study = db.execute(text("""
            SELECT study_id, assigned_user_id, clinical_data
            FROM study WHERE study_id = :study_id FOR UPDATE
        """), {"study_id": study_uuid}).first() if study_uuid else None
        if not study:
            return None

        if db.execute(text("""
            SELECT EXISTS (SELECT 1 FROM report WHERE study_id = :id AND status = 'SIGNED')
        """), {"id": study.study_id}).scalar_one():
            raise ValueError("Signed studies cannot be reassigned")

        serialize(db)
        assignee_id = None
        assignee_name = "Unassigned"
        if key and key.lower() != "unassigned":
            reader = db.execute(
                text("""
                    SELECT u.user_id, u.full_name
                    FROM app_user u
                    JOIN user_role ur ON ur.user_id = u.user_id
                    JOIN role r ON r.role_id = ur.role_id
                    WHERE u.is_active = true
                      AND NOT EXISTS (SELECT FROM hod_leave l WHERE l.staff_id=u.user_id
                        AND l.status='Approved' AND (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN l.starts AND l.ends)
                      AND lower(COALESCE(NULLIF(r.role_name, ''), r.role_code)) LIKE '%radiolog%'
                      AND (
                        lower(u.user_id::text) = lower(:key)
                        OR lower(u.username) = lower(:key)
                        OR lower(u.full_name) = lower(:key)
                        OR u.employee_id = :key
                      )
                    LIMIT 1
                """),
                {"key": key},
            ).first()
            if not reader:
                raise ValueError("Active radiologist not found")
            assignee_id = reader.user_id
            assignee_name = reader.full_name or key

        clinical = dict(study.clinical_data or {})
        clinical.update({"assignee": assignee_name, "progress": "waiting"})
        db.execute(
            text("""
                UPDATE study
                SET assigned_user_id = :assignee_id,
                    clinical_data = CAST(:clinical AS jsonb),
                    updated_at = now()
                WHERE study_id = :study_id
            """),
            {
                "assignee_id": assignee_id,
                "clinical": json.dumps(clinical),
                "study_id": study.study_id,
            },
        )
        if study.assigned_user_id != assignee_id:
            recipients = db.scalars(text("""
                SELECT username FROM app_user WHERE user_id IN (:previous, :current)
            """), {"previous": study.assigned_user_id, "current": assignee_id})
            notices = [
                {"id": str(uuid4()), "recipient": username, "title": "Case reassigned",
                 "body": f"{study_id} · {assignee_name}", "read": False, "study_id": study_id}
                for username in recipients if username
            ]
            if notices:
                db.execute(text("""
                    INSERT INTO app_state (state_key, state)
                    VALUES ('workspace', jsonb_build_object('notifications', CAST(:items AS jsonb)))
                    ON CONFLICT (state_key) DO UPDATE SET
                        state = jsonb_set(app_state.state, '{notifications}',
                            CAST(:items AS jsonb) || COALESCE(app_state.state->'notifications', '[]'::jsonb)),
                        updated_at = now()
                """), {"items": json.dumps(notices)})
    return get_study(study_id)


def create_study(accession: str, series: list[str], actor: str, priority: str | None = None,
                 *, ordering_physician_id=None, scanner_id=None, acquired_at=None) -> bool:
    """Return whether the atomic intake upsert inserted a new study."""
    candidate_id = uuid4()
    with SessionLocal.begin() as db:
        patient_ref = f"PATIENT:{accession}"
        if scanner_id is not None and not db.scalar(
            text("SELECT 1 FROM scanner WHERE scanner_id=:id"), {"id": scanner_id}
        ):
            raise HTTPException(422, "Unknown scanner")
        patient = db.execute(
            text("""
                INSERT INTO patient(external_patient_ref)
                VALUES (:ref)
                ON CONFLICT (external_patient_ref) DO UPDATE
                    SET external_patient_ref = EXCLUDED.external_patient_ref
                RETURNING patient_id
            """),
            {"ref": patient_ref},
        ).scalar_one()

        creator_id = db.execute(
            text("SELECT user_id FROM app_user WHERE username = :username"),
            {"username": actor},
        ).scalar_one_or_none()

        clinical_payload = {
            "patient": patient_ref,
            "series": series,
            "received": "now",
            "case_state": "InProgress",
            "mask_version": "System draft 01",
            "volume": 0,
            "created_by": actor,
        }

        study_id = db.execute(
            text("""
                INSERT INTO study(
                    study_id, external_id, patient_id, accession_number, accession_no,
                    status, assigned_user_id, clinical_data, scanner_id, acquired_at, qc_status
                )
                VALUES (
                    :candidate_id, :external_id, :patient_id, :accession, :accession,
                    'Validated', :assigned_user_id, CAST(:clinical AS jsonb), :scanner, :acquired, 'VALIDATED'
                )
                ON CONFLICT (external_id) DO UPDATE SET
                    status = study.status,
                    scanner_id = coalesce(study.scanner_id, excluded.scanner_id),
                    acquired_at = coalesce(study.acquired_at, excluded.acquired_at),
                    qc_status = coalesce(study.qc_status, excluded.qc_status),
                    accession_no = COALESCE(study.accession_no, EXCLUDED.accession_no),
                    clinical_data = EXCLUDED.clinical_data || study.clinical_data,
                    updated_at = now()
                RETURNING study_id
            """),
            {
                "candidate_id": candidate_id,
                "scanner": scanner_id,
                "acquired": acquired_at,
                "external_id": accession,
                "patient_id": patient,
                "accession": accession,
                "assigned_user_id": creator_id,
                "clinical": json.dumps(clinical_payload),
            },
        ).scalar_one()

        if ordering_physician_id is not None:
            # The upsert holds the study row lock. A retry must never transfer access.
            params = {"study": study_id, "actor": ordering_physician_id}
            if study_id != candidate_id:
                if not db.execute(text("""
                    SELECT 1 FROM study_responsibility WHERE study_id=:study
                    AND user_id=:actor AND responsibility='ORDERING_PHYSICIAN'
                """), params).scalar():
                    raise HTTPException(409, "Intake cannot change the ordering physician")
            elif not db.execute(text("""
                INSERT INTO study_responsibility (study_id, user_id, responsibility)
                SELECT :study, u.user_id, 'ORDERING_PHYSICIAN' FROM app_user u
                JOIN user_role ur ON ur.user_id=u.user_id JOIN role r ON r.role_id=ur.role_id
                WHERE u.user_id=:actor AND u.is_active AND r.role_name='physician'
                RETURNING user_id
            """), params).scalar():
                raise HTTPException(422, "An active ordering physician is required")

        if study_id == candidate_id:
            if priority:
                db.execute(text("UPDATE study SET status=:priority WHERE study_id=:id"),
                           {"priority": priority, "id": study_id})
            assign_intake(db, study_id)

        for idx, modality in enumerate(series, start=1):
            seq = modality.strip().upper()
            db.execute(
                text("""
                    INSERT INTO series(study_id, modality, sequence_type, series_number)
                    SELECT :study_id, 'MR', CAST(:sequence_type AS text), :series_number
                    WHERE NOT EXISTS (SELECT FROM series WHERE study_id=:study_id AND sequence_type=:sequence_type)
                    ON CONFLICT DO NOTHING
                """),
                {"study_id": study_id, "sequence_type": seq, "series_number": idx},
            )

    return study_id == candidate_id


def update_study(
    study_id: str,
    *,
    status: str | None = None,
    clinical: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    with SessionLocal.begin() as db:
        study_uuid = resolve_study_uuid(db, study_id)
        row = db.execute(text("""
            SELECT study_id, clinical_data
            FROM study WHERE study_id = :study_id FOR UPDATE
        """), {"study_id": study_uuid}).first() if study_uuid else None
        if not row:
            return None

        updates = dict(clinical or {})
        current = dict(row.clinical_data or {})
        current.update(updates)

        # Đồng bộ assigned_user_id nếu payload có đổi assignee / assignee_id
        assigned_user_id = None
        if "assignee_id" in updates or "assignee" in updates:
            lookup_key = str(updates.get("assignee_id") or updates.get("assignee") or "").strip()
            if lookup_key:
                assigned_user_id = db.execute(
                    text("""
                        SELECT user_id FROM app_user
                        WHERE lower(user_id::text) = lower(:key)
                           OR lower(username) = lower(:key)
                           OR lower(full_name) = lower(:key)
                           OR employee_id = :key
                        LIMIT 1
                    """),
                    {"key": lookup_key},
                ).scalar_one_or_none()

        nihss_val = updates.get("nihss") if isinstance(updates.get("nihss"), int) else None
        qc_val = updates.get("qc_status") if isinstance(updates.get("qc_status"), str) else None

        db.execute(
            text("""
                UPDATE study
                SET status = COALESCE(:status, status),
                    assigned_user_id = COALESCE(:assigned_user_id, assigned_user_id),
                    baseline_nihss = COALESCE(:nihss, baseline_nihss),
                    qc_status = COALESCE(:qc_status, qc_status),
                    clinical_data = CAST(:clinical AS jsonb),
                    updated_at = now()
                WHERE study_id = :study_uuid
            """),
            {
                "status": status,
                "assigned_user_id": assigned_user_id,
                "nihss": nihss_val,
                "qc_status": qc_val,
                "clinical": json.dumps(current),
                "study_uuid": row.study_id,
            },
        )

        # Nếu bác sĩ lưu số đo tổn thương mới (volume/clusters/side/territory), ghi vào lesion_measurement
        if any(k in updates for k in ("volume", "clusters", "side", "territory")):
            mask_id = db.execute(
                text("""
                    SELECT mask_id FROM segmentation_mask
                    WHERE study_id = :study_uuid
                    ORDER BY version_no DESC
                    LIMIT 1
                """),
                {"study_uuid": row.study_id},
            ).scalar_one_or_none()

            if mask_id:
                db.execute(
                    text("""
                        INSERT INTO lesion_measurement(
                            mask_id, lesion_volume, cluster_count, laterality, vascular_territory, measured_at
                        )
                        VALUES (:mask_id, :volume, :clusters, :laterality, :territory, now())
                    """),
                    {
                        "mask_id": mask_id,
                        "volume": float(current.get("volume", 0.0)),
                        "clusters": int(current.get("clusters", 0)),
                        "laterality": str(current.get("side") or "Undetermined"),
                        "territory": str(current.get("territory") or "-"),
                    },
                )

    return get_study(study_id)
def load_consultations(db: Any) -> list[dict[str, Any]]:
    sessions = db.execute(text("""
        SELECT c.*, COALESCE(c.external_id, c.consultation_id::text) AS public_id,
            s.external_id AS study_code, s.status AS study_priority, chair.username AS chair_username
        FROM consultation_session c
        JOIN study s ON s.study_id = c.study_id
        LEFT JOIN app_user chair ON chair.user_id = c.lead_chair_id
        ORDER BY c.created_at DESC, c.consultation_id
    """)).mappings().all()
    members = db.execute(text("""
        SELECT cm.*, u.username, u.full_name, u.employee_id
        FROM consultation_member cm
        LEFT JOIN app_user u ON u.user_id = cm.user_id
        ORDER BY cm.consultation_id, cm.external_user_id
    """)).mappings().all()
    return _assemble_rooms(sessions, members)


def consultation_summaries(db, state_key):
    # A saved room wins over its normalized row. Drop large viewer-only data
    # inside PostgreSQL, and hydrate members only for rooms without a snapshot.
    sessions = db.execute(text("""
        WITH saved AS (
            SELECT DISTINCT ON (room->>'id') room->>'id' AS id,
                   room - 'mask_overrides' - '_mask_ref' - 'discussion' AS summary
            FROM app_state a CROSS JOIN LATERAL jsonb_array_elements(a.state->'Consultation')
                WITH ORDINALITY AS rooms(room, pos)
            WHERE a.state_key = :key
            ORDER BY room->>'id', pos DESC
        )
        SELECT saved.summary, c.consultation_id,
               COALESCE(c.external_id, c.consultation_id::text) AS public_id,
               s.external_id AS study_code, s.status AS study_priority, chair.username AS chair_username,
               c.trigger_reason, c.requested_by, c.lead_chair_id, c.status, c.consensus_notes,
               c.digital_signature, c.created_at, c.started_at, c.ended_at,
               CASE WHEN saved.id IS NULL THEN c.provider_metadata - 'discussion' - 'mask_overrides' - '_mask_ref' END
                   AS provider_metadata,
               CASE WHEN saved.id IS NULL THEN (
                   SELECT jsonb_agg(jsonb_build_object(
                       'user_id', cm.user_id, 'external_user_id', cm.external_user_id,
                       'member_metadata', cm.member_metadata, 'role_in_session', cm.role_in_session,
                       'username', u.username, 'full_name', u.full_name, 'employee_id', u.employee_id
                   ) ORDER BY cm.external_user_id)
                   FROM consultation_member cm LEFT JOIN app_user u ON u.user_id = cm.user_id
                   WHERE cm.consultation_id = c.consultation_id
               ) END AS roster
        FROM consultation_session c
        JOIN study s ON s.study_id = c.study_id
        LEFT JOIN app_user chair ON chair.user_id = c.lead_chair_id
        LEFT JOIN saved ON saved.id = COALESCE(c.external_id, c.consultation_id::text)
        ORDER BY c.created_at DESC, c.consultation_id
    """), {"key": state_key}).mappings().all()
    members = [
        {**member, "consultation_id": row["consultation_id"]}
        for row in sessions for member in row["roster"] or []
    ]
    rooms = _assemble_rooms(sessions, members)
    # empty_session also initializes viewer-only keys on normalized rooms.
    for room in rooms:
        for field in ("_mask_ref", "mask_overrides", "discussion"):
            room.pop(field, None)
    return rooms


def _assemble_rooms(sessions, members):
    from app.models.consultation import empty_member, empty_session

    members_by_session: dict[Any, list[dict[str, Any]]] = {}
    for row in members:
        metadata = row["member_metadata"]
        member = empty_member(
            user_id=str(row["user_id"] or row["external_user_id"]),
            username=row["username"] or metadata.get("username", ""),
            display_name=row["full_name"] or metadata.get("display_name", ""),
            role_in_session=metadata.get("role_in_session") or row["role_in_session"].title(),
            employee_id=row["employee_id"] or metadata.get("employee_id", ""),
        )
        members_by_session.setdefault(row["consultation_id"], []).append({
            **metadata, **member, **{key: metadata[key] for key in (
                "presence", "joined_at", "agreement_with_ai", "agreement_note", "comments", "individual_mask_id",
            ) if key in metadata},
        })
    result = []
    for row in sessions:
        if row.get("summary") is not None:
            result.append(row["summary"])
            continue
        session = empty_session(
            consultation_id=row["public_id"], study_id=row["study_code"],
            trigger_reason=row["trigger_reason"] or "", requested_by_id=str(row["requested_by"] or ""),
            lead_chair_id=str(row["lead_chair_id"] or ""), members=members_by_session.get(row["consultation_id"], []),
        )
        session.update({key: value for key, value in row["provider_metadata"].items() if value is not None})
        status = row["status"]
        phase = "assignment"
        if status in {"DRAFT", "PENDING_ASSIGNMENT"}:
            phase = "initialization"
        elif status == "LIVE":
            phase = "active"
        elif status in {"AWAITING_CONCLUSION", "COMPLETED", "FINALIZED", "CANCELLED", "ENDED_WITHOUT_CONSENSUS"}:
            phase = "closure"
        session.update(
            status=status, lifecycle_phase=phase, conclusion=row["consensus_notes"] or "",
            study_priority=row["study_priority"],
            consensus_notes=row["consensus_notes"] or "", digital_signature=row["digital_signature"],
            signed_by=row["chair_username"] if row["digital_signature"] else None,
        )
        for field in ("created_at", "started_at", "ended_at"):
            session[field] = row[field].isoformat() if row[field] else None
        result.append(session)
    return result


def sync_consultations(db: Any, sessions: list[dict[str, Any]]) -> None:
    """Persist the current consultation aggregate into normalized tables."""
    for session in sessions:
        study = db.execute(text("SELECT study_id FROM study WHERE external_id = :id"), {"id": session.get("study_id")}).scalar_one_or_none()
        if not study:
            continue
        metadata = {key: session[key] for key in (
            "assigned_by", "assigned_at", "attendance", "discussion", "invitations",
            "viewport", "viewport_revision", "scheduled_at", "scheduled_end_at", "signed_at",
            "issues", "consultation_form", "meeting_method", "venue", "case_summary",
            "secretary_id", "external", "opinions",
        ) if key in session}
        session_row = db.execute(text("""
            INSERT INTO consultation_session (
                external_id, study_id, status, requested_by, lead_chair_id, trigger_reason,
                provider_meeting_id, provider_metadata, consensus_notes, digital_signature, started_at, ended_at
            ) VALUES (
                :external_id, :study_id, :status,
                (SELECT user_id FROM app_user WHERE user_id::text = :requester),
                (SELECT user_id FROM app_user WHERE user_id::text = :chair),
                :reason, :meeting_id, CAST(:metadata AS jsonb), :notes, :signature, :started_at, :ended_at
            )
            ON CONFLICT (external_id) DO UPDATE SET
                status = EXCLUDED.status,
                requested_by = COALESCE(EXCLUDED.requested_by, consultation_session.requested_by),
                lead_chair_id = COALESCE(EXCLUDED.lead_chair_id, consultation_session.lead_chair_id),
                trigger_reason = EXCLUDED.trigger_reason,
                provider_meeting_id = EXCLUDED.provider_meeting_id,
                provider_metadata = consultation_session.provider_metadata || EXCLUDED.provider_metadata,
                consensus_notes = EXCLUDED.consensus_notes, digital_signature = EXCLUDED.digital_signature,
                started_at = EXCLUDED.started_at, ended_at = EXCLUDED.ended_at
            RETURNING consultation_id
        """), {
            "external_id": session["id"], "study_id": study, "status": session["status"],
            "requester": session.get("requested_by_id"), "chair": session.get("lead_chair_id"),
            "reason": session.get("trigger_reason"), "meeting_id": None,
            "metadata": json.dumps(metadata), "notes": session.get("consensus_notes"),
            "signature": session.get("digital_signature"), "started_at": session.get("started_at"),
            "ended_at": session.get("ended_at"),
        }).scalar_one()
        members = session.get("members", [])
        db.execute(text("""
            DELETE FROM consultation_member
            WHERE consultation_id = :id AND signed_at IS NULL
              AND NOT (external_user_id = ANY(CAST(:members AS text[])))
        """), {"id": session_row, "members": [str(m["user_id"]) for m in members]})
        if members:
            db.execute(text("""
                INSERT INTO consultation_member (consultation_id, external_user_id, user_id, role_in_session, member_metadata)
                VALUES (:consultation_id, :external_user_id,
                    (SELECT user_id FROM app_user WHERE username = :username),
                    :role, CAST(:metadata AS jsonb))
                ON CONFLICT (consultation_id, external_user_id) DO UPDATE SET
                    user_id = excluded.user_id, role_in_session = excluded.role_in_session,
                    member_metadata = excluded.member_metadata
                WHERE consultation_member.signed_at IS NULL
            """), [{
                "consultation_id": session_row, "external_user_id": str(member["user_id"]),
                "username": member.get("username"), "role": member.get("role_in_session", "Member").upper(),
                "metadata": json.dumps(member),
            } for member in members])
        if session.get("consensus_mask_id") and session.get("signed_at"):
            selected = db.execute(text("""
                UPDATE consultation_session c
                SET consensus_mask_id = m.mask_id, finalized_at = :signed_at
                FROM segmentation_mask m
                WHERE c.consultation_id = :id AND c.study_id = m.study_id
                  AND m.mask_id = :mask AND c.finalized_at IS NULL
                RETURNING c.consultation_id
            """), {"id": session_row, "mask": session["consensus_mask_id"],
                   "signed_at": session["signed_at"]}).scalar_one_or_none()
            if selected is None:
                raise HTTPException(409, "Consensus requires a mask from this study and an open session")
            db.execute(text("""
                INSERT INTO consultation_minutes(consultation_id, mode, discussion_summary)
                VALUES (:id, 'Virtual', :notes)
            """), {"id": session_row, "notes": session["consensus_notes"]})
