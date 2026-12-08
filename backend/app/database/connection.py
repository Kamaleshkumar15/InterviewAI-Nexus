"""Database engine, session factory and FastAPI dependency."""

import os
from collections.abc import Generator

from sqlalchemy import create_engine, event
from sqlalchemy.orm import Session, sessionmaker

from app.core.config import settings

is_sqlite = settings.DATABASE_URL.startswith("sqlite")
connect_args = {"check_same_thread": False} if is_sqlite else {}
engine_kwargs: dict = {
    "pool_pre_ping": True,
    "future": True,
    "connect_args": connect_args,
}

if not is_sqlite:
    engine_kwargs.update(
        {
            "pool_size": 2 if os.environ.get("VERCEL") else 5,
            "max_overflow": 3 if os.environ.get("VERCEL") else 10,
            "pool_recycle": 300,
        }
    )

engine = create_engine(settings.DATABASE_URL, **engine_kwargs)

if is_sqlite:
    @event.listens_for(engine, "connect")
    def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()

SessionLocal = sessionmaker(bind=engine, autocommit=False, autoflush=False, expire_on_commit=False)


def get_db() -> Generator[Session, None, None]:
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db() -> None:
    """Create tables for local development. Use Alembic migrations in production."""
    from app import models  # noqa: F401  (register models on Base.metadata)
    from app.database.base import Base

    Base.metadata.create_all(bind=engine)
