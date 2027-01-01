from datetime import timedelta

import pytest
from sqlalchemy import text

from app.services.event_publisher import recent
from app.services.study_intake_service import intake_study
from apps.event_bus.workers.circuit_breaker_telemetry import expire_overdue


def test_sla_circuit_breaker(seeded_db):
    intake_study("QA-TIME", ["DWI", "ADC", "FLAIR"], "lena.morgan")
    with seeded_db.begin() as db:
        task, queued = db.execute(text("""
            INSERT INTO inference_task(study_id,status,execution_status)
            SELECT study_id,'RUNNING','RUNNING' FROM study WHERE external_id='QA-TIME'
            RETURNING task_id, created_at
        """)).one()
    for seconds in (179, 180):
        assert expire_overdue(queued + timedelta(seconds=seconds)) == []
    assert expire_overdue(queued + timedelta(seconds=181)) == [task]
    assert expire_overdue(queued + timedelta(seconds=182)) == []
    with seeded_db.connect() as db:
        assert db.execute(text("""
            SELECT s.status,t.execution_status,t.error_message
            FROM study s JOIN inference_task t USING(study_id) WHERE t.task_id=:id
        """), {"id": task}).one() == ("Failed", "FAILED", "SLATimeout")
    assert [e["payload"] for e in recent() if e["topic"] == "SLATimeout"] == [
        {"accession": "QA-TIME", "task_id": str(task)}
    ]


@pytest.mark.parametrize("mode", ["comparison", "revision"])
def test_timeout_keeps_clinical_state(seeded_db, mode):
    intake_study("QA-SAFE", ["DWI", "ADC", "FLAIR"], "lena.morgan")
    with seeded_db.begin() as db:
        uid, status, clinical = db.execute(text("""
            SELECT study_id,status,clinical_data FROM study WHERE external_id='QA-SAFE'
        """)).one()
        if mode == "revision":
            db.execute(text("""
                INSERT INTO segmentation_mask(study_id,mask_type) VALUES (:uid,'HUMAN_REVISION')
            """), {"uid": uid})
        task, queued = db.execute(text("""
            INSERT INTO inference_task(study_id,status,execution_status,output_metadata)
            VALUES (:uid,'QUEUED','QUEUED',jsonb_build_object('mode',CAST(:mode AS text)))
            RETURNING task_id, created_at
        """), {"uid": uid, "mode": mode}).one()
    assert expire_overdue(queued + timedelta(seconds=181)) == [task]
    with seeded_db.connect() as db:
        assert db.execute(text("""
            SELECT s.status,s.clinical_data,t.status,t.execution_status
            FROM study s JOIN inference_task t USING(study_id) WHERE t.task_id=:task
        """), {"task": task}).one() == (status, clinical, "FAILED", "FAILED")
