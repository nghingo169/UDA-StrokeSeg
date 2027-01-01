from fastapi.testclient import TestClient
from sqlalchemy import text

from app.db.session import SessionLocal
from app.main import app


def test_report_threads_consultation_and_decision(close_seeded_room):
    close_seeded_room("CON-0913-013", "ASSIGNED")
    study = "AIS-240913-063"
    with SessionLocal.begin() as db:
        version = db.execute(text("""
            UPDATE report SET signed_by = (SELECT user_id FROM app_user WHERE username='lena.morgan')
            WHERE study_id = (SELECT study_id FROM study WHERE external_id=:study) AND status='SIGNED'
            RETURNING report_version
        """), {"study": study}).scalar_one()
        db.execute(text("UPDATE study SET status='Routine' WHERE external_id='AIS-240913-084'"))
    path = f"/api/v1/reports/{study}/versions/{version}/messages"
    with TestClient(app) as client:
        def login(name):
            response = client.post("/api/v1/auth/login", json={"username": name, "password": "Pass@123"})
            assert response.status_code == 200
            return {"Authorization": "Bearer " + response.json()["access_token"]}

        physician = login("maya.harris")
        signer = login("lena.morgan")
        other = login("priya.shah")
        hod = login("thomas.nguyen")
        for auth in [other, hod]:
            assert client.get(path, headers=auth).status_code == 403
        outgoing = {"kind": "private", "body": "Private fixture"}
        sent = client.post(path, headers=physician, json=outgoing)
        assert sent.status_code == 201, sent.text
        assert client.get(path, headers=signer).json()[0]["body"] == outgoing["body"]
        assert "Private fixture" not in client.get(f"/api/v1/feedback/{study}", headers=hod).text
        reply = {"kind": "reply", "body": "Reply fixture", "physician_id": sent.json()["physician_id"]}
        assert client.post(path, headers=other, json=reply).status_code == 403
        assert client.post(path, headers=physician, json=reply).status_code == 403
        assert client.post(path, headers=signer, json=reply).status_code == 201
        assert client.get(path, headers=physician).json()[-1]["body"] == reply["body"]
        assert client.post(f"/api/v1/feedback/{study}/treatment", headers=physician,
                           json={"treatment": "Plan fixture", "note": "Assessment fixture"}).status_code == 200
        assert client.post(path, headers=physician, json={"kind": "feedback", "body": "Feedback fixture"}).status_code == 201
        studies = client.get("/api/v1/studies/signed", headers=physician).json()
        assert next(s for s in studies if s["id"] == study)["reply_at"]
        assert next(s for s in studies if s["id"] == study)["plan"]["treatment"] == "Plan fixture"
        def create(key):
            return client.post("/api/v1/consultation", headers=physician,
                               json={"study_id": key, "trigger_reason": "Routine. Review requested"})
        assert create("AIS-240913-084").status_code == 403
        result = create(study)
        assert result.status_code in (200, 201), result.text
        assert result.json()["status"] == "PENDING_ASSIGNMENT"

