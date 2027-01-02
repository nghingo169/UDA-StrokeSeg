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
