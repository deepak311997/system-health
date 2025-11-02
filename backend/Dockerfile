# Backend Dockerfile

FROM python:3.11-slim AS base
ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1

WORKDIR /app

RUN apt-get update && apt-get install -y --no-install-recommends \
    build-essential \
    libpq-dev \
    iputils-ping \
    wget \
    && rm -rf /var/lib/apt/lists/*

COPY backend/requirements*.txt /app/
RUN if [ "$(uname -s)" = "Windows_NT" ]; then \
        pip install --no-cache-dir -r /app/requirements-windows.txt; \
    else \
        pip install --no-cache-dir -r /app/requirements.txt; \
    fi

COPY backend /app/backend

EXPOSE 8000
CMD ["uvicorn", "backend.app.main:app", "--host", "0.0.0.0", "--port", "8000"]
