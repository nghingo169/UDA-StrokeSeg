"""Operational projections only. No imaging, clinical notes or audit payload dumps."""
from sqlalchemy import text

from app.core.config import settings


def snapshot(db, user):
    # All sections use the same transaction snapshot. Only constant SQL
    # projections are composed here, and the actor stays a bound parameter.
    queries = {
        "stats": """
        SELECT count(*) FILTER (WHERE status IN ('FAILED','ERROR')) AS failed,
               count(*) FILTER (WHERE status IN ('QUEUED','PENDING')) AS queued,
               count(*) FILTER (WHERE status='RUNNING') AS running,
               percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM started_at-created_at))
                   FILTER (WHERE started_at>=created_at) AS wait,
               percentile_cont(0.5) WITHIN GROUP (ORDER BY extract(epoch FROM completed_at-started_at))
                   FILTER (WHERE status='COMPLETED' AND completed_at>=started_at) AS duration,
               (SELECT count(*) FROM study) AS studies,
               (SELECT coalesce(sum(file_size),0)::bigint FROM storage_object) AS bytes,
               (SELECT round(100.0*count(*) FILTER (WHERE implicit_text_classification <> 'ACCEPTED')
                    / nullif(count(implicit_text_classification),0))::int FROM report) AS edited,
               (SELECT jsonb_array_length(state->'nodes') FROM app_state WHERE state_key='pacs_directory') AS nodes
        FROM inference_task
    """,
        "heartbeat": """
        SELECT state FROM app_state WHERE state_key='inference_worker'
        AND updated_at > now()-interval '2 minutes'
        AND EXISTS(SELECT FROM model_version WHERE version_id::text=state->>'version'
                   AND deployment_status IN ('ACTIVE','DEPLOYED'))
        """,
        "hrm": "SELECT state FROM app_state WHERE state_key='hrm_sync'",
        "accounts": """
            WITH roles AS (
                SELECT DISTINCT ON (ur.user_id) ur.user_id, r.role_name
                FROM role r JOIN user_role ur USING(role_id)
                ORDER BY ur.user_id, r.access_level DESC
            )
            SELECT u.user_id AS id,u.username,u.full_name AS name,u.email,u.department,u.job_title AS title,
                   u.is_active AS active,u.password_hash IS NULL AS unprovisioned,u.user_id=:uid AS self,
                   roles.role_name AS role, login.created_at AS login, activity.entries AS activity
            FROM app_user u
            LEFT JOIN roles USING(user_id)
            LEFT JOIN LATERAL (
                SELECT a.created_at
                FROM audit_log a
                WHERE a.user_id = u.user_id AND a.action = 'LOGIN'
                ORDER BY a.created_at DESC, a.log_id DESC
                LIMIT 1
            ) login ON true
            LEFT JOIN LATERAL (
                SELECT jsonb_agg(
                    jsonb_build_object('action', recent.action, 'created_at', recent.created_at)
                    ORDER BY recent.created_at DESC, recent.log_id DESC
                ) AS entries
                FROM (
                    SELECT a.action, a.created_at, a.log_id
                    FROM audit_log a
                    WHERE a.user_id = u.user_id
                    ORDER BY a.created_at DESC, a.log_id DESC
                    LIMIT 5
                ) recent
            ) activity ON true
            ORDER BY u.full_name
        """,
        "versions": """
            SELECT v.version_id AS id,m.model_name||' · '||v.version_tag AS name,
                v.deployment_status AS status,v.architecture,v.input_modalities AS inputs,v.imported_at AS date,
                v.hyperparameters->>'dice' AS dice,v.hyperparameters->>'checkpoint_sha256' AS checksum,
                v.checked_sha256 IS NOT NULL AND v.checked_sha256=v.hyperparameters->>'checkpoint_sha256' AS ready,
                v.approved_sha256 IS NOT NULL AND v.approved_sha256=v.checked_sha256 AS approved,
                src.version_tag AS source,a.baseline_target_dice AS baseline,a.adapted_target_dice AS adapted,a.method
            FROM model_version v JOIN model m USING(model_id)
            LEFT JOIN LATERAL (SELECT * FROM domain_adaptation_run WHERE target_model_version_id=v.version_id
                               ORDER BY created_at DESC LIMIT 1) a ON true
            LEFT JOIN model_version src ON src.version_id=a.source_model_version_id
            ORDER BY v.imported_at DESC NULLS LAST,v.version_tag DESC
        """,
        "held": """
            SELECT q.quarantine_id AS key,coalesce(s.external_id,q.details->>'accession',q.quarantine_id::text) AS id,
                   coalesce(q.details->>'reason',q.reason_code) AS reason,q.created_at AS time,t.status
            FROM quarantine_log q LEFT JOIN study s USING(study_id)
            LEFT JOIN inference_task t ON t.task_id=q.retry_task_id
            WHERE q.resolved_at IS NULL ORDER BY q.created_at DESC
        """,
        "jobs": """
            SELECT t.task_id AS key,s.external_id AS id,coalesce(nullif(t.error_message,''),'No reason recorded') AS reason,
                   coalesce(t.completed_at,t.created_at) AS time, v.version_tag AS version
            FROM inference_task t JOIN study s USING(study_id) LEFT JOIN model_version v USING(version_id)
            WHERE t.status IN ('FAILED','ERROR') ORDER BY time DESC
        """,
        "tasks": """
            SELECT task_id AS id,title AS name,starts_at AS start,hours AS length,status
            FROM maintenance_task WHERE owner_id=:uid AND status<>'Cancelled' ORDER BY starts_at
        """,
        "backups": """
            SELECT backup_id AS id,created_at AS time,bytes,verified_at AS verified,
                   EXISTS(SELECT FROM audit_log a WHERE a.entity_id=b.backup_id
                          AND a.payload_snapshot->>'simulated'='true') AS simulated
            FROM database_backup b ORDER BY created_at DESC
        """,
    }
    columns = []
    for name, query in queries.items():
        if name in ("heartbeat", "hrm"):
            columns.append(f"({query}) AS {name}")
        elif name == "stats":
            columns.append(f"(SELECT to_jsonb(t) FROM ({query}) t) AS stats")
        else:
            columns.append(f"(SELECT COALESCE(jsonb_agg(t), '[]'::jsonb) FROM ({query}) t) AS {name}")
    data = dict(db.execute(text("SELECT " + ", ".join(columns)), {"uid": user["id"]}).mappings().one())
    heartbeat = data.pop("heartbeat") or {}
    stats = data["stats"]
    stats["gpu"] = heartbeat.get("gpu")
    stats["service"] = "Running" if heartbeat else "No recent heartbeat"
    stats["pacs"] = f"{stats['nodes']} nodes configured" if stats["nodes"] else "Not configured"
    data["hrm"] = data["hrm"] or {}
    data["configured"] = bool(settings.hrm_export)
    return data


def events(db, before, limit, target):
    query = """
        SELECT a.log_id AS id,a.created_at AS time,coalesce(u.username,'system') AS actor,
               a.action AS event,coalesce(s.external_id,a.entity_type,'—') AS target,
               s.external_id IS NOT NULL AS is_study,
               a.payload_snapshot->>'result' AS result,a.payload_snapshot->>'reason' AS reason,
               a.payload_snapshot->>'database' AS recovery, a.payload_snapshot->>'role' AS role
        FROM audit_log a LEFT JOIN app_user u USING(user_id) LEFT JOIN study s ON s.study_id=a.study_id
        WHERE (CAST(:before AS uuid) IS NULL OR (a.created_at,a.log_id) <
             (SELECT created_at,log_id FROM audit_log WHERE log_id=:before))
          AND (CAST(:target AS text) IS NULL OR coalesce(s.external_id,a.entity_type)=:target)
        ORDER BY a.created_at DESC,a.log_id DESC LIMIT :limit
    """
    return [dict(r) for r in db.execute(text(query), dict(before=before, limit=limit, target=target)).mappings()]
