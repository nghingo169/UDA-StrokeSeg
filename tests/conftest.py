import os
from pathlib import Path
from uuid import uuid4

import psycopg
import pytest
from psycopg import sql
from sqlalchemy import create_engine, text
from sqlalchemy.engine import make_url

from app.core.config import settings
from app.core.security import hash_password
from app.db.session import SessionLocal, engine as application_engine


@pytest.fixture
def postgres_schema(monkeypatch):
    database_url = os.environ.get("UDA_TEST_DATABASE_URL")
    if not database_url:
        pytest.skip("Set UDA_TEST_DATABASE_URL to run the PostgreSQL integration tests")

    url = make_url(database_url)
    dsn = url.set(drivername="postgresql").render_as_string(hide_password=False)
    schema = f"test_workspace_{uuid4().hex}"
    runtime = f"{schema}_runtime"
    options = f"-c search_path={runtime},{schema},public"
    engine = create_engine(url.set(drivername="postgresql+psycopg"), connect_args={"options": options})
    with psycopg.connect(dsn, autocommit=True) as admin:
        admin.execute(sql.SQL("CREATE SCHEMA {}").format(sql.Identifier(schema)))
        try:
            with psycopg.connect(dsn, options=options, autocommit=True) as seed:
                monkeypatch.setattr(settings, "auth_secret", "test-only-auth-signing-secret-32-characters")
                SessionLocal.configure(bind=engine)
                yield engine, seed
        finally:
            SessionLocal.configure(bind=application_engine)
            engine.dispose()
            admin.execute(sql.SQL("DROP SCHEMA IF EXISTS {} CASCADE").format(sql.Identifier(runtime)))
            admin.execute(sql.SQL("DROP SCHEMA {} CASCADE").format(sql.Identifier(schema)))


@pytest.fixture
def seeded_db(postgres_schema):
    from ops.scripts.ingest_isles_2022 import schema_script

    engine, seed = postgres_schema
    schema = seed.execute("SELECT current_schema()").fetchone()[0]
    schema_files = Path(__file__).resolve().parents[1] / "ops" / "docker" / "postgres" / "init"
    for file in sorted(schema_files.glob("*.sql")):
        seed.execute(schema_script(file, schema))
    seed.execute("UPDATE app_user SET password_hash = %s", (hash_password("Pass@123"),))
    return engine
