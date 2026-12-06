# Mini CIMP Deployment Guide

## Prerequisites
- Docker Engine & Docker Compose v2
- `.env` file (copied from `.env.example` with a strong `JWT_SECRET`)

## Local / Staging Deployment
```bash
cp .env.example .env
docker compose up --build -d
```

## Database Migrations
Run Alembic migrations against PostgreSQL:
```bash
docker compose exec api alembic upgrade head
```

## Health & Observability Endpoints
- **Liveness**: `GET /api/v1/health`
- **Readiness**: `GET /api/v1/ready` (verifies PostgreSQL + Redis)
- **Prometheus Metrics**: `GET /metrics`
- **Swagger UI**: `GET /docs`

## Services in `docker-compose.yml`
| Service | Role | Port |
| :--- | :--- | :--- |
| `postgres` | PostgreSQL 16 (source of truth) | `5432` |
| `redis` | Redis 7 (Celery broker & rate limiting) | `6379` |
| `api` | FastAPI control plane (`uvicorn`) | `8000` |
| `worker` | Celery background worker | — |

## Live Cloud Deployment (Render)
Use the root `render.yaml` Blueprint to deploy PostgreSQL, the FastAPI backend (`mini-cimp-backend`), and the Vite static frontend (`mini-cimp-frontend`) with `VITE_API_BASE_URL` automatically wired to the backend's `RENDER_EXTERNAL_URL`.

If deploying the frontend and backend as separate services manually:
- **Backend**: Set `DATABASE_URL` (standard `postgres://` or `postgresql://` URLs are normalized to `postgresql+psycopg://` automatically), `JWT_SECRET`, `CORS_ORIGINS` (e.g. your frontend origin or `*`), and `CELERY_TASK_ALWAYS_EAGER=true` if no separate Redis/Celery worker is attached.
- **Frontend**: Build inside `frontend/` with `npm install && npm run build` publishing `dist/`, and set `VITE_API_BASE_URL` to your live backend URL (e.g. `https://mini-cimp-backend.onrender.com`).
