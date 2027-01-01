from hashlib import sha256

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.core.security import issue_token
from app.db.session import SessionLocal
from app.main import app


def test_session_lifecycle(seeded_db):
    client = TestClient(app)
    credentials = {"username": "lena.morgan", "password": "Pass@123"}

    def login():
        response = client.post("/api/v1/auth/login", json=credentials)
        assert response.status_code == 200, response.text
        return response.json()["access_token"]

    def headers(token):
        return {"Authorization": f"Bearer {token}"}

    def profile(token):
        return client.get("/api/v1/auth/me", headers=headers(token)).status_code

    first, second = login(), login()
    assert first != second
    assert profile(first) == 200
    assert client.post("/api/v1/auth/logout", headers=headers(first)).status_code == 204
    assert profile(first) == 401
    assert profile(second) == 200
    with SessionLocal.begin() as db:
        row = db.execute(text("""
            SELECT status, last_state->>'status' FROM user_session
            WHERE token_hash = :digest
        """), {"digest": sha256(first.encode()).hexdigest()}).one()
        assert tuple(row) == ("REVOKED", "ACTIVE")
        db.execute(text("UPDATE user_session SET expires_at = now() WHERE token_hash = :digest"),
                   {"digest": sha256(second.encode()).hexdigest()})
    assert profile(second) == 401
    legacy = issue_token("radiologist", credentials["username"])
    assert profile(legacy) == 200
    assert client.post("/api/v1/auth/logout", headers=headers(legacy)).status_code == 204
    assert profile(legacy) == 401


def test_browser_resume_and_private_draft(seeded_db):
    def browser(name):
        client = TestClient(app)
        response = client.post("/api/v1/auth/login", headers={"X-Workspace-Client": "browser"},
                               json={"username": name, "password": "Pass@123"})
        assert response.status_code == 200
        client.headers["Authorization"] = "Bearer " + response.json()["access_token"]
        return client, {"X-Workspace-Session": response.headers["x-workspace-session"]}

    rad, sid = browser("lena.morgan")
    physician, other = browser("maya.harris")
    resume = "/api/v1/auth/resume"
    assert rad.put("/api/v1/auth/location", json={"page": "Reports"}).status_code == 204
    assert rad.post(resume, headers=other).status_code == 401
    assert rad.post(resume, headers=sid).json()["page"] == "Reports"
    study = rad.get("/api/v1/studies").json()[0]["id"]
    url = f"/api/v1/consultation/drafts/private?draft_id={study}:consultation-request"
    assert rad.put(url, json={"note": "personal"}).status_code == 204
    assert physician.get(url).json() == {"note": ""}
    assert rad.get(url).json() == {"note": "personal"}
    assert rad.put(url, json={"note": ""}).status_code == 204
    assert rad.get(url).json() == {"note": ""}
    assert rad.post("/api/v1/auth/logout").status_code == 204
    assert rad.post(resume, headers=sid).status_code == 401
