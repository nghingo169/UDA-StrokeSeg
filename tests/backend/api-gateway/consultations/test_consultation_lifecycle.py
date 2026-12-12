"""Consultation lifecycle using the PostgreSQL demo seed."""

from fastapi.testclient import TestClient

from app.main import app
from app.api.v1.endpoints import consultations

client = TestClient(app)
PASSWORD = "Pass@123"


def _token(username: str, role: str) -> str:
    res = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": PASSWORD, "role": role},
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _disable_zoom(monkeypatch):
    def create_meeting(**_kwargs):
        raise consultations.ZoomUnavailable("Zoom is not configured")

    monkeypatch.setattr(consultations, "create_meeting", create_meeting)


def test_consultation_lifecycle_without_zoom(seeded_db, monkeypatch):
    _disable_zoom(monkeypatch)
    clinician = _token("maya.harris", "physician")
    chair = _token("thomas.nguyen", "hod")
    member = _token("lena.morgan", "radiologist")

    denied = client.post(
        "/api/v1/consultation",
        headers={"Authorization": f"Bearer {chair}"},
        json={
            "study_id": "AIS-240913-084",
            "trigger_reason": "HoD must not create the room",
        },
    )
    assert denied.status_code == 403

    created = client.post(
        "/api/v1/consultation",
        headers={"Authorization": f"Bearer {clinician}"},
        json={
            "study_id": "AIS-240913-084",
            "trigger_reason": "Pytest clinical mismatch",
        },
    )
    assert created.status_code == 200, created.text
    session = created.json()
    assert session["status"] == "PENDING_ASSIGNMENT"
    assert session["lifecycle_phase"] == "initialization"
    assert session["zoom_meeting_number"] is None
    assert session["lead_chair_id"] in ("", None)
    assert "zoom_password" not in session
    assert "zoom_zak" not in session
    assert session["members"][0]["role_in_session"] == "Requester"
    assert session["members"][0]["employee_id"] == "PHY-024"

    too_early = client.post(
        f"/api/v1/consultation/{session['id']}/start",
        headers={"Authorization": f"Bearer {chair}"},
    )
    assert too_early.status_code == 409

    forbidden = client.post(
        f"/api/v1/consultation/{session['id']}/assign",
        headers={"Authorization": f"Bearer {member}"},
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000003", "participant_user_ids": ["00000000-0000-0000-0000-000000000011"]},
    )
    assert forbidden.status_code == 403

    assigned = client.post(
        f"/api/v1/consultation/{session['id']}/assign",
        headers={"Authorization": f"Bearer {chair}"},
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000003", "participant_user_ids": ["00000000-0000-0000-0000-000000000011"]},
    )
    assert assigned.status_code == 200, assigned.text
    panel = assigned.json()
    assert panel["status"] == "ASSIGNED"
    assert panel["lead_chair_id"] == "00000000-0000-0000-0000-000000000003"
    roles = {item["user_id"]: item["role_in_session"] for item in panel["members"]}
    assert roles["00000000-0000-0000-0000-000000000003"] == "Chair"
    assert roles["00000000-0000-0000-0000-000000000011"] == "Member"
    assert roles["00000000-0000-0000-0000-000000000024"] == "Member"

    notices = client.get(
        "/api/v1/notifications",
        headers={"Authorization": f"Bearer {member}"},
    )
    assert notices.status_code == 200
    assert any(session["id"] in item.get("body", "") for item in notices.json())

    started = client.post(
        f"/api/v1/consultation/{session['id']}/start",
        headers={"Authorization": f"Bearer {chair}"},
    )
    assert started.status_code == 200, started.text
    body = started.json()
    assert body["session"]["status"] == "LIVE"
    assert body["zoom"] is None

    joined = client.post(
        f"/api/v1/consultation/{session['id']}/join",
        headers={"Authorization": f"Bearer {member}"},
    )
    assert joined.status_code == 200, joined.text
    assert joined.json()["zoom"] is None
    assert any(
        row["employee_id"] == "RAD-011" and row["zoom_role"] == "participant"
        for row in joined.json()["session"]["attendance"]
    )

    vote = client.post(
        f"/api/v1/consultation/{session['id']}/agreement",
        headers={"Authorization": f"Bearer {member}"},
        json={"agreement": "Agree", "note": ""},
    )
    assert vote.status_code == 200, vote.text

    ended = client.post(
        f"/api/v1/consultation/{session['id']}/end",
        headers={"Authorization": f"Bearer {chair}"},
    )
    assert ended.status_code == 200, ended.text
    assert ended.json()["status"] == "AWAITING_CONCLUSION"

    finalized = client.post(
        f"/api/v1/consultation/{session['id']}/conclusion",
        headers={"Authorization": f"Bearer {chair}"},
        json={
            "conclusion": "Pytest consensus notes",
            "agreement": "Agree",
            "step_up_password": PASSWORD,
        },
    )
    assert finalized.status_code == 200, finalized.text
    done = finalized.json()
    assert done["status"] == "COMPLETED"
    assert done["conclusion"] == "Pytest consensus notes"
    assert str(done["digital_signature"]).startswith("sig-v1:")
    assert done["emr_entry"]["employee_id"] == "HOD-003"
    assert done["emr_entry"]["study_id"] == "AIS-240913-084"


def test_radiologist_requests_and_physician_opens_critical_only(seeded_db, monkeypatch):
    _disable_zoom(monkeypatch)
    radiologist = _token("lena.morgan", "radiologist")
    physician = _token("maya.harris", "physician")
    hod = _token("thomas.nguyen", "hod")

    requested = client.post(
        "/api/v1/consultation",
        headers={"Authorization": f"Bearer {radiologist}"},
        json={
            "study_id": "AIS-240913-077",
            "trigger_reason": "Radiologist requests a panel",
        },
    )
    assert requested.status_code == 200, requested.text
    room = requested.json()
    assert room["requested_by_id"] == "00000000-0000-0000-0000-000000000011"
    assert room["members"][0]["role_in_session"] == "Requester"
    assert room["members"][0]["employee_id"] == "RAD-011"
    assert room["zoom_meeting_number"] is None

    routine = client.post(
        "/api/v1/consultation",
        headers={"Authorization": f"Bearer {physician}"},
        json={
            "study_id": "AIS-240913-077",
            "trigger_reason": "Physician must not open a non-critical room",
        },
    )
    assert routine.status_code == 403

    stolen = client.post(
        f"/api/v1/consultation/{room['id']}/assign",
        headers={"Authorization": f"Bearer {physician}"},
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000024", "participant_user_ids": ["00000000-0000-0000-0000-000000000011"]},
    )
    assert stolen.status_code == 403

    emergency = client.post(
        "/api/v1/consultation",
        headers={"Authorization": f"Bearer {physician}"},
        json={
            "study_id": "AIS-240913-084",
            "trigger_reason": "Critical. Emergency room opened by the Chairman",
        },
    )
    assert emergency.status_code == 200, emergency.text
    opened = emergency.json()
    assigned = client.post(
        f"/api/v1/consultation/{opened['id']}/assign",
        headers={"Authorization": f"Bearer {physician}"},
        json={
            "chairman_user_id": "00000000-0000-0000-0000-000000000024",
            "participant_user_ids": ["00000000-0000-0000-0000-000000000011", "00000000-0000-0000-0000-000000000003"],
        },
    )
    assert assigned.status_code == 200, assigned.text
    panel = assigned.json()
    assert panel["status"] == "ASSIGNED"
    assert panel["lead_chair_id"] == "00000000-0000-0000-0000-000000000024"
    roles = {item["user_id"]: item["role_in_session"] for item in panel["members"]}
    assert roles["00000000-0000-0000-0000-000000000024"] == "Chair"
    assert roles["00000000-0000-0000-0000-000000000011"] == "Member"
    assert roles["00000000-0000-0000-0000-000000000003"] == "Member"

    still_hod = client.post(
        f"/api/v1/consultation/{room['id']}/assign",
        headers={"Authorization": f"Bearer {hod}"},
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000003", "participant_user_ids": ["00000000-0000-0000-0000-000000000011"]},
    )
    assert still_hod.status_code == 200, still_hod.text


def test_assignment_uses_seeded_users_and_persists(seeded_db):
    token = _token("thomas.nguyen", "hod")
    headers = {"Authorization": f"Bearer {token}"}
    study = client.get("/api/v1/consultation/CON-0913-018", headers=headers)
    assert study.status_code == 200, study.text
    assert study.json()["requested_by_id"] == "00000000-0000-0000-0000-000000000011"

    response = client.post(
        "/api/v1/consultation/CON-0913-018/assign",
        headers=headers,
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000024", "participant_user_ids": []},
    )
    assert response.status_code == 200, response.text
    loaded = client.get("/api/v1/consultation/CON-0913-018", headers=headers).json()
    assert loaded["lead_chair_id"] == "00000000-0000-0000-0000-000000000024"
    assert loaded["status"] == "ASSIGNED"


def test_login_requires_an_actual_seeded_account(seeded_db):
    result = client.post("/api/v1/auth/login", json={
        "username": "unknown-user", "password": PASSWORD, "role": "radiologist",
    })
    assert result.status_code == 401
