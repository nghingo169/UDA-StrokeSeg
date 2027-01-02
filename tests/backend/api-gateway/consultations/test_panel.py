"""Consultation permissions and minutes without PostgreSQL or media services."""
from unittest import IsolatedAsyncioTestCase
from unittest.mock import AsyncMock, patch

from fastapi import HTTPException
from app.api.v1.endpoints import consultations as api


class PanelTest(IsolatedAsyncioTestCase):
    def setUp(self):
        self.state = {"Consultation": []}
        self.study = dict(id="study", status="Critical", patient="Example")
        self.people = {
            key: api.CurrentUser(id=key, username=key, display_name=key, role=role, department="Unit")
            for key, role in (("chair", "physician"), ("reader", "radiologist"),
                              ("other", "radiologist"), ("doctor", "physician"), ("head", "hod"))
        }
        self.chair = self.people["chair"]
        self.reader = self.people["reader"]
        for obj, name, fake in (
            (api.store, "mutate", lambda fn, **kwargs: fn(self.state)),
            (api.store, "mutate_room", lambda _, fn, **kwargs: fn(self.state)),
            (api.store, "snapshot", lambda: self.state),
            (api.store, "room_snapshot", lambda _: self.state),
            (api.store, "audit", lambda *args: None),
            (api.user_service, "get_user", self.people.get),
            (api.domain, "get_study", lambda uid: self.study),
            (api, "issue_token", lambda *args: None),
            (api, "close_room", AsyncMock()),
            (api.consultation_hub, "broadcast", AsyncMock()),
            (api.auth_service, "verify_step_up", lambda *args: None),
            (api, "_chart_signature", lambda *args: "mock-signature"),
        ):
            stub = patch.object(obj, name, fake)
            stub.start()
            self.addCleanup(stub.stop)
        self.request = api.CreateConsultationRequest(
            study_id="study", trigger_reason="Example", issues="Review", take_chair=True,
            consultation_form="Inter-hospital", meeting_method="Remote",
            scheduled_at="2026-12-24T05:00:00Z", venue="Hospital room",
        )

    async def test_head_can_request_and_chair_but_not_bypass_signoff(self):
        head = self.people["head"]
        request = self.request.model_copy(update={"take_chair": False})
        session = api.create_consultation(request, head)
        self.assertEqual(session["status"], "PENDING_ASSIGNMENT")
        self.assertFalse(session.get("lead_chair_id"))
        assignment = api.AssignConsultationRequest(chairman_user_id="head", participant_user_ids=["doctor"])
        with self.assertRaises(HTTPException) as error:
            await api.assign_consultation(session["id"], assignment, head)
        self.assertEqual(error.exception.status_code, 409)
        self.study["report_version"] = 1
        assigned = await api.assign_consultation(session["id"], assignment, head)
        self.assertEqual(assigned["lead_chair_id"], "head")
        self.assertEqual(assigned["status"], "ASSIGNED")
        lobby = await api.enter_lobby(session["id"], self.people["doctor"])
        self.assertEqual(lobby["status"], "ASSIGNED")
        self.assertFalse(lobby.get("started_at"))

    async def test_emergency_and_invitation_privacy(self):
        with self.assertRaises(HTTPException):
            api.create_consultation(self.request, self.reader)
        s = api.create_consultation(self.request, self.chair)
        self.assertEqual(s["status"], "ASSIGNED")
        self.assertTrue(api.create_consultation(self.request, self.chair)["reopened"])
        with self.assertRaises(HTTPException):
            await api.invite_member(s["id"], api.InviteMemberRequest(user_id="doctor"), self.chair)
        await api.invite_member(s["id"], api.InviteMemberRequest(user_id="reader"), self.chair)
        view = api.get_consultation(s["id"], self.reader)
        self.assertEqual(view["members"], [])
        self.assertFalse(view["study_id"])
        self.assertNotIn("case_summary", view)
        self.assertNotIn("venue", view)
        with self.assertRaises(HTTPException):
            await api.enter_lobby(s["id"], self.reader)
        declined = await api.respond_to_invitation(s["id"], api.InvitationResponse(decision="decline"), self.reader)
        self.assertEqual(declined["invitation_status"], "declined")
        self.assertEqual(api.get_consultation(s["id"], self.chair)["declines"], ["reader"])
        with self.assertRaises(HTTPException):
            await api.join_consultation(s["id"], self.reader)

    async def test_outline_opinion_can_be_revised_without_ai_assessment(self):
        uid = api.create_consultation(self.request, self.chair)["id"]
        await api.invite_member(uid, api.InviteMemberRequest(user_id="reader"), self.chair)
        await api.respond_to_invitation(uid, api.InvitationResponse(decision="accept"), self.reader)
        await api.start_consultation(uid, self.chair)
        entry = api.PanelEntry(action="opinion", choice="Agree")
        with self.assertRaises(HTTPException):
            await api.update_panel(uid, entry, self.reader)
        await api.join_consultation(uid, self.reader)
        for choice in ("Agree", "Partially agree", "Disagree"):
            result = await api.update_panel(uid, api.PanelEntry(action="opinion", choice=choice), self.reader)
            self.assertEqual(len(result["opinions"]), 1)
            self.assertEqual(result["opinions"][0]["choice"], choice)
            self.assertEqual(result["opinions"][0]["text"], "")
            self.assertFalse(any(m.get("agreement_with_ai") for m in result["members"]))
        await api.end_consultation(uid, self.chair)
        with self.assertRaises(HTTPException):
            await api.update_panel(uid, entry, self.reader)

    async def test_requester_can_be_secretary_without_becoming_chair(self):
        self.study["report_version"] = 1
        request = self.request.model_copy(update={"take_chair": False})
        uid = api.create_consultation(request, self.reader)["id"]
        assignment = api.AssignConsultationRequest(chairman_user_id="chair", participant_user_ids=["other"])
        await api.assign_consultation(uid, assignment, self.people["head"])
        await api.start_consultation(uid, self.chair)
        await api.join_consultation(uid, self.reader)

        async def assign(target, actor):
            return await api.update_panel(uid, api.PanelEntry(action="secretary", target=target), actor)

        result = await assign("reader", self.chair)
        self.assertEqual(result["secretary_id"], "reader")
        self.assertEqual(result["requested_by_id"], "reader")
        self.assertEqual(next(m["role_in_session"] for m in result["members"]
                              if m["user_id"] == "reader"), "Requester")
        with self.assertRaises(HTTPException) as error:
            await assign("other", self.reader)
        self.assertEqual(error.exception.status_code, 403)
        for target in ("chair", "doctor"):
            with self.assertRaises(HTTPException) as error:
                await assign(target, self.chair)
            self.assertEqual(error.exception.status_code, 400)
        self.assertEqual((await assign("other", self.chair))["secretary_id"], "other")

    async def test_secretary_and_minutes(self):
        uid = api.create_consultation(self.request, self.chair)["id"]
        await api.invite_member(uid, api.InviteMemberRequest(user_id="reader"), self.chair)
        await api.respond_to_invitation(uid, api.InvitationResponse(decision="accept"), self.reader)
        await api.start_consultation(uid, self.chair)
        await api.join_consultation(uid, self.reader)
        external = api.PanelEntry(action="external", text="External", organization="Unit B")
        result = await api.update_panel(uid, external, self.chair)
        entry = api.PanelEntry(action="opinion", text="Assessment", target=result["external"][0]["id"])
        with self.assertRaises(HTTPException):
            await api.update_panel(uid, entry, self.reader)
        await api.update_panel(uid, api.PanelEntry(action="secretary", target="reader"), self.chair)
        result = await api.update_panel(uid, entry, self.reader)
        self.assertEqual(result["opinions"][0]["author"], "External")
        self.assertIn("Secretary", result["opinions"][0]["recorded_by"])
        with self.assertRaises(HTTPException):
            await api.update_panel(uid, external, self.reader)
        with self.assertRaises(HTTPException):
            await api.end_consultation(uid, self.reader)
        self.assertEqual((await api.end_consultation(uid, self.chair))["status"], "AWAITING_CONCLUSION")
        args = dict(conclusion="Final", step_up_password="mock", agreement="", agreement_note="")
        with self.assertRaises(HTTPException):
            api._apply_conclusion(self.state, uid, self.reader, **args)
        done = api._apply_conclusion(self.state, uid, self.chair, **args)["session"]
        self.assertEqual(done["status"], "COMPLETED")
        self.assertEqual(len(done["opinions"]), 1)
        with self.assertRaises(HTTPException):
            await api.update_panel(uid, entry, self.chair)

    async def test_request_details_and_live_assessments(self):
        for change in ({"issues": " "}, {"venue": " "}, {"scheduled_at": None},
                       {"meeting_method": None}, {"trigger_reason": "   "}):
            with self.assertRaises(HTTPException) as error:
                api.create_consultation(self.request.model_copy(update=change), self.chair)
            self.assertEqual(error.exception.status_code, 422)
        uid = api.create_consultation(self.request, self.chair)["id"]
        await api.start_consultation(uid, self.chair)
        for choice in ("Partial", "Disagree", "Adjust mask", "Recommend thrombolysis"):
            with self.assertRaises(HTTPException):
                await api.save_agreement(uid, api.AgreementRequest(agreement=choice, note=" "), self.chair)
        for choice in ("Agree", "Partial", "Disagree"):
            vote = api.AgreementRequest(agreement=choice, note="" if choice == "Agree" else "Review")
            await api.save_agreement(uid, vote, self.chair)
        api._apply_conclusion(self.state, uid, self.chair, conclusion="Final",
                              step_up_password="mock", agreement="", agreement_note="")
        with self.assertRaises(HTTPException):
            await api.save_agreement(uid, vote, self.chair)
        self.assertNotIn("report_version", self.study)
