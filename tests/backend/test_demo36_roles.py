"""Exercise real role checks and committed writes on the isolated test database."""

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db.session import SessionLocal
from app.main import app
from ops.scripts.demo36.manifest import uid


def login(client, username):
    result = client.post("auth/login", json={"username": username, "password": "Pass@123"})
    assert result.status_code == 200, result.text
    return {"Authorization": "Bearer " + result.json()["access_token"]}


def test_operations(demo36):
    ids = [case["study_id"] for case in demo36["cases"]]
    with SessionLocal() as db:
        def count(query):
            return db.scalar(text(query), {"ids": ids})

        assert count("""
            SELECT count(*) FROM study_responsibility JOIN app_user USING(user_id)
            WHERE study_id = ANY(:ids) AND username='maya.harris'
              AND responsibility='ORDERING_PHYSICIAN'
        """) == 36
        assert count("""
            SELECT count(*) FROM hod_assignment a JOIN study s USING(study_id)
            JOIN hod_policy p USING(revision)
            WHERE study_id = ANY(:ids) AND reader_id=assigned_user_id
              AND NOT EXISTS (SELECT FROM hod_leave WHERE staff_id=reader_id AND status='Approved'
                    AND (s.created_at AT TIME ZONE 'Asia/Ho_Chi_Minh')::date BETWEEN starts AND ends)
        """) == 6
        assert count("""
            SELECT count(*) FROM study_report_link JOIN report USING(study_id,report_id)
            WHERE study_id = ANY(:ids) AND status='SIGNED'
        """) == 18
        assert count("""
            SELECT count(DISTINCT study_id) FROM study_audit_link JOIN audit_log USING(study_id,log_id)
            WHERE study_id = ANY(:ids)
        """) == 36


def test_roles(demo36):
    cases = {case["n"]: case["key"] for case in demo36["cases"]}
    key = cases[9]
    with TestClient(app, base_url="http://testserver/api/v1/") as client:
        it = login(client, "alex.nguyen")
        hod = login(client, "thomas.nguyen")
        reader = login(client, "lena.morgan")
        physician = login(client, "maya.harris")

        def read(path, headers):
            result = client.get(path, headers=headers)
            assert result.status_code == 200, result.text
            return result.json()

        rooms = {room["study_id"]:room for room in read("consultation",reader)}
        assert rooms[cases[17]]["status"]=="LIVE"
        assert rooms[cases[21]]["status"]=="COMPLETED"
        assert len(rooms[cases[21]]["members"])==3
        admin = read("admin/overview", it)
        assert cases[7] in {job["id"] for job in admin["jobs"]}
        tasks = {task["id"]: task["status"] for task in admin["tasks"]}
        assert all(tasks[str(uid("maintenance_task", i))] == "Completed" for i in (1, 2, 3))
        backups = {b["id"]: b["verified"] for b in admin["backups"]}
        simulated = {b["id"] for b in admin["backups"] if b["simulated"]}
        assert simulated == {str(uid("database_backup", n)) for n in (1, 2)}
        assert backups[str(uid("database_backup", 1))]
        assert backups[str(uid("database_backup", 2))] is None
        with SessionLocal() as db:
            today = str(db.scalar(text("SELECT (now() AT TIME ZONE 'Asia/Ho_Chi_Minh')::date")))
            start = db.scalar(text("SELECT date_trunc('hour', now()) + interval '10 days'")).isoformat()
        task = {"name": "DEMO connectivity check", "start": start, "length": 1}
        scheduled = client.post("admin/schedule", headers=it, json=task)
        assert scheduled.status_code == 200, scheduled.text
        assert task["name"] in {row["name"] for row in read("admin/overview", it)["tasks"]}
        sign = {"password": "Pass@123", "initial_suggested_text": "",
                "final_clinical_note": "DEMO test", "attest": True}
        assert client.post(f"sign-offs/{key}", headers=it, json=sign).status_code == 403
        assert client.post(f"masks/{key}/revisions", headers=physician, json={}).status_code == 403

        overview = read("governance/overview?time_range=all", hod)
        leaves = {row["id"]: row for row in overview["leave"]}
        # The API evaluates availability against the database clock, not the seed date.
        for status in ("Approved", "Pending", "Rejected"):
            leave = leaves[str(uid("hod_leave", status))]
            assert leave["status"] == status
            if status != "Rejected":
                change = {"revision": leave["revision"],
                          "dates": {"from": today, "to": today, "kind": leave["kind"]}}
                response = client.patch("governance/leave/" + leave["id"], headers=hod, json=change)
                assert response.status_code == 200, response.text
        policy = overview["policy"]
        check = client.post("governance/policies/validate", headers=hod, json=policy)
        assert check.status_code == 200, check.text
        projection = check.json()["projection"]
        assert leaves[str(uid("hod_leave", "Approved"))]["staffId"] not in projection
        assert leaves[str(uid("hod_leave", "Pending"))]["staffId"] in projection
        assignment = {"study_id": key, "assignee": "noah.williams"}
        assert client.post("governance/reassign", headers=hod, json=assignment).status_code == 404
        assignment["assignee"] = "lena.morgan"
        result = client.post("governance/reassign", headers=hod, json=assignment)
        assert result.status_code == 200, result.text
        work = read(f"studies/{key}", reader)
        assert work["assignee"] == result.json()["assignee"]
        history = read("admin/events?target=" + key, it)
        assert any(event["is_study"] and event["target"] == key for event in history)
        assert work["consultation_addenda"] == []
        note = {"note": "DEMO reader review"}
        assert client.put(f"studies/{key}/notes", headers=reader, json=note).status_code == 200
        assert read(f"studies/{key}", reader)["clinical_note_draft"]["note"] == note["note"]

        ordered = {row["id"]: row for row in read("studies", physician)}
        assert ordered[key]["originals_available"]
        assert cases[25] in {row["id"] for row in read("studies/signed", physician)}
        thread = f"reports/{cases[25]}/versions/2/messages"
        message = {"kind": "feedback", "body": "DEMO follow-up for version two"}
        sent = client.post(thread, headers=physician, json=message)
        assert sent.status_code == 201, sent.text
        assert message["body"] in {row["body"] for row in read(thread, reader)}
