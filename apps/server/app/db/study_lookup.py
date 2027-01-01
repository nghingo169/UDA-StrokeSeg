from uuid import UUID

from sqlalchemy import text
from sqlalchemy.orm import Session


def resolve_study_uuid(db: Session, study_id: str) -> UUID | None:
    key = str(study_id or "").strip()
    if not key:
        return None
    try:
        study_uuid = UUID(key)
    except ValueError:
        study_uuid = None
    return db.execute(text("""
        SELECT study_id
        FROM (
            SELECT study_id, 1 AS priority FROM study WHERE study_id = CAST(:uuid AS uuid)
            UNION ALL
            SELECT study_id, 2 AS priority FROM study WHERE external_id = :key
            UNION ALL
            SELECT study_id, 3 AS priority FROM study WHERE accession_no = :key
            UNION ALL
            SELECT study_id, 4 AS priority FROM study WHERE accession_number = :key
        ) matches
        ORDER BY priority, study_id
        LIMIT 1
    """), {"uuid": study_uuid, "key": key}).scalar_one_or_none()
