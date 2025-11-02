from __future__ import annotations

import os
from typing import List
from urllib.parse import urlparse, urlunparse
from pathlib import Path
from dotenv import load_dotenv


def _require(name: str) -> str:
    value = os.getenv(name)
    if value is None or value == "":
        raise RuntimeError(f"Required environment variable {name} is not set")
    return value


# Load environment from files for local/dev usage.
# Order: project root .env, then backend/.env. Do not override pre-set env vars.
_ROOT_DIR = Path(__file__).resolve().parents[2]
_BACKEND_DIR = Path(__file__).resolve().parents[1]
for _candidate in (_ROOT_DIR / ".env", _BACKEND_DIR / ".env"):
    if _candidate.exists():
        load_dotenv(dotenv_path=_candidate, override=False)

# Database configuration (optional for SQLite)
POSTGRES_USER: str = os.getenv("POSTGRES_USER", "postgres")
POSTGRES_PASSWORD: str = os.getenv("POSTGRES_PASSWORD", "postgres")
POSTGRES_HOST: str = os.getenv("POSTGRES_HOST", "localhost")
POSTGRES_PORT: str = os.getenv("POSTGRES_PORT", "5432")
POSTGRES_DB: str = os.getenv("POSTGRES_DB", "system_health")

# Use SQLite for simpler deployment
SYNC_DATABASE_URL = "sqlite+aiosqlite:///data/system_health.db"

FRONTEND_ORIGIN: str = _require("FRONTEND_ORIGIN")
CELERY_BROKER_URL: str = _require("CELERY_BROKER_URL")
CELERY_RESULT_BACKEND: str = _require("CELERY_RESULT_BACKEND")
PING_FREQUENCY_MINUTES: int = int(os.getenv("PING_FREQUENCY_MINUTES", "5"))
ENABLE_AUTO_CREATE: bool = os.getenv("ENABLE_AUTO_CREATE", "false").lower() in ("1", "true", "yes")

def _parse_ports(raw: str) -> List[int]:
    ports: List[int] = []
    for token in raw.split(","):
        token = token.strip()
        if not token:
            continue
        try:
            ports.append(int(token))
        except ValueError:
            continue
    return ports

TCP_PROBE_PORTS: List[int] = _parse_ports(os.getenv("TCP_PROBE_PORTS", "443,80,22"))

