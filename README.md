# System Health Monitoring

A distributed system health monitoring application built with FastAPI, React, Celery, and PostgreSQL.

## Project Structure

```
system-health/
├── backend/          # FastAPI backend service
├── celery/           # Celery workers for background tasks
├── frontend/         # React frontend application
├── docker-compose.yml        # Production Docker configuration
└── docker-compose.dev.yml    # Development Docker configuration
```

## Prerequisites

### For Docker Deployment
- Docker and Docker Compose
- Make sure ports 3000 (frontend), 8000 (backend), 5432 (PostgreSQL), and 6379 (Redis) are available

### For Local Development

#### System Dependencies
- Python 3.11 or higher
- Node.js 18 or higher
- Bun 1.1 or higher
- PostgreSQL development files:
  - Ubuntu/Debian: `sudo apt-get install libpq-dev python3-dev`
  - macOS: `brew install postgresql`
  - Windows: Install PostgreSQL and add bin directory to PATH

## Environment Setup

1. Create a `.env` file in the root directory with the following variables:

```env
# PostgreSQL
POSTGRES_USER=your_user
POSTGRES_PASSWORD=your_password
POSTGRES_DB=system_health
POSTGRES_PORT=5432

# Redis
REDIS_PORT=6379

# Backend
BACKEND_PORT=8000

# Frontend
FRONTEND_PORT=3000
REACT_APP_API_BASE_URL=http://localhost:8000
```

## Services

### Backend (FastAPI)
- REST API service built with FastAPI
- Handles system health data and authentication
- Runs on port 8000 by default
- Swagger UI available at `http://localhost:8000/docs`

### Frontend (React)
- Modern React application built with Bun
- Material UI components for a clean interface
- Real-time updates using WebSocket
- Runs on port 3000 by default

### Celery Workers
- Handles background tasks and periodic health checks
- Uses Redis as message broker and result backend
- Includes Celery Beat for scheduled tasks
- Tasks include:
  - Periodic system health checks (every 5 minutes)
  - Machine status updates
  - Performance metrics collection

### Databases
- PostgreSQL: Main database for storing system health data
- Redis: Message broker for Celery and caching

## Development Setup

1. Clone the repository:
```bash
git clone <repository-url>
cd system-health
```

2. Create and configure the `.env` file as shown above

3. Start the services:

Start all services:
```bash
docker-compose -f docker-compose.dev.yml up --build
```

Build and start individual services:
```bash
# Build and start specific service
docker-compose -f docker-compose.dev.yml up --build <service_name>

# Examples:
docker-compose -f docker-compose.dev.yml up --build backend
docker-compose -f docker-compose.dev.yml up --build frontend
docker-compose -f docker-compose.dev.yml up --build celery_worker
docker-compose -f docker-compose.dev.yml up --build celery_beat
```

Build without starting:
```bash
# Build all services
docker-compose -f docker-compose.dev.yml build

# Build specific service
docker-compose -f docker-compose.dev.yml build <service_name>
```

Available services:
- `frontend`: React frontend (http://localhost:3000)
- `backend`: FastAPI backend (http://localhost:8000, Swagger UI at /docs)
- `celery_worker`: Background task worker
- `celery_beat`: Task scheduler
- `postgres`: Database
- `redis`: Cache and message broker

## Production Setup

For production deployment:

```bash
docker-compose up --build -d
```

## Service-Specific Details

### Backend API Endpoints

- `GET /health`: Service health check
- `GET /machines`: List all monitored machines
- `POST /machines`: Add a new machine to monitor
- `GET /machines/{machine_id}`: Get specific machine details
- `GET /metrics`: System-wide metrics

### Frontend Features

- Real-time system health dashboard
- Machine status monitoring
- Performance metrics visualization
- Alert configuration

## Troubleshooting

### Common Issues

1. **Port Conflicts**
   - Ensure no other services are using the required ports
   - Modify port mappings in docker-compose files if needed

2. **Database Connection Issues**
   - Check PostgreSQL credentials in .env file
   - Ensure PostgreSQL container is healthy

3. **Celery Worker Issues**
   - Verify Redis is running and accessible
   - Check Celery logs for specific error messages

### Logs

To view service logs:

```bash
# All services
docker-compose -f docker-compose.dev.yml logs -f

# Specific service
docker-compose -f docker-compose.dev.yml logs -f backend
docker-compose -f docker-compose.dev.yml logs -f celery_worker
```

## Contributing

1. Fork the repository
2. Create a feature branch
3. Commit your changes
4. Push to the branch
5. Create a Pull Request

## License

[Add your license information here]