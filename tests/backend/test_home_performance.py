"""Guard the first-screen query budget and the authenticated response boundary."""

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import event

from app.main import app


@pytest.mark.parametrize("username,path,budget", [
    ("lena.morgan", "studies/signed", 2),
    ("maya.harris", "studies/signed", 2),
    ("thomas.nguyen", "governance/overview?time_range=all", 3),
    ("alex.nguyen", "admin/overview", 2),
])
def test_home_reads(seeded_db, username, path, budget):
    queries = []

    @event.listens_for(seeded_db, "before_cursor_execute")
    def count(*_):
        queries.append(1)

    with TestClient(app, base_url="http://testserver/api/v1/") as client:
        login = client.post("auth/login", headers={"X-Workspace-Client": "browser"},
                            json={"username": username, "password": "Pass@123"})
        assert login.status_code == 200
        assert len(queries) <= 2
        assert "content-encoding" not in login.headers
        queries.clear()
        resumed = client.post("auth/resume", headers={"X-Workspace-Session": login.headers["x-workspace-session"]})
        assert resumed.status_code == 200
        assert len(queries) == 1
        assert "content-encoding" not in resumed.headers
        client.headers["Authorization"] = "Bearer " + login.json()["access_token"]
        assert resumed.json()["user"] == client.get("auth/me").json()
        queries.clear()
        compressed = client.get(path, headers={"Accept-Encoding": "gzip"})
        assert compressed.status_code == 200
        assert len(queries) <= budget
        plain = client.get(path, headers={"Accept-Encoding": "identity"})
        assert compressed.json() == plain.json()
        if len(plain.content) >= 2048:
            assert compressed.headers.get("content-encoding") == "gzip"
            assert int(compressed.headers["content-length"]) < len(plain.content)


def test_health_cache_is_limited_to_public_successes(seeded_db, monkeypatch):
    from app.api.v1.endpoints import operations
    from fastapi import HTTPException

    with TestClient(app) as client:
        path = "/api/v1/operations/health"
        success = client.get(path)
        assert success.status_code == 200
        assert "s-maxage=5" in success.headers["vercel-cdn-cache-control"]
        fresh = client.get(path + "?fresh=true")
        assert fresh.json() == success.json()
        assert fresh.headers["vercel-cdn-cache-control"] == fresh.headers["cache-control"] == "no-store"

        def failed():
            raise HTTPException(503, "Database unavailable")

        monkeypatch.setattr(operations, "probe_database", failed)
        failure = client.get(path)
        assert failure.status_code == 503
        assert "vercel-cdn-cache-control" not in failure.headers


def test_consultation_dashboard_query_budget(seeded_db):
    with TestClient(app, base_url="http://testserver/api/v1/") as client:
        login = client.post("auth/login", json={"username": "thomas.nguyen", "password": "Pass@123"})
        client.headers["Authorization"] = "Bearer " + login.json()["access_token"]
        queries = []

        @event.listens_for(seeded_db, "before_cursor_execute")
        def count(*_):
            queries.append(1)

        result = client.get("consultation")
        assert result.status_code == 200
        assert len(queries) == 2  # Authentication and the room list, including members.
        assert result.headers["cache-control"] == "private, no-store"
        assert result.headers["x-consultation-view"] == "summary"
        assert result.json() == client.get("consultation?summary=true").json()
        assert any(room["members"] for room in result.json())
        assert all("mask_overrides" not in room and "discussion" not in room for room in result.json())
