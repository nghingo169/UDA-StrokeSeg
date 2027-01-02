"""SQLAlchemy engine/session factory used by the persistence adapter."""

from collections.abc import Generator
from contextlib import contextmanager

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings
from app.core.timing import observe_queries

engine = create_engine(settings.database_url, pool_pre_ping=True, pool_use_lifo=True)
observe_queries(engine)


@event.listens_for(engine, "connect")
def select_runtime_schema(connection, _record):
    # Commit once at connection startup so pool rollbacks preserve the schema.
    with connection.cursor() as cursor:
        cursor.execute("SET search_path = app_runtime, public")
    connection.commit()


SessionLocal = sessionmaker(bind=engine, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


@contextmanager
def single_statement_session() -> Generator[Session, None, None]:
    """Autocommit for reads or one atomic SQL statement. Keep checkout liveness checks.

    psycopg otherwise sends BEGIN and ROLLBACK even for a single remote
    SELECT. SQLAlchemy restores the isolation level on pool return.
    """
    with SessionLocal() as db:
        db.connection(execution_options={"isolation_level": "AUTOCOMMIT"})
        yield db


read_session = single_statement_session
