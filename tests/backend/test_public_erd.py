from datetime import datetime, timezone

import pytest
from fastapi import HTTPException
from sqlalchemy import text

from app.db import domain
from app.db.session import SessionLocal


def test_completed_intake_and_consensus(seeded_db):
    with SessionLocal.begin() as db:
        scanner = db.scalar(text("SELECT scanner_id FROM scanner LIMIT 1"))
        canonical = db.scalar(text("SELECT (current_schemas(false))[2]"))
        assert canonical.startswith("test_workspace_")
    assert domain.create_study("ERD-INTAKE", ["DWI", "ADC", "FLAIR"], "lena.morgan")
    assert not domain.create_study(
        "ERD-INTAKE", ["DWI", "ADC", "FLAIR"], "lena.morgan",
        scanner_id=scanner, acquired_at=datetime.now(timezone.utc),
    )
    with SessionLocal.begin() as db:
        assert db.scalar(text(f"SELECT count(*) FROM {canonical}.study WHERE accession_no='ERD-INTAKE'")) == 1
        assert db.scalar(text("""
            SELECT count(*) FROM series JOIN study USING(study_id) WHERE external_id='ERD-INTAKE'
        """)) == 3
        session = next(item for item in domain.load_consultations(db) if item["id"] == "CON-0913-012")
        masks = dict(db.execute(text("""
            SELECT external_id, mask_id FROM study JOIN segmentation_mask USING(study_id)
        """)).all())
        session.update(status="COMPLETED", consensus_notes="Reviewed", signed_at=datetime.now(timezone.utc).isoformat())
        session["consensus_mask_id"] = str(masks["AIS-240913-084"])
        with pytest.raises(HTTPException), db.begin_nested():
            domain.sync_consultations(db, [session])
        session["consensus_mask_id"] = str(masks[session["study_id"]])
        domain.sync_consultations(db, [session])
        assert db.scalar(text(f"""
            SELECT count(*) FROM {canonical}.consultation_member
            JOIN {canonical}.consultation_minutes USING(consultation_id)
            WHERE discussion_summary='Reviewed'
        """)) == len(session["members"]) > 0


def test_erd_release_and_correction(registered_grid):
    from fastapi.testclient import TestClient
    from app.main import app
    from test_signed_report_release import STUDY, SIGN_URL, login, mask_payload

    with TestClient(app) as client:
        headers = login(client, "lena.morgan")
        payload = mask_payload(registered_grid(STUDY))
        assert client.post(SIGN_URL, headers=headers, json=payload).status_code == 200
        corrected = {**payload, "expected_report_version": 1, "correction_reason": "Correct wording",
                     "final_clinical_note": "Updated conclusion."}
        assert client.post(SIGN_URL + "/corrections", headers=headers, json=corrected).status_code == 200
        physician = login(client, "maya.harris")
        response = client.post(f"/api/v1/feedback/{STUDY}/treatment", headers=physician,
                               json={"treatment": "Follow-up", "note": "Review"})
        assert response.status_code == 200, response.text
    with SessionLocal.begin() as db:
        canonical = db.scalar(text("SELECT (current_schemas(false))[2]"))
        assert canonical.startswith("test_workspace_")
        assert db.scalar(text(f"""
            SELECT count(DISTINCT approved_mask_id) FROM {canonical}.report r
            JOIN {canonical}.segmentation_mask m ON m.mask_id=r.approved_mask_id
            JOIN {canonical}.lesion_measurement lm ON lm.mask_id=m.mask_id
            WHERE m.approval_status='APPROVED'
        """)) == 2
        assert db.scalar(text(f"""
            SELECT r.report_version FROM {canonical}.clinical_feedback f
            JOIN {canonical}.report r ON r.approved_mask_id=f.mask_id
        """)) == 2
