from datetime import date, timedelta

from fastapi.testclient import TestClient
from sqlalchemy import text

from app.main import app
from app.services.governance import pick


def test_reader_selection():
    a = {"id": "a", "load": 4, "neuro": True}
    b = {"id": "b", "load": 1, "neuro": False}
    assert pick([a, b], "By specialty", None) == a
    assert pick([a, b], "Least workload", None) == b
    assert pick([a, b], "Round robin", "a") == b
    assert pick([a, b], "Round robin", "b") == a


def test_governance_workflow(seeded_db):
    c = TestClient(app)
    api = "/api/v1/governance/"

    def login(name):
        r = c.post("/api/v1/auth/login", json={"username": name, "password": "Pass@123"})
        return {"Authorization": "Bearer " + r.json()["access_token"]}

    reader = login("lena.morgan")
    c.headers.update(login("thomas.nguyen"))
    assert c.get(api + "policies", headers=reader).status_code == 403
    data = c.get(api + "overview?time_range=all").json()
    doctors = [d for d in data["roster"] if d["role"] == "Radiologist"]
    dates = {"from": str(date.today() - timedelta(days=1)), "to": str(date.today() + timedelta(days=2)),
             "kind": "Annual leave"}
    leave = {**dates, "staffId": doctors[0]["staffId"]}
    assert c.post(api + "leave", json=leave, headers=reader).status_code == 403
    request = c.post(api + "leave", json=leave)
    assert request.status_code == 201, request.text
    assert c.post(api + "leave", json=leave).status_code == 409
    url = api + "leave/" + request.json()["id"]
    assert c.patch(url, json={"status": "Approved", "revision": 1}).status_code == 200
    assert c.patch(url, json={"status": "Rejected", "revision": 1}).status_code == 409
    assert c.patch(url, json={"dates": dates, "revision": 2}).status_code == 200
    other = c.post(api + "leave", json={**dates, "staffId": doctors[1]["staffId"]}).json()
    assert c.patch(api + "leave/" + other["id"], json={"status": "Rejected", "revision": 1}).is_success
    policy = {"method": "Round robin", "minutes": 10, "routine": False, "revision": 0}
    assert c.post(api + "policies/validate", json={**policy, "minutes": 10000}).status_code == 422
    check = c.post(api + "policies/validate", json=policy)
    assert doctors[0]["staffId"] not in check.json()["projection"]
    assert c.post(api + "policies/activate", json=policy, headers=reader).status_code == 403
    assert c.post(api + "policies/activate", json=policy).is_success
    assert c.post(api + "policies/activate", json=policy).status_code == 409
    assert c.get(api + "policies").json()["policy"]["method"] == "Round robin"
    for code in [201, 200]:
        r = c.post("/api/v1/study-intake", headers=reader,
                   json={"accession": "HOD-TEST", "series": ["DWI","ADC","FLAIR"], "priority": "Critical"})
        assert r.status_code == code, r.text
    with seeded_db.begin() as db:
        assigned = db.scalar(text("SELECT assigned_user_id::text FROM study WHERE external_id='HOD-TEST'"))
        assert assigned in check.json()["projection"]
        db.execute(text("UPDATE study SET created_at=now()-interval '15 minutes' WHERE external_id='HOD-TEST'"))
    assert c.get(api + "escalations").json() == ["HOD-TEST"]
    assert c.get(api + "overview?time_range=all").json()["policy"]["revision"] == 1

