"""One transactional watchdog pass for active inference jobs."""
from sqlalchemy import text

from app.db.session import SessionLocal
from app.services.event_publisher import publish
from app.services.inference_queue import has_review


def expire_overdue(now):
    with SessionLocal.begin() as db:
        # Lock the study first, as in inference completion. A late completion
        # must still own a RUNNING task before publishing its artifacts.
        studies = db.execute(text("""
            SELECT s.study_id, s.external_id, s.status, s.clinical_data->>'case_state' FROM study s
            WHERE EXISTS (SELECT 1 FROM inference_task t WHERE t.study_id=s.study_id
                  AND t.status IN ('QUEUED','RUNNING') AND t.created_at < :now - interval '180 seconds')
            FOR UPDATE OF s SKIP LOCKED
        """), {"now": now}).all()
        expired = []
        for study, accession, status, case_state in studies:
            tasks = db.execute(text("""
                UPDATE inference_task SET status='FAILED', execution_status='FAILED',
                    error_message='SLATimeout', completed_at=:now
                WHERE study_id=:study AND status IN ('QUEUED','RUNNING')
                  AND created_at < :now - interval '180 seconds'
                RETURNING task_id, output_metadata->>'mode'
            """), {"study": study, "now": now}).all()
            if (any(mode != "comparison" for _, mode in tasks)
                    and status not in ("SignedOff", "Failed") and case_state != "SignedOff"
                    and not has_review(db, study)):
                db.execute(text("""
                    UPDATE study SET status='Failed', updated_at=:now,
                        clinical_data=clinical_data || '{"case_state":"Failed","reason":"SLATimeout"}'::jsonb
                    WHERE study_id=:study
                """), {"study": study, "now": now})
            for task, mode in tasks:
                payload = {"accession": accession, "task_id": str(task)}
                if mode == "comparison":
                    payload["mode"] = mode
                publish("SLATimeout", payload, session=db)
                expired.append(task)
        return expired
