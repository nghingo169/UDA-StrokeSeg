import pytest
from fastapi.testclient import TestClient
from sqlalchemy import text
from sqlalchemy.exc import DBAPIError

from app.db.session import SessionLocal
from app.main import app
from test_signed_report_release import login


def test_consensus(demo36):
    with SessionLocal.begin() as db:
        assert db.execute(text("""
            SELECT count(distinct c.consultation_id), count(*), count(distinct minutes_id)
            FROM consultation_session c JOIN study s USING(study_id)
            JOIN consultation_member USING(consultation_id)
            LEFT JOIN consultation_minutes USING(consultation_id)
            WHERE s.external_id LIKE 'SYN36-%'
        """)).one() == (6, 18, 4)
        with pytest.raises(DBAPIError, match="(?i)consensus"), db.begin_nested():
            db.execute(text("""
                UPDATE consultation_session SET consensus_mask_id=(
                    SELECT approved_mask_id FROM report JOIN study USING(study_id)
                    WHERE external_id='SYN36-021'
                ) WHERE study_id=(SELECT study_id FROM study WHERE external_id='SYN36-017')
            """))


def test_release(demo36):
    with SessionLocal.begin() as db:
        reports = db.execute(text("""
            SELECT report_id, approved_mask_id, suggestion_id, feedback_id FROM report r
            JOIN study s USING(study_id)
            LEFT JOIN clinical_feedback f ON f.mask_id=r.approved_mask_id
            WHERE s.external_id='SYN36-025' ORDER BY report_version
        """)).all()
        first, latest = reports
        assert first.approved_mask_id != latest.approved_mask_id
        assert first.feedback_id is None and latest.feedback_id
        canonical = db.scalar(text("SELECT (current_schemas(false))[2]"))
        assert canonical.startswith("test_workspace_")
        with pytest.raises(DBAPIError) as exc, db.begin_nested():
            db.execute(text(f"UPDATE {canonical}.report SET final_text='changed' WHERE report_id=:id"),
                       {"id": first.report_id})
        assert exc.value.orig.sqlstate == "55000"
        with pytest.raises(DBAPIError, match="Suggestion must use"), db.begin_nested():
            db.execute(text(f"""
                INSERT INTO {canonical}.report(study_id, approved_mask_id, suggestion_id, report_version,
                                              signed_by, signed_at, generated_at, final_text)
                SELECT study_id, approved_mask_id, :old, 3, signed_by, signed_at, generated_at, final_text
                FROM {canonical}.report WHERE report_id=:id
            """), {"old": first.suggestion_id, "id": latest.report_id})


def test_trace(demo36):
    with SessionLocal() as db:
        assert db.scalar(text("""
            SELECT count(distinct study_id) FROM audit_log JOIN study USING(study_id)
            WHERE external_id LIKE 'SYN36-%' AND action='study.received'
        """)) == 36
    with TestClient(app) as client:
        physician = login(client, "maya.harris")
        url = "/api/v1/reports/SYN36-025"
        versions = []
        for number in (1, 2):
            report = client.get(f"{url}?report_version={number}", headers=physician).json()
            assert report["report_version_no"] == number
            pdf = client.get(report["download_url"], headers=physician)
            assert pdf.headers["content-type"] == "application/pdf" and pdf.content.startswith(b"%PDF")
            versions.append(pdf.content)
        assert versions[0] != versions[1]
        thread = "/api/v1/reports/SYN36-021/versions/1/messages"
        for reader in (physician, login(client, "lena.morgan")):
            assert [m["kind"] for m in client.get(thread, headers=reader).json()] == ["feedback", "reply"]
