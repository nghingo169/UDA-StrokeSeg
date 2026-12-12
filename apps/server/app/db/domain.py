"""SQL helpers for the PostgreSQL-backed domain services."""

from __future__ import annotations

import json
from typing import Any

from sqlalchemy import text

from app.db.session import SessionLocal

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


def list_users() -> list[dict[str, Any]]:
    with SessionLocal() as db:
        rows = db.execute(text(f"""
            SELECT {_USER_COLUMNS}
            FROM app_user u
            LEFT JOIN user_role ur ON ur.user_id = u.user_id
            LEFT JOIN role r ON r.role_id = ur.role_id
            WHERE u.is_active = true
            ORDER BY u.user_id, r.access_level DESC NULLS LAST
        """)).mappings().all()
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


def find_user(username: str, role: str | None = None) -> dict[str, Any] | None:
    role_filter = "AND COALESCE(NULLIF(r.role_name, ''), r.role_code) = :role" if role else ""
    params: dict[str, Any] = {"username": username}
    if role:
        params["role"] = role
    with SessionLocal() as db:
        row = db.execute(text(f"""
            SELECT {_USER_COLUMNS}
            FROM app_user u
            JOIN user_role ur ON ur.user_id = u.user_id
            JOIN role r ON r.role_id = ur.role_id
            WHERE u.username = :username AND u.is_active = true
              {role_filter}
            ORDER BY r.access_level DESC LIMIT 1
        """), params).mappings().first()
    return _directory_user(row) if row else None


def get_directory_user(user_id: str) -> dict[str, Any] | None:
    """Resolve a production HRM user by UUID, username, or employee id."""
    key = str(user_id or "").strip()
    if not key:
        return None
    with SessionLocal() as db:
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


def write_audit(action: str, actor: str, resource: str, result: str = "OK") -> None:
    with SessionLocal.begin() as db:
        user_id = db.execute(text("SELECT user_id FROM app_user WHERE username = :username"), {"username": actor}).scalar_one_or_none()
        db.execute(text("""
            INSERT INTO audit_log(user_id, action, entity_type, payload_snapshot)
            VALUES (:user_id, :action, :entity_type, CAST(:payload AS jsonb))
        """), {"user_id": user_id, "action": action, "entity_type": resource,
               "payload": json.dumps({"result": result})})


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
        p.external_patient_ref AS patient_ref,
        u.full_name AS assignee_name,
        NULLIF(concat_ws(' ', scanner.vendor, scanner.model_name), '') AS scanner_name,
        sm.mask_id,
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
        latest_report.content AS report_content,
        latest_report.signed_at AS report_signed_at,
        latest_report.report_version AS report_version,
        COALESCE(latest_report.has_signed_mask, false) AS has_signed_mask,
        COALESCE(sr.series_urls, '{}'::jsonb) AS series_urls,
        sr.series_depth AS series_depth
    FROM study s
    JOIN patient p ON p.patient_id = s.patient_id
    LEFT JOIN app_user u ON u.user_id = s.assigned_user_id
    LEFT JOIN scanner ON scanner.scanner_id = s.scanner_id
    LEFT JOIN LATERAL (
        SELECT content, signed_at, report_version, final_mask_data IS NOT NULL AS has_signed_mask
        FROM report
        WHERE study_id = s.study_id AND status = 'SIGNED'
        ORDER BY signed_at DESC NULLS LAST, report_version DESC
        LIMIT 1
    ) latest_report ON true
    LEFT JOIN LATERAL (
        SELECT mask_id, mask_type, approval_status, version_no, dice_score
        FROM segmentation_mask
        WHERE study_id = s.study_id AND object_key IS NOT NULL
          AND mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
        ORDER BY (mask_type = 'DATASET_REFERENCE'), version_no DESC, created_at DESC, mask_id
        LIMIT 1
    ) sm ON true
    LEFT JOIN LATERAL (
        SELECT lesion_volume, cluster_count, laterality, vascular_territory, diameter, surface_area
        FROM lesion_measurement
        WHERE mask_id = sm.mask_id
        ORDER BY measured_at DESC NULLS LAST
        LIMIT 1
    ) lm ON true
    LEFT JOIN LATERAL (
        SELECT
            jsonb_object_agg(LOWER(ser.sequence_type), so.file_url) AS series_urls,
            MAX(ser.file_count) FILTER (WHERE UPPER(ser.sequence_type) = 'DWI') AS series_depth
        FROM series ser
        JOIN storage_object so ON so.series_id = ser.series_id
        WHERE ser.study_id = s.study_id
          AND ser.sequence_type IS NOT NULL
    ) sr ON true
"""


def _study(row: Any) -> dict[str, Any]:
    data = dict(row._mapping)
    clinical = data.pop("clinical_data", {}) or {}
    series_urls = data.pop("series_urls", None) or {}
    series_depth_value = data.pop("series_depth", None)
    series_depth = int(series_depth_value) if series_depth_value is not None else None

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
    report_content = data.pop("report_content", None) or {}
    report_signed_at = data.pop("report_signed_at", None)
    report_version = data.pop("report_version", None)

    ordered_series = [seq for seq in ("DWI", "ADC", "FLAIR") if seq.lower() in series_urls]

    return {
        **clinical,
        "id": data.pop("external_id"),
        "accession_no": accession_no or clinical.get("accession_no"),
        "status": data.pop("status"),
        "patient": clinical.get("patient", data.pop("patient_ref", "")),
        "nihss": baseline_nihss if baseline_nihss is not None else clinical.get("nihss", 0),
        "qc_status": qc_status or clinical.get("qc_status"),
        "scanner": scanner_name or clinical.get("scanner"),
        "assignee": assignee_name or clinical.get("assignee", "Unassigned"),
        "volume": round(float(db_volume), 2) if db_volume is not None else clinical.get("volume", 0),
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
        "_db_id": str(data.pop("study_id")),
    }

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
    with SessionLocal() as db:
        rows = db.execute(text(sql), params).all()
    return [_study(row) for row in rows]


def get_study(study_id: str) -> dict[str, Any] | None:
    with SessionLocal() as db:
        row = db.execute(
            text(f"""
                {_STUDY_SELECT}
                WHERE s.external_id = :study_id
                   OR s.accession_no = :study_id
                   OR s.study_id::text = :study_id
                LIMIT 1
            """),
            {"study_id": study_id},
        ).first()
    return _study(row) if row else None


def reassign_study(study_id: str, assignee: str) -> dict[str, Any] | None:
    key = str(assignee or "").strip()
    with SessionLocal.begin() as db:
        study = db.execute(
            text("""
                SELECT study_id, clinical_data
                FROM study
                WHERE external_id = :study_id
                   OR accession_no = :study_id
                   OR study_id::text = :study_id
                FOR UPDATE
            """),
            {"study_id": study_id},
        ).first()
        if not study:
            return None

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
    return get_study(study_id)


def create_study(accession: str, series: list[str], actor: str) -> dict[str, Any]:
    """Create the minimum normalized Study aggregate produced by PACS intake."""
    with SessionLocal.begin() as db:
        patient_ref = f"PATIENT:{accession}"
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
                    external_id, patient_id, accession_number, accession_no,
                    status, assigned_user_id, clinical_data
                )
                VALUES (
                    :external_id, :patient_id, :accession, :accession,
                    'Validated', :assigned_user_id, CAST(:clinical AS jsonb)
                )
                ON CONFLICT (external_id) DO UPDATE SET
                    status = 'Validated',
                    accession_no = COALESCE(study.accession_no, EXCLUDED.accession_no),
                    clinical_data = EXCLUDED.clinical_data,
                    updated_at = now()
                RETURNING study_id
            """),
            {
                "external_id": accession,
                "patient_id": patient,
                "accession": accession,
                "assigned_user_id": creator_id,
                "clinical": json.dumps(clinical_payload),
            },
        ).scalar_one()

        for idx, modality in enumerate(series, start=1):
            seq = modality.strip().upper()
            db.execute(
                text("""
                    INSERT INTO series(study_id, modality, sequence_type, series_number)
                    VALUES (:study_id, 'MR', :sequence_type, :series_number)
                    ON CONFLICT DO NOTHING
                """),
                {"study_id": study_id, "sequence_type": seq, "series_number": idx},
            )

    return get_study(accession) or {"id": accession, "status": "Validated", "series": series}


def update_study(
    study_id: str,
    *,
    status: str | None = None,
    clinical: dict[str, Any] | None = None,
) -> dict[str, Any] | None:
    with SessionLocal.begin() as db:
        row = db.execute(
            text("""
                SELECT study_id, clinical_data
                FROM study
                WHERE external_id = :study_id
                   OR accession_no = :study_id
                   OR study_id::text = :study_id
                FOR UPDATE
            """),
            {"study_id": study_id},
        ).first()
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
def save_report(study_id: str, *, status: str, content: dict[str, Any], signer: str | None = None) -> None:
    with SessionLocal.begin() as db:
        row = db.execute(
            text("""
                SELECT study_id FROM study
                WHERE external_id = :study_id
                   OR accession_no = :study_id
                   OR study_id::text = :study_id
                LIMIT 1
            """),
            {"study_id": study_id},
        ).first()
        if not row:
            return
        db.execute(
            text("""
                INSERT INTO report(study_id, report_version, status, content, generated_at)
                VALUES (:study_id, 1, :status, CAST(:content AS jsonb), now())
                ON CONFLICT (study_id, report_version) DO UPDATE SET
                    status = EXCLUDED.status,
                    content = EXCLUDED.content,
                    generated_at = now(),
                    signed_at = CASE WHEN :status = 'SIGNED' THEN now() ELSE report.signed_at END
            """),
            {"study_id": row.study_id, "status": status, "content": json.dumps({**content, "signer": signer})},
        )


def save_signed_report(
    study_id: str,
    *,
    actor: str,
    content: dict[str, Any],
    evaluation: dict[str, Any],
    expected_mask_id: str | None = None,
) -> bool:
    """Persist the signed study and its implicit evaluation in one transaction."""
    with SessionLocal.begin() as db:
        row = db.execute(
            text("""
                SELECT study_id, clinical_data
                FROM study
                WHERE external_id = :study_id
                   OR accession_no = :study_id
                   OR study_id::text = :study_id
                FOR UPDATE
            """),
            {"study_id": study_id},
        ).first()
        if not row:
            return False
        if expected_mask_id is not None:
            current_mask_id = db.execute(text("""
                SELECT mask_id::text FROM segmentation_mask
                WHERE study_id = :study AND object_key IS NOT NULL
                    AND mask_type IN ('DATASET_REFERENCE', 'AI_DRAFT', 'HUMAN_REVISION')
                ORDER BY (mask_type = 'DATASET_REFERENCE'), version_no DESC, created_at DESC, mask_id
                LIMIT 1
            """), {"study": row.study_id}).scalar_one_or_none()
            if current_mask_id != expected_mask_id:
                raise MaskSourceChanged

        clinical = dict(row.clinical_data or {})
        clinical.update({
            key: content[key]
            for key in (
                "case_state",
                "signed",
                "signer",
                "treatment",
                "clinical_note",
                "initial_suggested_text",
                "final_clinical_note",
                "implicit_evaluation",
                "report_version",
            )
            if key in content
        })
        db.execute(
            text("""
                UPDATE study
                SET status = 'SignedOff',
                    clinical_data = CAST(:clinical AS jsonb),
                    updated_at = now()
                WHERE study_id = :study_uuid
            """),
            {"clinical": json.dumps(clinical), "study_uuid": row.study_id},
        )
        signer_id = db.execute(
            text("SELECT user_id FROM app_user WHERE username = :username"),
            {"username": actor},
        ).scalar_one_or_none()
        db.execute(
            text("""
                INSERT INTO report(
                    study_id, report_version, status, content, generated_at, signed_by, signed_at,
                    initial_suggested_text, final_clinical_note, implicit_text_classification,
                    initial_mask_data, final_mask_data, mask_dimensions, mask_voxel_spacing_mm,
                    mask_dice_score, mask_volume_delta_ml
                )
                VALUES (
                    :study_uuid, 1, 'SIGNED', CAST(:content AS jsonb), now(), :signer_id, now(),
                    :initial_text, :final_text, :text_classification,
                    :initial_mask, :final_mask, :dimensions, :spacing,
                    :dice_score, :volume_delta
                )
                ON CONFLICT (study_id, report_version) DO UPDATE SET
                    status = EXCLUDED.status,
                    content = EXCLUDED.content,
                    generated_at = now(),
                    signed_by = EXCLUDED.signed_by,
                    signed_at = now(),
                    initial_suggested_text = EXCLUDED.initial_suggested_text,
                    final_clinical_note = EXCLUDED.final_clinical_note,
                    implicit_text_classification = EXCLUDED.implicit_text_classification,
                    initial_mask_data = EXCLUDED.initial_mask_data,
                    final_mask_data = EXCLUDED.final_mask_data,
                    mask_dimensions = EXCLUDED.mask_dimensions,
                    mask_voxel_spacing_mm = EXCLUDED.mask_voxel_spacing_mm,
                    mask_dice_score = EXCLUDED.mask_dice_score,
                    mask_volume_delta_ml = EXCLUDED.mask_volume_delta_ml
            """),
            {
                "study_uuid": row.study_id,
                "content": json.dumps(content),
                "signer_id": signer_id,
                "initial_text": evaluation["initial_suggested_text"],
                "final_text": evaluation["final_clinical_note"],
                "text_classification": evaluation["implicit_text_classification"],
                "initial_mask": evaluation["initial_mask_data"],
                "final_mask": evaluation["final_mask_data"],
                "dimensions": list(evaluation["mask_dimensions"]) if evaluation["mask_dimensions"] else None,
                "spacing": list(evaluation["mask_voxel_spacing_mm"]) if evaluation["mask_voxel_spacing_mm"] else None,
                "dice_score": evaluation["mask_dice_score"],
                "volume_delta": evaluation["mask_volume_delta_ml"],
            },
        )
    return True


class MaskSourceChanged(Exception):
    pass


def get_signed_mask(study_id: str) -> dict[str, Any] | None:
    with SessionLocal() as db:
        snapshot = db.execute(
            text("""
                SELECT r.final_mask_data, r.mask_dimensions, r.mask_voxel_spacing_mm
                FROM report r
                JOIN study s ON s.study_id = r.study_id
                WHERE r.status = 'SIGNED'
                  AND (:study_id IN (s.external_id, s.accession_no, s.accession_number, s.study_id::text))
                ORDER BY r.signed_at DESC NULLS LAST, r.report_version DESC
                LIMIT 1
            """),
            {"study_id": study_id},
        ).mappings().first()
    return dict(snapshot) if snapshot else None


def get_mask_ancestor_type(study_uuid: str, current_mask_id: str, baseline_mask_id: str) -> str | None:
    with SessionLocal() as db:
        return db.execute(text("""
            WITH RECURSIVE lineage AS (
                SELECT mask_id, parent_mask_id, mask_type FROM segmentation_mask
                WHERE study_id = :study AND mask_id = :current
                UNION
                SELECT parent.mask_id, parent.parent_mask_id, parent.mask_type
                FROM segmentation_mask parent
                JOIN lineage child ON child.parent_mask_id = parent.mask_id
                WHERE parent.study_id = :study
            )
            SELECT mask_type FROM lineage WHERE mask_id = :baseline
        """), {"study": study_uuid, "current": current_mask_id, "baseline": baseline_mask_id}).scalar_one_or_none()


def get_report(study_id: str, status: str | None = None) -> dict[str, Any] | None:
    status_filter = "AND r.status = :status" if status else ""
    params: dict[str, Any] = {"study_id": study_id}
    if status:
        params["status"] = status
    with SessionLocal() as db:
        row = db.execute(
            text(f"""
                SELECT r.content, r.status, r.report_version
                FROM report r
                JOIN study s ON s.study_id = r.study_id
                WHERE (s.external_id = :study_id OR s.accession_no = :study_id OR s.study_id::text = :study_id)
                  {status_filter}
                ORDER BY r.report_version DESC
                LIMIT 1
            """),
            params,
        ).first()
    if not row:
        return None
    return {**(row.content or {}), "status": row.status, "report_version": row.report_version}

def load_consultations(db: Any) -> list[dict[str, Any]]:
    from app.models.consultation import empty_member, empty_session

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
            zoom_meeting_number=row["provider_meeting_id"],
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
            "zoom_join_url", "assigned_by", "assigned_at", "attendance", "discussion",
            "viewport", "scheduled_at", "scheduled_end_at",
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
            "reason": session.get("trigger_reason"), "meeting_id": session.get("zoom_meeting_number"),
            "metadata": json.dumps(metadata), "notes": session.get("consensus_notes"),
            "signature": session.get("digital_signature"), "started_at": session.get("started_at"),
            "ended_at": session.get("ended_at"),
        }).scalar_one()
        db.execute(text("DELETE FROM consultation_member WHERE consultation_id = :id"), {"id": session_row})
        for member in session.get("members", []):
            db.execute(text("""
                INSERT INTO consultation_member (consultation_id, external_user_id, user_id, role_in_session, member_metadata)
                VALUES (:consultation_id, :external_user_id,
                    (SELECT user_id FROM app_user WHERE username = :username),
                    :role, CAST(:metadata AS jsonb))
            """), {
                "consultation_id": session_row, "external_user_id": str(member["user_id"]),
                "username": member.get("username"), "role": member.get("role_in_session", "Member").upper(),
                "metadata": json.dumps(member),
            })
