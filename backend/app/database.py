from __future__ import annotations

import os
from pathlib import Path
from sqlalchemy.ext.asyncio import create_async_engine, async_sessionmaker, AsyncSession
from sqlmodel import SQLModel
from .env import ENABLE_AUTO_CREATE, SYNC_DATABASE_URL

# Ensure the database directory exists
db_path = Path("data")
db_path.mkdir(exist_ok=True)

# Create async engine with SQLite-specific settings
engine = create_async_engine(
    SYNC_DATABASE_URL,
    echo=False,
    pool_pre_ping=True,
    connect_args={"check_same_thread": False},  # Required for SQLite
    future=True  # Use SQLAlchemy 2.0 style
)

# Create async session factory
async_session = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autocommit=False,
    autoflush=False,
)

async def get_session() -> AsyncSession:
    async with async_session() as session:
        yield session

async def init_db() -> None:
    # Import models here to ensure metadata is registered before create_all
    from app.models import Machine, PingHistory  # noqa: F401

    # By default, rely on Alembic migrations. Enable auto-create only if requested.
    if ENABLE_AUTO_CREATE:
        print("Running SQL Migrations")
        async with engine.begin() as conn:
            await conn.run_sync(SQLModel.metadata.create_all)


