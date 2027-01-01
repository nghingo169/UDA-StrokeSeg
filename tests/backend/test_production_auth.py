from fastapi.testclient import TestClient

from app.core.config import settings
from app.main import app
from app.core.security import hash_password, issue_token, parse_token, verify_password
from fastapi import HTTPException
import pytest


def test_production_rejects_local_credentials_and_directory_adapter(monkeypatch):
    monkeypatch.setattr(settings, "auth_secret", "test-only-auth-signing-secret-32-characters")
    monkeypatch.setattr("app.services.auth_service.domain.find_user", lambda *_args: None)
    client = TestClient(app)

    credentials = {"username": "test-user", "password": "test-only"}
    assert client.post("/api/v1/auth/login", json=credentials).status_code == 401
    headers = {"Authorization": "Bearer demo|radiologist|test-user"}
    assert client.get("/api/v1/auth/me", headers=headers).status_code == 401
    assert client.get("/api/v1/auth/hrm/status").status_code == 401
    assert client.post("/api/v1/auth/hrm/sync").status_code == 401


def test_password_hash_and_signed_session(monkeypatch):
    monkeypatch.setattr(settings, "auth_secret", "test-only-auth-signing-secret-32-characters")
    encoded = hash_password("correct-password")
    assert verify_password("correct-password", encoded)
    assert not verify_password("wrong-password", encoded)
    token = issue_token("radiologist", "lena.morgan")
    assert parse_token(token) == ("radiologist", "lena.morgan")
    with pytest.raises(HTTPException) as error:
        parse_token(token[:-1] + ("A" if token[-1] != "A" else "B"))
    assert error.value.status_code == 401


def test_database_login_and_step_up(seeded_db):
    client = TestClient(app)
    login = client.post("/api/v1/auth/login", json={"username": "lena.morgan", "password": "Pass@123"})
    assert login.status_code == 200, login.text
    token = login.json()["access_token"]
    assert client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {token}"}).status_code == 200
    headers = {"Authorization": f"Bearer {token}"}
    assert client.post("/api/v1/auth/step-up", headers=headers, json={"password": "Pass@123"}).status_code == 200
    assert client.post("/api/v1/auth/step-up", headers=headers, json={"password": "wrong"}).status_code == 401
