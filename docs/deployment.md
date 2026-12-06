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
