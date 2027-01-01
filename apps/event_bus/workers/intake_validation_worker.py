"""Recheck storage on event delivery, falling back to manual review."""

from datetime import datetime, timezone

from app.db.session import SessionLocal
from app.services.event_publisher import publish
from app.services.inference_queue import enqueue_pending, route_validated
from apps.event_bus.workers.circuit_breaker_telemetry import expire_overdue


def reconcile_pending(now=None, limit=50):
    """Expire overdue tasks before considering delayed inputs for fresh jobs."""
    expired = expire_overdue(now or datetime.now(timezone.utc))
    with SessionLocal.begin() as db:
        queued = enqueue_pending(db, limit)
    return {"queued": queued, "expired": len(expired)}


def route_manual_review(event: dict) -> bool:
    if event["topic"] != "StudyValidated":
        return False
    accession = event["payload"]["accession"]
    with SessionLocal.begin() as db:
        route = route_validated(db, accession, manual_fallback=True)
        if route == "manual":
            publish("AwaitingReview", {"accession": accession, "mode": "manual"}, session=db)
        return route is not None
