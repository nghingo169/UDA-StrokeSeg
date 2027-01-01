from app.db import state as store
from app.db import domain
from app.db.session import SessionLocal
from app.services.event_publisher import publish
from app.services.inference_queue import route_validated
from sqlalchemy import text


def intake_study(accession: str, series: list[str], actor: str, priority: str | None = None,
                 *, ordering_physician_id=None, scanner_id=None, acquired_at=None) -> tuple[dict, bool]:
    required = {"DWI", "ADC", "FLAIR"}
    missing = sorted(required - set(series))
    if missing:
        reason = f"Missing mandatory sequence: {', '.join(missing)}"
        with SessionLocal.begin() as db:
            row = db.execute(text("""
                INSERT INTO quarantine_log (study_id, reason_code, details)
                VALUES ((SELECT study_id FROM study WHERE external_id = :accession), 'MISSING_SEQUENCE',
                    jsonb_build_object('accession', CAST(:accession AS text), 'reason', CAST(:reason AS text)))
                RETURNING quarantine_id::text AS id, created_at AS received
            """), {"accession": accession, "reason": reason}).mappings().one()
        quarantined = {"id": row["id"], "reason": reason, "received": row["received"].isoformat(), "dicom_status": "0xC000"}
        store.audit("QUARANTINE", actor, accession, "FAILED")
        return {"status": "quarantined", "item": quarantined}, True

    created = domain.create_study(accession, series, actor, priority, ordering_physician_id=ordering_physician_id, scanner_id=scanner_id, acquired_at=acquired_at)
    with SessionLocal.begin() as db:
        route_validated(db, accession, actor=actor)
        publish("StudyValidated", {"accession": accession, "series": series}, session=db)
    store.audit("INTAKE_OK", actor, accession)
    return {"status": "validated", "accession": accession, "series": series}, created
