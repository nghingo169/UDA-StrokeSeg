import pytest

from ops.scripts.ingest_isles_2022 import INIT_SQL_DIR, INIT_SQL_FILES, init_schema_sql


def test_ingest_and_docker_share_the_ordered_schema_files():
    docker_schema = sorted(
        sql for sql in INIT_SQL_DIR.glob("*.sql") if "_seed_" not in sql.name
    )
    assert INIT_SQL_FILES == docker_schema
    assert "008_mask_revision_snapshots.sql" in {file.name for file in INIT_SQL_FILES}


@pytest.mark.parametrize("upgrade", [False, True], ids=["fresh", "upgrade"])
def test_mask_snapshot_migration_matches_fresh_and_upgraded_db(postgres_schema, upgrade):
    _, db = postgres_schema
    if upgrade:
        for file in INIT_SQL_FILES:
            if file.name >= "008_":
                break
            db.execute(file.read_text(encoding="utf-8"))
        assert db.execute("SELECT to_regclass('mask_revision_snapshot')").fetchone() == (None,)
        db.execute("INSERT INTO app_state(state_key, state) VALUES ('migration-check', '{\"version\": 7}')")

    init_schema_sql(db)
    init_schema_sql(db)

    assert db.execute("SELECT to_regclass('mask_revision_snapshot') IS NOT NULL").fetchone() == (True,)
    constraints = db.execute("""
        SELECT pg_get_constraintdef(oid)
        FROM pg_constraint WHERE conrelid = 'mask_revision_snapshot'::regclass
    """).fetchall()
    assert any("FOREIGN KEY (mask_id) REFERENCES segmentation_mask" in row[0] for row in constraints)
    assert db.execute("SELECT count(*) FROM app_user").fetchone() == (0,)
    if upgrade:
        data = db.execute("SELECT state FROM app_state WHERE state_key = 'migration-check'").fetchone()
        assert data == ({"version": 7},)
