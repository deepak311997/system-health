### System Health - Offline/Air-Gapped Deployment Bundle

This bundle lets you deploy the full stack (Postgres, Redis, FastAPI backend, Celery worker/beat, Nginx+static frontend) without internet access.

#### Contents
- `docker-compose.offline.yml`: Compose stack referencing local images
- `env/backend.env`: Runtime configuration (copy from sample and adjust)
- `images/*.tar`: Docker images for all services
- `scripts/load_and_run_offline.sh`: Helper to load images and start the stack

#### Steps on the build machine (online)
1. Build the bundle:
   - `./scripts/build_offline_bundle.sh`
2. Transfer the generated archive `dist/system-health-offline-bundle.tgz` to the offline host.

#### Steps on the offline host
1. Extract the archive:
   - `tar -xzf system-health-offline-bundle.tgz`
2. Configure environment:
   - Edit `env/backend.env` (credentials, ports, etc.)
3. Load images and start services:
   - `./scripts/load_and_run_offline.sh`
4. Access the app:
   - Frontend: `http://localhost` (or the host/port you mapped)
   - Backend health: `curl http://localhost:80/nginx-health` and `curl http://localhost:8000/health`

#### Notes
- Data persists in the `postgres_data` Docker volume.
- To stop: `docker compose -f docker-compose.offline.yml down`
- To update config, edit `env/backend.env` then restart: `docker compose -f docker-compose.offline.yml up -d`


