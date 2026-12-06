# AGENTS.md — Mini CIMP Engineering Guidelines

## Project Overview
Mini CIMP is a Mini Cloud Infrastructure Management Platform (modular monolith) built with Python 3.12+, FastAPI, PostgreSQL, SQLAlchemy 2.x, Alembic, Redis, and Celery.

## Architecture Rules
1. **Modular Monolith**: Single deployable codebase with strict layer separation:
   - `app/api/` — FastAPI routers, request/response schemas, auth dependencies.
   - `app/services/` — Business logic, orchestration, idempotency, quota checks.
   - `app/repositories/` — SQLAlchemy 2.x data access (PostgreSQL is the source of truth).
   - `app/models/` — SQLAlchemy ORM models.
   - `app/schemas/` — Pydantic v2 schemas.
   - `app/providers/` — `ComputeProvider` ABC and `MockComputeProvider`.
   - `app/workers/` — Celery tasks (independent of FastAPI).
   - `app/core/` — Config, security (JWT/bcrypt), logging, exceptions.
2. **No Cross-Layer Violations**:
   - API routers must not query SQLAlchemy directly; they call services.
   - Providers must not import FastAPI.
   - Workers use services/repositories and providers, never FastAPI.
3. **Controlled Lifecycle**: All instance state changes must pass through the `InstanceState` state machine.
4. **Security**: Never commit secrets or credentials. Use environment variables via `pydantic-settings`.

## Development Workflow
- **One phase at a time**: Complete, test, and report each phase before starting the next.
- **Inspect before modifying**: Always read existing files before editing.
- **Test-driven**: Write unit/integration tests alongside implementation.

## Commands
- Lint: `ruff check .`
- Format: `ruff format --check .`
- Test: `pytest`
- Migrations: `alembic upgrade head`
- Local stack: `docker compose up --build`
