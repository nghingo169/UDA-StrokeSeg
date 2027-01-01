import pytest
from sqlalchemy import text

from app.core.config import settings
from app.db.session import SessionLocal


@pytest.fixture
def close_seeded_room(seeded_db):
    """Make a study available for a fresh consultation, only in the isolated test schema."""
    from app.db import state

    def close(room_id, expected_status):
        def cancel(workspace):
            room = next(r for r in workspace["Consultation"] if r["id"] == room_id)
            assert room["status"] == expected_status
            room.update(status="CANCELLED", lifecycle_phase="closure")

        state.mutate_room(room_id, cancel)

    return close


@pytest.fixture
def registered_grid(seeded_db, monkeypatch):
    # Seeded DWI rows contain object keys only. Supply the same URL resolver
    # input as a configured installation, without contacting a live bucket.
    monkeypatch.setattr(settings, "isles_base_url", "https://fixture.invalid/series")

    def register(study_id):
        affine = [[2, 0, 0, 0], [0, 3, 0, 0], [0, 0, 4, 0], [0, 0, 0, 1]]
        with SessionLocal.begin() as db:
            series_id = db.execute(text("""
                UPDATE series se SET metadata = '{"dims":[2,2,1]}'::jsonb,
                    voxel_spacing = '[2,3,4]'::jsonb,
                    affine_matrix = '[[2,0,0,0],[0,3,0,0],[0,0,4,0],[0,0,0,1]]'::jsonb
                FROM study s WHERE s.study_id = se.study_id AND s.external_id = :key AND se.sequence_type = 'DWI'
                RETURNING se.series_id
            """), {"key": study_id}).scalar_one()
            storage_id = db.execute(text("""
                UPDATE storage_object SET file_hash = :file_hash
                WHERE series_id = :series RETURNING storage_object_id
            """), {"file_hash": "a" * 64, "series": series_id}).scalar_one()
        return {
            "series_id": str(series_id), "storage_object_id": str(storage_id),
            "file_hash": "a" * 64, "affine": [value for row in affine for value in row],
        }
    return register


@pytest.fixture
def demo36(seeded_db, postgres_schema, tmp_path):
    from datetime import datetime, timezone, timedelta
    from ops.scripts.demo36.runner import run
    from ops.scripts.demo36.manifest import build

    # The seeded parent mask must predate sign-off even before 09:00 local time.
    now = datetime.now(timezone(timedelta(hours=7)))
    anchor = now.replace(hour=9, minute=0, second=0, microsecond=0)
    if anchor > now:
        anchor -= timedelta(days=1)
    run(postgres_schema[1], anchor, tmp_path, "apply")
    return build(anchor)
