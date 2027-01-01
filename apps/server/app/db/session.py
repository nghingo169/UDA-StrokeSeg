"""SQLAlchemy engine/session factory used by the persistence adapter."""

from collections.abc import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

engine = create_engine(settings.database_url, pool_pre_ping=True)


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
