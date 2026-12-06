![Mini CIMP Banner](docs/assets/banner.svg)

# Mini CIMP

Mini Cloud Infrastructure Management Platform — a modular monolithic cloud control plane built with **FastAPI**, **PostgreSQL**, **SQLAlchemy 2.x**, **Alembic**, **Redis**, and **Celery**.

## Live URLs
- **Web Console**: https://mini-cimp.onrender.com
- **API & Swagger UI**: https://mini-cimp-backend.onrender.com/docs
- **ReDoc**: https://mini-cimp-backend.onrender.com/redoc
- **Health Check**: https://mini-cimp-backend.onrender.com/api/v1/health

## Demo

![Mini CIMP Usage Demo](docs/assets/demo.gif)

[Watch Full HD Demo Video (MP4)](docs/assets/demo.mp4)

## Features
- **REST Control Plane**: Provision, list, inspect, start, stop, restart, and terminate simulated VM instances (`202 Accepted` async pattern).
- **Controlled Lifecycle**: Explicit `InstanceStateMachine` with optimistic locking (`version` column) to prevent conflicting transitions.
- **Async Provisioning Engine**: Celery + Redis workers executing `ComputeProvider` (`MockComputeProvider`) independently of FastAPI.
- **Reliability & Security**: JWT & `X-API-Key` authentication, per-user resource quotas, Redis rate limiting, `Idempotency-Key` replay/conflict detection, exponential backoff retries, and audit logging.
- **Observability**: Structured JSON logs with `X-Request-ID`, `/api/v1/health`, `/api/v1/ready`, and Prometheus `/metrics`.

## Quick Start

```bash
cp backend/.env.example backend/.env
docker compose up --build -d
docker compose exec api alembic upgrade head
```

- Web Console (Vite React): `http://localhost:8000/` (or `cd frontend && npm run dev` at `http://localhost:5173/`)
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Prometheus Metrics: `http://localhost:8000/metrics`

## Project Layout
- `backend/` — FastAPI control plane (`app/`), Alembic (`migrations/`), tests (`tests/`), `Dockerfile`, and `requirements.txt`
- `frontend/` — Vite + React JS dashboard UI (builds into `backend/app/static/`)
- `docs/` — Architecture and operational documentation

## Documentation
- [Architecture](docs/architecture.md)
- [Database Design](docs/database-design.md)
- [API Specification](docs/api-specification.md)
- [Instance Lifecycle](docs/lifecycle-design.md)
- [Provisioning Flow](docs/provisioning-flow.md)
- [Failure Handling](docs/failure-handling.md)
- [Deployment Guide](docs/deployment.md)
- [Performance Report](docs/performance-report.md)

## Development & Testing

```bash
# Run backend unit & API tests
cd backend && pytest -v

# Run frontend dev server (proxies /api -> http://127.0.0.1:8000)
cd frontend && npm run dev

# Build frontend static bundle into frontend/dist (for standalone static hosting)
cd frontend && npm run build

# Build frontend into backend/app/static (for same-origin serving by FastAPI)
cd frontend && npm run build:backend

# Run Locust load tests (against running stack)
locust -f backend/locust/locustfile.py --headless -u 50 -r 5 -t 1m --host http://localhost:8000
```
