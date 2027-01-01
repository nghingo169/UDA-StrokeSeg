"""In-memory WebSocket fan-out for consultation rooms."""

from __future__ import annotations

import asyncio
import json
from collections import defaultdict
from typing import Any

from app.services.room_canvas import RoomCanvas
from fastapi import WebSocket
from starlette.websockets import WebSocketState


class ConsultationHub:
    def __init__(self) -> None:
        self.canvases: dict[str, RoomCanvas] = {}
        self._rooms: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, consultation_id: str, ws: WebSocket) -> None:
        if ws.application_state == WebSocketState.CONNECTING:
            await ws.accept()
        async with self._lock:
            self._rooms[consultation_id].add(ws)

    async def disconnect(self, consultation_id: str, ws: WebSocket) -> None:
        async with self._lock:
            peers = self._rooms.get(consultation_id)
            if not peers:
                return
            peers.discard(ws)
            if not peers:
                self._rooms.pop(consultation_id, None)

    async def broadcast(self, consultation_id: str, event: str, payload: dict[str, Any]) -> None:
        canvas = self.canvases.get(consultation_id)
        if canvas and event in ("member.presence", "session.status"):
            if payload.get("consultation"):
                canvas.presence(payload["consultation"])
            elif "status" in payload:
                canvas.state["status"] = payload["status"]
        message = json.dumps({"event": event, "payload": payload})
        async with self._lock:
            peers = list(self._rooms.get(consultation_id, set()))
        async def deliver(ws: WebSocket) -> None:
            try:
                # A stalled browser must not hold up admission or the other peers.
                await asyncio.wait_for(ws.send_text(message), timeout=2)
            except Exception:
                await self.disconnect(consultation_id, ws)
                try:
                    await asyncio.wait_for(ws.close(code=1013), timeout=0.5)
                except Exception:
                    pass  # The transport may already be closed.

        await asyncio.gather(*(deliver(ws) for ws in peers))


consultation_hub = ConsultationHub()
