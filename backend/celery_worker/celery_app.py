from __future__ import annotations

import os
from datetime import timedelta

from celery import Celery


def make_celery() -> Celery:
    from app.env import CELERY_BROKER_URL, CELERY_RESULT_BACKEND, PING_FREQUENCY_MINUTES

    broker_url = CELERY_BROKER_URL
    result_backend = CELERY_RESULT_BACKEND
    app = Celery(
        "system_health",
        broker=broker_url,
        backend=result_backend,
        include=["celery_worker.tasks"],
    )

    # Schedule tasks
    app.conf.beat_schedule = {
        "ping-all-machines-every-5-min": {
            "task": "ping_all_machines_task",
            "schedule": timedelta(minutes=PING_FREQUENCY_MINUTES),
        },
        "cleanup-old-ping-history-daily": {
            "task": "cleanup_old_ping_history_task",
            "schedule": timedelta(days=1),
            "kwargs": {"days": 7},
        },
        
    }

    app.conf.timezone = "UTC"
    return app


celery_app = make_celery()