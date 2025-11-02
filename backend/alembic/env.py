from __future__ import annotations

import sys
from logging.config import fileConfig

from alembic import context
from sqlalchemy import engine_from_config, pool
from sqlmodel import SQLModel

import os
import sys
from pathlib import Path

# Add the parent directory to Python path
backend_dir = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(backend_dir))

from app.env import SYNC_DATABASE_URL
from app import models  # noqa: F401  Ensures models are imported and metadata is populated

config = context.config

if config.config_file_name is not None:
    fileConfig(config.config_file_name)

if SYNC_DATABASE_URL:
    config.set_main_option("sqlalchemy.url", SYNC_DATABASE_URL)

# SQLModel uses a global metadata that includes all declared models
TARGET_METADATA = SQLModel.metadata


def do_run_migrations(connection):
    context.configure(
        connection=connection,
        target_metadata=TARGET_METADATA,
        compare_type=True,
    )
    with context.begin_transaction():
        context.run_migrations()

async def run_async_migrations():
    """Run migrations in an async context."""
    from sqlalchemy import create_engine

    # Create sync engine for alembic (it doesn't support async)
    sync_url = SYNC_DATABASE_URL.replace("+aiosqlite", "")
    connectable = create_engine(sync_url)

    with connectable.connect() as connection:
        do_run_migrations(connection)

def run_migrations_offline() -> None:
    """Run migrations in 'offline' mode."""
    url = config.get_main_option("sqlalchemy.url")
    context.configure(
        url=url,
        target_metadata=TARGET_METADATA,
        literal_binds=True,
        dialect_opts={"paramstyle": "named"},
    )

    with context.begin_transaction():
        context.run_migrations()

def run_migrations_online() -> None:
    """Run migrations in 'online' mode."""
    from sqlalchemy import create_engine
    import asyncio

    # Create sync engine for alembic (it doesn't support async)
    sync_url = SYNC_DATABASE_URL.replace("+aiosqlite", "")
    connectable = create_engine(sync_url)

    with connectable.connect() as connection:
        do_run_migrations(connection)

if context.is_offline_mode():
    run_migrations_offline()
else:
    run_migrations_online()
