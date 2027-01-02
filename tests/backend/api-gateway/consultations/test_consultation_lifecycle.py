"""Consultation lifecycle using seeded PostgreSQL accounts."""

from threading import Event

from fastapi.testclient import TestClient

from app.main import app
from app.api.v1.endpoints import consultations
from app.core.config import settings

client = TestClient(app)
PASSWORD = "Pass@123"


def _token(username: str, role: str) -> str:
    res = client.post(
        "/api/v1/auth/login",
        json={"username": username, "password": PASSWORD, "role": role},
    )
    assert res.status_code == 200, res.text
    return res.json()["access_token"]


def _cancel_seeded_request():
    """The physician creation scenarios require a critical case without an open room."""
    def cancel(state):
        room = next(r for r in state["Consultation"] if r["id"] == "CON-0913-018")
        assert room["status"] == "PENDING_ASSIGNMENT"
        room["status"] = "CANCELLED"

    consultations.store.mutate(cancel)


def _stub_media(monkeypatch):
    monkeypatch.setattr(settings, "livekit_url", "wss://media.example.test")
    monkeypatch.setattr(settings, "livekit_api_key", "test-key")
    monkeypatch.setattr(settings, "livekit_api_secret", "x" * 40)
    from unittest.mock import AsyncMock
    monkeypatch.setattr(consultations, "close_room", AsyncMock())


def _claims(body, chair):
    import jwt
    media = body["livekit"]
    claims = jwt.decode(media["token"], settings.livekit_api_secret, algorithms=["HS256"])
    assert claims["video"]["room"] == "consultation-" + body["session"]["id"]
    assert claims["video"]["roomAdmin"] is chair
    assert not claims["video"]["canPublishData"]
    assert claims["sub"]
    assert "livekit" not in body["session"]



def test_room_signals_are_ephemeral_and_bound_to_sender(monkeypatch):
    account = {"username": "reader", "role": "radiologist", "display_name": "Reader"}
    session = {"id": "test-room", "status": "LIVE",
               "members": [{"username": "reader", "presence": "IN_ROOM"}]}
    monkeypatch.setattr(consultations, "authenticated_user", lambda _: account)
    monkeypatch.setattr(consultations.store, "room_snapshot", lambda _: {"Consultation": [session]})
    with client.websocket_connect("/api/v1/consultation/test-room/ws?token=test") as room:
        assert room.receive_json()["event"] == "session.snapshot"
        room.send_json({"event": "room.signal", "payload": {"signal": "unknown"}})
        for signal in ("raise", "lower", "👍"):
            room.send_json({"event": "room.signal", "payload": {"signal": signal, "actor": "spoof"}})
            assert room.receive_json() == {
                "event": "room.signal",
                "payload": {"actor": "reader", "display_name": "Reader", "signal": signal},
            }
    assert "signal" not in session


def test_live_viewport_shared_by_all_present_members(monkeypatch):
    members = [{"username": name, "role_in_session": role, "presence": "IN_ROOM"}
               for name, role in [("chair", "Chair"), ("reader", "Member")]]
    session = {"id": "shared", "status": "LIVE", "members": members,
               "viewport": {"slice": 0, "zoom": 1, "pan_x": 0, "pan_y": 0}}
    state = {"Consultation": [session]}
    monkeypatch.setattr(consultations, "authenticated_user", lambda name: {
        "username": name, "display_name": name, "role": "radiologist",
    })
    monkeypatch.setattr(consultations.store, "room_snapshot", lambda _: state)
    persisted = Event()

    def save(_, write, *, mask):
        result = write(session, None)
        persisted.set()
        return result

    monkeypatch.setattr(consultations.store, "mutate_canvas", save)
    monkeypatch.setattr(consultations.store, "canvas_state", lambda _: {**session, "mask_revision": 0})
    url = "/api/v1/consultation/shared/ws?token="
    with client.websocket_connect(url + "reader") as reader, client.websocket_connect(url + "chair") as chair:
        for client_ws in (reader, chair):
            assert client_ws.receive_json()["event"] == "session.snapshot"
        reader.send_json({"event": "canvas.viewport", "payload": {"slice": 22, "request_id": "slide"}})
        for client_ws in (reader, chair):
            update = client_ws.receive_json()
            assert update["event"] == "canvas.viewport"
            assert update["payload"]["actor"] == "reader"
            assert update["payload"]["viewport"]["slice"] == 22
            assert update["payload"]["request_id"] == "slide"
            assert update["payload"]["viewport_revision"] == 1
        assert persisted.wait(2)
        persisted.clear()
        members[1]["presence"] = "LEFT"
        reader.send_json({"event": "canvas.viewport", "payload": {"slice": 31, "request_id": "left"}})
        assert reader.receive_json()["event"] == "canvas.viewport_rejected"
        assert session["viewport"]["slice"] == 22
        members[1]["presence"] = "IN_ROOM"
        reader.send_json({"event": "room.signal", "payload": {"signal": "raise"}})
        for client_ws in (reader, chair):
            assert client_ws.receive_json()["event"] == "room.signal"
        chair.send_json({"event": "canvas.viewport", "payload": {"sequence": 3}})
        view = {"slice": 6, "zoom": 2, "pan_x": -0.2, "pan_y": 0.1, "layout": "single", "sequence": 1}
        chair.send_json({"event": "canvas.viewport", "payload": view})
        assert reader.receive_json()["payload"]["viewport"] == view
        assert persisted.wait(2)
        persisted.clear()
        chair.send_json({"event": "canvas.viewport", "payload": {"slice": 7}})
        assert reader.receive_json()["payload"]["viewport"] == {**view, "slice": 7}
        assert persisted.wait(2)
        persisted.clear()
        assert session["viewport"] == {**view, "slice": 7}
        reader.send_json({"event": "canvas.viewport", "payload": {"slice": 32}})
        assert reader.receive_json()["payload"]["viewport"] == {**view, "slice": 32}
        reader.send_json({"event": "canvas.viewport", "payload": {"zoom": 3}})
        assert reader.receive_json()["payload"]["viewport"] == {**view, "slice": 32, "zoom": 3}
        reader.send_json({"event": "canvas.sync", "payload": {"through": "last"}})
        assert reader.receive_json() == {
            "event": "canvas.sync",
            "payload": {"viewport": {**view, "slice": 32, "zoom": 3}, "viewport_revision": 5,
                        "mask_revision": 0, "through": "last"},
        }
        assert persisted.wait(2)
        assert session["viewport"] == {**view, "slice": 32, "zoom": 3}


def test_slow_persistence_does_not_block_live_canvas(monkeypatch):
    from time import perf_counter

    session = {"id": "shared", "status": "LIVE", "mask_base_id": "grid", "mask_voxels": 50,
               "members": [{"username": name, "presence": "IN_ROOM"} for name in ("a", "b")],
               "viewport": {"slice": 0, "zoom": 1, "pan_x": 0, "pan_y": 0}}
    writing, release = Event(), Event()

    def slow_save(_, write, *, mask):
        writing.set()
        release.wait(5)
        return write(session, None)

    monkeypatch.setattr(consultations, "authenticated_user", lambda name: {
        "username": name, "display_name": name, "role": "radiologist",
    })
    monkeypatch.setattr(consultations.store, "room_snapshot", lambda _: {"Consultation": [session]})
    monkeypatch.setattr(consultations.store, "mutate_canvas", slow_save)
    url = "/api/v1/consultation/shared/ws?token="
    with client.websocket_connect(url + "a") as a, client.websocket_connect(url + "b") as b:
        for peer in (a, b):
            assert peer.receive_json()["event"] == "session.snapshot"
        try:
            a.send_json({"event": "canvas.viewport", "payload": {"slice": 32}})
            assert writing.wait(2)
            assert b.receive_json()["payload"]["viewport"]["slice"] == 32
            a.send_json({"event": "canvas.sync", "payload": {}})
            assert a.receive_json()["event"] == "canvas.viewport"
            assert a.receive_json()["event"] == "canvas.sync"
            start = perf_counter()
            a.send_json({"event": "canvas.viewport", "payload": {"slice": 33}})
            assert b.receive_json()["payload"]["viewport"]["slice"] == 33
            for value in (1, 0):
                a.send_json({"event": "canvas.mask_stroke", "payload": {
                    "indices": [4], "value": value, "mask_id": "grid",
                }})
                stroke = b.receive_json()
                assert stroke["event"] == "canvas.mask_stroke"
                assert stroke["payload"]["pending"] and stroke["payload"]["value"] == value
            a.send_json({"event": "canvas.cursor", "payload": {"x": 0.5, "y": 0.5}})
            assert b.receive_json()["event"] == "canvas.cursor"
            assert perf_counter() - start < 1
        finally:
            release.set()
        saved = b.receive_json()
        if saved["payload"]["revision"] == 1:
            saved = b.receive_json()
        assert saved == {"event": "canvas.saved", "payload": {"revision": 2}}
        assert session["mask_overrides"]["4"] == 0


def test_consultation_lifecycle_with_livekit(registered_grid, monkeypatch):
    registered_grid("AIS-240913-084")
    _cancel_seeded_request()
    _stub_media(monkeypatch)
    it = _token("alex.nguyen", "it")
    assert client.get("/api/v1/consultation", headers={"Authorization": f"Bearer {it}"}).status_code == 403
    clinician = _token("maya.harris", "physician")
    chair = _token("thomas.nguyen", "hod")
    member = _token("lena.morgan", "radiologist")

    denied = client.post(
        "/api/v1/consultation",
        headers={"Authorization": f"Bearer {it}"},
        json={
            "study_id": "AIS-240913-084",
            "trigger_reason": "IT must not create the room",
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
    assert session["lead_chair_id"] in ("", None)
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
    assert roles["00000000-0000-0000-0000-000000000024"] == "Requester"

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
    _claims(body, True)

    joined = client.post(
        f"/api/v1/consultation/{session['id']}/join",
        headers={"Authorization": f"Bearer {member}"},
    )
    assert joined.status_code == 200, joined.text
    _claims(joined.json(), False)
    assert any(
        row["employee_id"] == "RAD-011" and row["media_role"] == "participant"
        for row in joined.json()["session"]["attendance"]
    )

    room = f"/api/v1/consultation/{session['id']}"
    with client.websocket_connect(f"{room}/ws?token={member}") as editor:
        assert editor.receive_json()["event"] == "session.snapshot"
        with client.websocket_connect(f"{room}/ws?token={chair}") as observer:
            assert observer.receive_json()["event"] == "session.snapshot"
            editor.send_json({"event": "room.signal", "payload": {"signal": "unknown"}})
            for signal in ("raise", "lower", "👍"):
                editor.send_json({"event": "room.signal", "payload": {"signal": signal, "actor": "spoof"}})
                message = editor.receive_json()
                assert message["event"] == "room.signal"
                assert message["payload"]["actor"] != "spoof"
                assert message["payload"]["signal"] == signal
                assert observer.receive_json() == message
            mask_id = str(consultations.domain.get_study("AIS-240913-084")["mask_id"])
            observer.send_json({"event": "canvas.mask_stroke", "payload": {
                "indices": [0], "value": 1, "mask_id": mask_id,
            }})
            assert observer.receive_json()["event"] == "canvas.rejected"
            for revision, (indices, value) in enumerate([([0, 1], 1), ([1], 0)], start=1):
                editor.send_json({"event": "canvas.mask_stroke", "payload": {
                    "indices": indices, "value": value, "mask_id": mask_id,
                }})
                ack = editor.receive_json()
                assert ack["event"] == "canvas.mask_stroke"
                assert ack["payload"]["revision"] == revision
                assert observer.receive_json() == ack
                assert ack["payload"]["pending"]
                saved = editor.receive_json()
                assert saved == {"event": "canvas.saved", "payload": {"revision": revision}}
                assert observer.receive_json() == saved
            editor.send_json({"event": "canvas.mask_stroke", "payload": {
                "indices": [4], "value": 1, "mask_id": mask_id,
            }})
            assert editor.receive_json()["event"] == "canvas.rejected"

    vote = client.post(
        f"/api/v1/consultation/{session['id']}/agreement",
        headers={"Authorization": f"Bearer {member}"},
        json={"agreement": "Agree", "note": ""},
    )
    assert vote.status_code == 200, vote.text

    chair_vote = client.post(
        f"/api/v1/consultation/{session['id']}/agreement",
        headers={"Authorization": f"Bearer {chair}"},
        json={"agreement": "Partial", "note": "Check outline"},
    )
    assert chair_vote.status_code == 200, chair_vote.text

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
    assert done["mask_overrides"] == {"0": 1, "1": 0}
    assert done["mask_digest"] == done["emr_entry"]["mask_digest"]
    assert done["emr_entry"]["mask_revision"] == 2
    with client.websocket_connect(f"{room}/ws?token={member}") as viewer:
        snapshot = viewer.receive_json()["payload"]["consultation"]
        assert snapshot["mask_overrides"] == done["mask_overrides"]
        viewer.send_json({"event": "canvas.mask_stroke", "payload": {
            "indices": [0], "value": 0, "mask_id": mask_id,
        }})
        assert viewer.receive_json()["event"] == "canvas.rejected"
    assert client.get(room, headers={"Authorization": f"Bearer {member}"}).json()["mask_digest"] == done["mask_digest"]
    ballot = next(m for m in done["members"] if m["role_in_session"] == "Chair")
    assert ballot["agreement_with_ai"] == "Partial"
    assert ballot["agreement_note"] == "Check outline"
    assert done["conclusion"] == "Pytest consensus notes"
    assert str(done["digital_signature"]).startswith("sig-v1:")
    assert done["emr_entry"]["employee_id"] == "HOD-003"
    assert done["emr_entry"]["study_id"] == "AIS-240913-084"
    case = client.get("/api/v1/studies/AIS-240913-084", headers={"Authorization": f"Bearer {member}"})
    assert case.status_code == 200
    assert case.json()["consultation_addenda"] == [done["emr_entry"]]


def test_radiologist_requests_and_physician_opens_critical_only(close_seeded_room, monkeypatch):
    close_seeded_room("CON-0913-015", "AWAITING_CONCLUSION")
    _stub_media(monkeypatch)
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

    conflict = client.post(
        "/api/v1/consultation", headers={"Authorization": f"Bearer {physician}"},
        json={"study_id": "AIS-240913-084", "trigger_reason": "Critical. Existing request"},
    )
    assert conflict.status_code == 409
    _cancel_seeded_request()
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
    assert assigned.status_code == 403
    assigned = client.post(
        f"/api/v1/consultation/{opened['id']}/assign",
        headers={"Authorization": f"Bearer {physician}"},
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000024", "participant_user_ids": []},
    )
    assert assigned.status_code == 200, assigned.text
    panel = assigned.json()
    assert panel["status"] == "ASSIGNED"
    assert panel["lead_chair_id"] == "00000000-0000-0000-0000-000000000024"
    roles = {item["user_id"]: item["role_in_session"] for item in panel["members"]}
    assert roles["00000000-0000-0000-0000-000000000024"] == "Chair"
    assert len(roles) == 1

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
    assert response.status_code == 409, response.text
    response = client.post(
        "/api/v1/consultation/CON-0913-018/assign",
        headers=headers,
        json={"chairman_user_id": "00000000-0000-0000-0000-000000000014", "participant_user_ids": []},
    )
    assert response.status_code == 200, response.text
    loaded = client.get("/api/v1/consultation/CON-0913-018", headers=headers).json()
    assert loaded["lead_chair_id"] == "00000000-0000-0000-0000-000000000014"
    assert loaded["status"] == "ASSIGNED"


def test_login_requires_an_actual_seeded_account(seeded_db):
    result = client.post("/api/v1/auth/login", json={
        "username": "unknown-user", "password": PASSWORD, "role": "radiologist",
    })
    assert result.status_code == 401


def test_media_tokens(monkeypatch):
    from app.api.deps import CurrentUser

    _stub_media(monkeypatch)
    user = CurrentUser(username="doctor", display_name="Doctor")
    for chair in (True, False):
        media = consultations.issue_token("demo", user, chair)
        _claims({"session": {"id": "demo"}, "livekit": media}, chair)
    monkeypatch.setattr(settings, "livekit_url", "ws://media.example.test")
    assert consultations.issue_token("demo", user, False) is None
    monkeypatch.setattr(settings, "livekit_api_secret", "")
    assert consultations.issue_token("demo", user, False) is None


def test_private_room_lifecycle(monkeypatch):
    import asyncio
    from unittest.mock import AsyncMock
    import pytest
    from fastapi import HTTPException
    from app.api.deps import CurrentUser

    _stub_media(monkeypatch)
    chair = CurrentUser(username="chair", display_name="Chair", id="1")
    member = CurrentUser(username="member", display_name="Member", id="2")
    session = dict(id="demo", lead_chair_id="1", status="ASSIGNED",
                   members=[dict(chair), dict(member)])
    monkeypatch.setattr(consultations.store, "mutate_room", lambda _, fn, **kwargs: fn({"Consultation": [session]}))
    monkeypatch.setattr(consultations.store, "audit", lambda *args: None)
    broadcast = AsyncMock()
    monkeypatch.setattr(consultations.consultation_hub, "broadcast", broadcast)
    run = asyncio.run
    assert run(consultations.join_consultation("demo", member))["livekit"] is None
    with pytest.raises(HTTPException) as denied:
        run(consultations.start_consultation("demo", member))
    assert denied.value.status_code == 403
    _claims(run(consultations.start_consultation("demo", chair)), True)
    _claims(run(consultations.start_consultation("demo", chair)), True)
    assert len(session["attendance"]) == 1
    before_join = broadcast.await_count
    _claims(run(consultations.join_consultation("demo", member)), False)
    assert broadcast.await_count == before_join + 1
    _claims(run(consultations.join_consultation("demo", member)), False)
    assert len(session["attendance"]) == 2
    assert broadcast.await_args.args[1] == "member.presence"
    assert "token" not in repr(broadcast.await_args_list)
    assert run(consultations.end_consultation("demo", chair))["status"] == "AWAITING_CONCLUSION"
    consultations.close_room.assert_awaited_once_with("demo")
    with pytest.raises(HTTPException) as ended:
        run(consultations.join_consultation("demo", member))
    assert ended.value.status_code == 409


def test_invitation_response(close_seeded_room):
    close_seeded_room("CON-0913-013", "ASSIGNED")

    def auth(name, role):
        return {"Authorization": "Bearer " + _token(name, role)}
    chair = auth("thomas.nguyen", "hod")
    reader = auth("lena.morgan", "radiologist")
    invitee = auth("priya.shah", "radiologist")
    path = "/api/v1/consultation"
    room = client.post(path, headers=reader, json={"study_id": "AIS-240913-084", "trigger_reason": "Invite check"})
    assert room.status_code == 200, room.text
    path += "/" + room.json()["id"]
    assigned = client.post(path + "/assign", headers=chair, json={
        "chairman_user_id": "00000000-0000-0000-0000-000000000003", "participant_user_ids": []})
    assert assigned.status_code == 200, assigned.text
    def invite(uid):
        return client.post(path + "/invite", headers=chair, json={"user_id": uid})
    def respond(actor, decision):
        return client.post(path + "/invitation-response", headers=actor, json={"decision": decision})
    uid = "00000000-0000-0000-0000-000000000014"
    assert invite("00000000-0000-0000-0000-000000000024").status_code == 409
    assert client.post(path + "/invite", headers=reader, json={"user_id": uid}).status_code == 403
    assert invite(uid).status_code == 200
    assert client.get(path, headers=invitee).json()["invitation_status"] == "pending"
    assert client.post(path + "/lobby", headers=invitee).status_code == 403
    assert respond(reader, "accept").status_code == 403
    assert respond(invitee, "invalid").status_code == 422
    for _ in range(2):
        accepted = respond(invitee, "accept")
        assert accepted.status_code == 200, accepted.text
        assert sum(m["user_id"] == uid for m in accepted.json()["members"]) == 1
    assert client.post(path + "/lobby", headers=invitee).status_code == 200
    assert respond(invitee, "decline").status_code == 409
    other = auth("noah.williams", "radiologist")
    from app.db import domain
    assert invite(domain.find_user("noah.williams", "radiologist")["id"]).status_code == 200
    assert respond(other, "decline").json()["invitation_status"] == "declined"
    assert client.post(path + "/lobby", headers=other).status_code == 403
    assert respond(other, "accept").status_code == 409

    signed = client.post("/api/v1/consultation", headers=reader,
                         json={"study_id": "AIS-240913-063", "trigger_reason": "Review signed images"})
    assert signed.status_code == 200, signed.text
    path = "/api/v1/consultation/" + signed.json()["id"]
    assert client.post(path + "/assign", headers=chair, json={
        "chairman_user_id": "00000000-0000-0000-0000-000000000003", "participant_user_ids": []}).status_code == 200
    physician = auth("maya.harris", "physician")
    assert invite("00000000-0000-0000-0000-000000000024").status_code == 200
    assert respond(physician, "accept").status_code == 200
    assert client.post(path + "/lobby", headers=physician).status_code == 200


def test_reopen_concurrent_requests_and_protect_membership(seeded_db):
    from concurrent.futures import ThreadPoolExecutor

    path = "/api/v1/consultation"
    reader = {"Authorization": "Bearer " + _token("lena.morgan", "radiologist")}
    other = {"Authorization": "Bearer " + _token("priya.shah", "radiologist")}
    data = {"study_id": "AIS-240913-041", "trigger_reason": "New review after closure"}

    def request_room(_):
        response = client.post(path, headers=reader, json=data)
        assert response.status_code == 200, response.text
        return response.json()

    with ThreadPoolExecutor(max_workers=2) as pool:
        first, second = pool.map(request_room, range(2))
    assert first["id"] == second["id"] != "CON-0913-009"
    assert sorted([first["reopened"], second["reopened"]]) == [False, True]
    conflict = client.post(path, headers=other, json=data)
    assert conflict.status_code == 409
    assert conflict.json() == {"detail": "A consultation is already open for this study."}
    assert client.get(path + "/" + first["id"], headers=other).status_code == 403
    assert all(s["id"] != first["id"] for s in client.get(path, headers=other).json())
    rooms = [s for s in consultations.store.snapshot()["Consultation"] if s["study_id"] == data["study_id"]]
    assert len([s for s in rooms if s["status"] not in consultations._TERMINAL]) == 1
    assert all("reopened" not in s for s in rooms)


def test_large_frozen_mask_survives_workspace_writes_and_signing(seeded_db):
    from app.db import state
    from app.db.session import SessionLocal
    from sqlalchemy import text
    import pytest

    room_id = "CON-0913-018"
    overrides = {str(i): i % 2 for i in range(10000)}

    def freeze(workspace):
        room = next(r for r in workspace["Consultation"] if r["id"] == room_id)
        room.update(status="AWAITING_CONCLUSION", mask_revision=5, mask_overrides=overrides,
                    mask_base_id="fixture", mask_grid_hash="fixture-grid")

    state.mutate(freeze)
    state.mutate(lambda workspace: None)
    with SessionLocal() as db:
        raw = db.scalar(text("SELECT state FROM app_state WHERE state_key = 'workspace'"))
    compact = next(r for r in raw["Consultation"] if r["id"] == room_id)
    assert "_mask_ref" in compact and "mask_overrides" not in compact
    detail = state.room_snapshot(room_id)["Consultation"][0]
    assert detail["mask_overrides"] == overrides
    assert "_mask_ref" not in consultations._public_session(detail)
    assert all("_mask_ref" not in r and "mask_overrides" not in r for r in state.room_summaries())

    headers = {"Authorization": "Bearer " + _token("thomas.nguyen", "hod")}
    path = "/api/v1/consultation"
    listing = client.get(path, headers=headers)
    listed = next(row for row in listing.json() if row["id"] == room_id)
    assert "mask_overrides" not in listed and "discussion" not in listed
    assert len(listing.content) < 50000
    legacy = client.get(path + "?summary=false", headers=headers).json()
    assert next(row for row in legacy if row["id"] == room_id)["mask_overrides"] == overrides
    assert client.get(path + "/" + room_id, headers=headers).json()["mask_overrides"] == overrides

    def verify(workspace):
        room = next(r for r in workspace["Consultation"] if r["id"] == room_id)
        assert room["mask_overrides"] == overrides

    state.mutate(verify, signing_room=room_id)
    with SessionLocal.begin() as db:
        db.execute(text("UPDATE app_state SET state = jsonb_set(state, '{revision}', '6') WHERE state_key = :key"),
                   {"key": compact["_mask_ref"]})
    with pytest.raises(RuntimeError, match="does not match"):
        state.mutate(verify, signing_room=room_id)


def test_room_write_rolls_back_if_audit_fails(seeded_db, monkeypatch):
    from app.db import state
    import pytest

    room_id = "CON-0913-018"
    state.mutate(lambda _: None)
    prior = state.room_snapshot(room_id)

    def fail(*args):
        raise RuntimeError("audit unavailable")

    monkeypatch.setattr(state, "insert_audit", fail)
    with pytest.raises(RuntimeError, match="audit unavailable"):
        state.mutate_room(room_id, lambda ws: ws["Consultation"][0].update(status="CANCELLED"),
                          audit_entry=("CONSULT_END", "reader", room_id))
    assert state.room_snapshot(room_id) == prior
