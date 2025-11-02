# Backend Service

FastAPI-based backend service for the System Health Monitoring application.

## Structure

```
backend/
├── app/
│   ├── __init__.py
│   ├── database.py    # Database configuration and session management
│   ├── main.py        # FastAPI application and routes
│   ├── models.py      # SQLAlchemy/SQLModel models
│   └── tasks.py       # Task definitions for Celery
└── requirements.txt   # Python dependencies
```

## Setup

### Local Development

1. Install system dependencies:

For Ubuntu/Debian:
```bash
sudo apt-get update
sudo apt-get install -y python3-venv libpq-dev python3-dev
```

For macOS:
```bash
brew install postgresql
```

For Windows:
- Install PostgreSQL from the official website
- Add PostgreSQL bin directory to PATH

2. Create a virtual environment:
```bash
python -m venv venv
source venv/bin/activate  # Linux/Mac
# or
.\venv\Scripts\activate  # Windows
```

3. Install Python dependencies:
```bash
pip install --upgrade pip
# For Linux/Mac:
pip install -r requirements.txt

# For Windows:
pip install -r requirements-windows.txt
```

3. Run the bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000 --workers 4
```

### Docker Development

The service is included in the main docker-compose setup:
```bash
docker-compose -f docker-compose.dev.yml up backend
```

## API Documentation

- Swagger UI: http://localhost:8000/docs
- ReDoc: http://localhost:8000/redoc

## Environment Variables

| Variable | Description | Default |
|----------|-------------|---------|
| POSTGRES_USER | PostgreSQL username | - |
| POSTGRES_PASSWORD | PostgreSQL password | - |
| POSTGRES_DB | Database name | system_health |
| POSTGRES_PORT | Database port | 5432 |
| BACKEND_PORT | API service port | 8000 |

## Database Migrations

The application uses SQLModel (SQLAlchemy) for database management. Models are automatically created on startup in development mode.

## Testing

Run tests with pytest:
```bash
pytest
```

## API Endpoints

### Health Check
- `GET /health`
  - Returns service health status
  - No authentication required

### Machines
- `GET /machines`
  - List all monitored machines
  - Supports pagination and filtering

- `POST /machines`
  - Add a new machine to monitor
  - Required fields: hostname, ip_address

- `GET /machines/{machine_id}`
  - Get specific machine details
  - Includes latest health metrics

### Metrics
- `GET /metrics`
  - System-wide metrics
  - Supports time range filtering

## Error Handling

The API uses standard HTTP status codes:
- 200: Success
- 400: Bad Request
- 404: Not Found
- 500: Internal Server Error

## Logging

Logs are written to stdout/stderr and can be accessed via Docker logs:
```bash
docker-compose -f docker-compose.dev.yml logs -f backend
```

### DB Setup
-- create role with password
CREATE ROLE system_user WITH LOGIN PASSWORD 'pass' NOSUPERUSER NOCREATEDB NOCREATEROLE;

-- grant access/permissions to your DB
GRANT CONNECT ON DATABASE system_health TO system_user;
\c system_health
GRANT USAGE, CREATE ON SCHEMA public TO system_user;
GRANT ALL PRIVILEGES ON ALL TABLES IN SCHEMA public TO system_user;
GRANT ALL PRIVILEGES ON ALL SEQUENCES IN SCHEMA public TO system_user;


## Migration
1. docker exec -it system_health_backend sh
2. alembic -c backend/alembic.ini upgrade head
