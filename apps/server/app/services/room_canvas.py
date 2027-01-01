"""Single-process room state. WebSocket delivery never waits for PostgreSQL."""
import asyncio
import logging
from time import perf_counter


class RoomCanvas:
    def __init__(self, room_id, snapshot, persist, broadcast, authorized):
        self.room_id = room_id
        self.state = dict(snapshot, mask_overrides=dict(snapshot.get("mask_overrides") or {}))
        self.persist = persist
        self.broadcast = broadcast
        self.authorized = authorized
        self.lock = asyncio.Lock()
        self.users = 0
        self.failed = False
        self.writers = {}
        self.batches = {}
        self.saved_mask = snapshot.get("mask_revision", 0)

    def presence(self, session):
        self.state.update(status=session["status"], members=session["members"])

    def snapshot(self, session):
        return {**session, **{k: self.state[k] for k in (
            "viewport", "viewport_revision", "mask_revision", "mask_base_id", "mask_overrides"
        ) if k in self.state}, "mask_pending": self.mask_pending}

    @property
    def mask_pending(self):
        return self.state.get("mask_revision", 0) > self.saved_mask

    def enqueue(self, actor, *, delta=None):
        # Called under lock, after validation. One in-flight write plus one
        # coalesced batch per stream, regardless of the number of mouse moves.
        mask = delta is not None
        key = "mask_revision" if mask else "viewport_revision"
        revision = self.state[key]
        batch = self.batches.setdefault(mask, {
            "base": revision - 1, "actors": {}, "patch": {}, "delta": {},
        })
        batch["actors"][actor.username] = actor
        batch["patch"][key] = revision
        if mask:
            for name in ("mask_base_id", "mask_voxels", "mask_grid_hash"):
                if name in self.state:
                    batch["patch"][name] = self.state[name]
            batch["delta"].update(delta)
        else:
            batch["patch"]["viewport"] = self.state["viewport"]
        if mask not in self.writers:
            self.writers[mask] = asyncio.create_task(self._drain(mask, key))

    async def _drain(self, mask, key):
        try:
            while mask in self.batches:
                await asyncio.sleep(0.04)
                batch = self.batches.pop(mask)

                def write(session, db):
                    if session.get(key, 0) != batch["base"] or not all(
                        self.authorized(session, actor) for actor in batch["actors"].values()
                    ):
                        return None
                    if mask:
                        if session.get("mask_base_id") not in (None, batch["patch"]["mask_base_id"]):
                            return None
                        session["mask_overrides"] = batch["delta"]
                    session.update(batch["patch"])
                    return session[key]

                started = perf_counter()
                revision = await asyncio.to_thread(self.persist, self.room_id, write, mask=mask)
                if revision is None:
                    raise RuntimeError("Canvas revision or room access changed")
                if mask:
                    self.saved_mask = revision
                    await self.broadcast(self.room_id, "canvas.saved", {"revision": revision})
                elapsed = (perf_counter() - started) * 1000
                if elapsed >= 500:
                    logging.getLogger("uda.demo").warning("canvas.%s persist_ms=%.0f", key, elapsed)
        except Exception as exc:
            self.failed = True
            self.batches.pop(mask, None)
            logging.getLogger("uda.demo").warning("Canvas save failed (%s)", type(exc).__name__)
            await self.broadcast(self.room_id, "canvas.rejected", {})
        finally:
            self.writers.pop(mask, None)

    async def flush(self):
        while self.writers:
            await asyncio.gather(*list(self.writers.values()))
