from uuid import uuid4

import pytest
from fastapi import Request, Response
from pydantic import ValidationError

from app.api.v1.endpoints import auth
from app.core.config import Settings, settings
from app.core.security import issue_token
from app.schemas.auth_schema import LoginRequest


def cloud_settings(**overrides):
    values = dict(
        cloud_api=True, auth_secret="x" * 32,
        database_url="postgresql+psycopg://db.example.test/demo?sslmode=require",
        livekit_url="wss://test.livekit.cloud", livekit_api_key="test", livekit_api_secret="y" * 32,
        local_livekit_url="ws://localhost:7880", local_livekit_api_key="dev",
        local_livekit_api_secret="local",
    )
    return Settings(_env_file=None, **{**values, **overrides})


def test_cloud_ignores_local_livekit():
    configured = cloud_settings()
    assert configured.livekit_url == "wss://test.livekit.cloud"
    assert configured.livekit_api_key == "test"
    assert configured.livekit_api_secret == "y" * 32


@pytest.mark.parametrize("invalid", [
    {"auth_secret": ""}, {"database_url": "postgresql+psycopg://localhost/demo"},
    {"livekit_url": "ws://localhost:7880"}, {"livekit_url": "wss://test.livekit.cloud.invalid"},
    {"livekit_api_key": ""}, {"livekit_api_secret": ""},
])
def test_cloud_fails_closed(invalid):
    with pytest.raises(ValidationError) as error:
        cloud_settings(**invalid)
    assert "y" * 32 not in str(error.value)


def test_cloud_resume_cookie_behind_tls_proxy(monkeypatch):
    monkeypatch.setattr(settings, "cloud_api", True)
    monkeypatch.setattr(settings, "auth_secret", "x" * 32)
    sid = str(uuid4())
    token = issue_token("physician", "test", session_id=sid)
    monkeypatch.setattr(auth.auth_service, "login", lambda *_: {"access_token": token})
    request = Request(dict(type="http", scheme="http", path="/api/v1/auth/login",
                           headers=[(b"x-workspace-client", b"browser")]))
    response = Response()
    auth.login(LoginRequest(username="test", password="example"), request, response)
    assert response.headers["X-Workspace-Session"] == sid
    for attribute in ("Secure", "HttpOnly", "SameSite=strict", "Path=/api/v1/auth/resume"):
        assert attribute in response.headers["Set-Cookie"]
