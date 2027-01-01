from unittest import TestCase
from unittest.mock import patch

from fastapi import FastAPI, HTTPException
from fastapi.testclient import TestClient
from starlette.websockets import WebSocketDisconnect

from app.api.deps import CurrentUser
from app.api.v1.endpoints import studies


class InferenceSocket(TestCase):
    def setUp(self):
        app = FastAPI()
        app.include_router(studies.router)
        self.client = TestClient(app)
        self.path = "/studies/inference/ws"
        self.request = {"token": "test-session", "pending": ["pending-study"]}

    def test_disallowed_clients_cannot_query_pending_tasks(self):
        with patch.object(studies, "_finished_inference") as query, patch.object(
            studies, "get_current_user", return_value=CurrentUser(role="physician")
        ):
            for payload, code in [({}, 4401), (self.request, 4403)]:
                with self.client.websocket_connect(self.path) as ws:
                    ws.send_json(payload)
                    with self.assertRaises(WebSocketDisconnect) as error:
                        ws.receive_json()
                    self.assertEqual(error.exception.code, code)
            query.assert_not_called()

    def test_recheck_before_delivery(self):
        with patch.object(studies, "_finished_inference", return_value="COMPLETED"), patch.object(
            studies, "get_current_user", side_effect=[CurrentUser(role="it"), HTTPException(401)]
        ), self.client.websocket_connect(self.path) as ws:
            ws.send_json(self.request)
            with self.assertRaises(WebSocketDisconnect) as error:
                ws.receive_json()
            self.assertEqual(error.exception.code, 4401)

    def test_completed_and_failed_invalidate_without_sending_clinical_data(self):
        for role, status, event in [
            ("radiologist", "COMPLETED", "InferenceCompleted"),
            ("it", "FAILED", "InferenceFailed"),
        ]:
            with patch.object(studies, "_finished_inference", return_value=status) as query, patch.object(
                studies, "get_current_user", return_value=CurrentUser(role=role)
            ), self.client.websocket_connect(self.path) as ws:
                ws.send_json(self.request)
                self.assertEqual(ws.receive_json(), {"event": event})
                query.assert_called_once_with(self.request["pending"])
