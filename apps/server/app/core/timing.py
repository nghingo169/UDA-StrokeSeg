"""Aggregate durations only. Never record statements, values or identifiers."""
from contextvars import ContextVar
from dataclasses import dataclass
from time import perf_counter

from sqlalchemy import event
from starlette.datastructures import MutableHeaders


@dataclass
class Durations:
    sql: float = 0.0
    auth: float = 0.0


timing: ContextVar[Durations | None] = ContextVar("timing", default=None)


def observe_queries(engine):
    @event.listens_for(engine, "before_cursor_execute")
    def start(conn, cursor, statement, params, context, many):
        if timing.get() is not None:
            context.uda_start = perf_counter()

    @event.listens_for(engine, "after_cursor_execute")
    def finish(conn, cursor, statement, params, context, many):
        current = timing.get()
        if current is not None and hasattr(context, "uda_start"):
            current.sql += perf_counter() - context.uda_start


class ServerTiming:
    def __init__(self, app):
        self.app = app

    async def __call__(self, scope, receive, send):
        if scope["type"] != "http":
            return await self.app(scope, receive, send)
        stats = Durations()
        token = timing.set(stats)
        started = perf_counter()

        async def timed_send(message):
            if message["type"] == "http.response.start":
                elapsed = perf_counter() - started
                # Auth includes its SQL time. SQL excludes pool checkout and commit.
                MutableHeaders(scope=message)["Server-Timing"] = (
                    f"app;dur={elapsed*1000:.1f}, auth;dur={stats.auth*1000:.1f}, sql;dur={stats.sql*1000:.1f}"
                )
            await send(message)

        try:
            await self.app(scope, receive, timed_send)
        finally:
            timing.reset(token)
