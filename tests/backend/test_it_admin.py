import hashlib
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.config import settings
from app.main import app


def session(username="alex.nguyen"):
    client = TestClient(app, base_url="http://testserver/api/v1/")
    response = client.post("auth/login", json={"username": username, "password": "Pass@123"})
    client.headers["Authorization"] = "Bearer " + response.json()["access_token"]
    return client


def test_access_schedule_and_audit(seeded_db):
    c = session()
    assert session("lena.morgan").get("admin/overview").status_code == 403
    assert session("lena.morgan").post("auth/hrm/sync").status_code == 403
    assert c.get("admin/overview").status_code == 200
    employee = dict(employee_id="A-900", username="a.test", full_name="A Test", email="a@example.test",
                    department="Quality", job_title="Reviewer")
    for _ in range(2):
        assert c.post("auth/hrm/sync", json={"employees": [employee]}).status_code == 200
    assert c.get("auth/hrm/status").json()["created"] == 0
    accounts = c.get("admin/overview").json()["accounts"]
    account, = [a for a in accounts if a["username"] == "a.test"]
    assert account["role"] is None
    change = dict(role="physician", active=False)
    assert c.post("admin/accounts/"+account["id"], json=change).status_code == 200
    own = next(a for a in accounts if a["self"])
    assert c.post("admin/accounts/"+own["id"], json=change).status_code == 409
    setup = dict(role="physician",active=True,initial_password="only-in-test-db")
    assert c.post("admin/accounts/"+account["id"],json=setup).status_code == 200
    assert c.post("admin/accounts/"+account["id"],json=setup).status_code == 409
    assert c.post("auth/login",json={"username":"a.test","password":setup["initial_password"]}).status_code == 200
    task = dict(name="Check connection", start="2030-02-01T10:00:00Z", length=2)
    assert c.post("admin/schedule", json=task).status_code == 200
    assert c.post("admin/schedule", json=task).status_code == 409
    task_id = c.get("admin/overview").json()["tasks"][0]["id"]
    assert c.post(f"admin/schedule/{task_id}/Completed").status_code == 200
    events = c.get("admin/events?limit=1").json()
    assert events[0]["event"] == "TASK_COMPLETED"
    assert c.get("admin/events?before="+events[0]["id"]).json()[0]["event"] == "TASK_PLANNED"


def test_overview_reads_recent_activity_and_latest_login(seeded_db):
    c = session()
    now = datetime.now(timezone.utc)
    with seeded_db.begin() as db:
        login_at = db.scalar(text("""
            SELECT max(a.created_at) FROM audit_log a
            JOIN app_user u ON u.user_id = a.user_id
            WHERE u.username = 'alex.nguyen' AND a.action = 'LOGIN'
        """))
        events = [
            {"action": f"PERF_EVENT_{i}", "created_at": now - timedelta(minutes=i)}
            for i in range(6)
        ]
        db.execute(text("""
            INSERT INTO audit_log(user_id, action, created_at)
            SELECT user_id, :action, :created_at
            FROM app_user WHERE username = 'alex.nguyen'
        """), events)

    response = c.get("admin/overview")
    assert response.status_code == 200, response.text
    account = next(item for item in response.json()["accounts"] if item["username"] == "alex.nguyen")
    assert login_at is not None
    assert datetime.fromisoformat(account["login"]) == login_at
    expected = [("LOGIN", login_at)] + [
        (event["action"], event["created_at"]) for event in events
    ]
    expected.sort(key=lambda item: item[1], reverse=True)
    assert [item["action"] for item in account["activity"]] == [
        action for action, _created_at in expected[:5]
    ]


def test_registry_and_quarantine(seeded_db, tmp_path, monkeypatch):
    c = session()
    monkeypatch.setattr(settings,"checkpoint_dir",tmp_path)
    file = tmp_path / "fixture.pt"
    file.write_bytes(b"test fixture only")
    body = dict(name="Test", version="1", architecture="fixture", filename=file.name,
                sha256=hashlib.sha256(file.read_bytes()).hexdigest())
    assert c.post("admin/models", json=body).status_code == 200
    uid = c.get("admin/overview").json()["versions"][0]["id"]
    path = "admin/models/"+uid
    assert c.post(path, json={"action":"enable"}).status_code == 409
    monkeypatch.setattr("app.services.admin.registry.validate_checkpoint", lambda *_: None)
    assert c.post("model-registry/technical-gate",json={"version":uid}).status_code == 200
    assert session("thomas.nguyen").post("model-registry/technical-gate",json={"version":uid}).status_code == 403
    with seeded_db.begin() as db:
        db.execute(text("UPDATE inference_task SET status='COMPLETED'"))
    file.write_bytes(b"changed")
    assert c.post(path,json={"action":"enable"}).status_code == 409
    file.write_bytes(b"test fixture only")
    assert c.post(path,json={"action":"enable"}).status_code == 200
    assert c.post(path,json={"action":"disable"}).status_code == 422
    reader = session("lena.morgan")
    reader.post("study-intake", json={"accession":"IT-TEST","series":["ADC"]})
    held = next(q for q in c.get("admin/overview").json()["held"] if q["id"]=="IT-TEST")
    retry = "admin/quarantine/"+held["key"]+"/reprocess"
    assert c.post(retry).status_code == 409
    reader.post("study-intake",json={"accession":"IT-TEST","series":["ADC","DWI","FLAIR"]})
    assert c.post(retry).status_code == 409  # intake metadata alone is insufficient
    with seeded_db.begin() as db:
        db.execute(text("""
            INSERT INTO storage_object(series_id,bucket,object_key)
            SELECT series_id,'test',series_id::text FROM series JOIN study USING(study_id)
            WHERE external_id='IT-TEST'
        """))
    assert c.post(retry).status_code == 200
    assert c.post(retry).status_code == 200
    assert c.post(path,json={"action":"disable","reason":"Test"}).status_code == 409
    with seeded_db.begin() as db:
        assert db.scalar(text("SELECT count(*) FROM inference_task WHERE status='QUEUED'")) == 1
        db.execute(text("UPDATE inference_task SET status='FAILED' WHERE status='QUEUED'"))
    assert c.post(path,json={"action":"disable","reason":"Test"}).status_code == 200


def test_reassignment_notifies_both_readers(seeded_db):
    from app.db import domain, state
    with seeded_db.begin() as db:
        study_id = db.scalar(text("""
            SELECT external_id FROM study s WHERE external_id IS NOT NULL
            AND NOT EXISTS (SELECT FROM report r WHERE r.study_id=s.study_id AND r.status='SIGNED')
            LIMIT 1
        """))
    domain.reassign_study(study_id, "lena.morgan")
    before = {n["id"] for n in state.snapshot()["notifications"]}
    domain.reassign_study(study_id, "priya.shah")
    notices = [n for n in state.snapshot()["notifications"]
               if n["id"] not in before and n.get("study_id") == study_id]
    assert {n["recipient"] for n in notices} == {"lena.morgan", "priya.shah"}
