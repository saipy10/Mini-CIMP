# Mini CIMP Architecture

## Overview
Mini CIMP is a **modular monolithic** cloud control plane that exposes REST APIs to provision, manage, monitor, and terminate simulated virtual machine instances.

## System Layers
1. **API Layer (`app/api/`)**: FastAPI routers, Pydantic v2 validation, JWT/API-key authentication, rate limiting, and OpenAPI documentation.
2. **Service Layer (`app/services/`)**: Orchestrates business logic, enforces instance lifecycle transitions, checks user quotas, and manages idempotency.
3. **Repository Layer (`app/repositories/`)**: Encapsulates SQLAlchemy 2.x queries and transactions against PostgreSQL.
4. **Infrastructure & Provider Layer (`app/providers/`, `app/workers/`)**:
   - `ComputeProvider` ABC decouples control-plane logic from the underlying compute backend.
   - `MockComputeProvider` simulates provisioning, start, stop, restart, and termination with configurable delays and failure injection.
   - Celery + Redis execute asynchronous provisioning and lifecycle jobs independently of FastAPI.

## Asynchronous Provisioning Flow
1. Client sends `POST /api/v1/instances` (optionally with `Idempotency-Key`).
2. FastAPI validates the request, checks quotas, creates an `Instance` (`PENDING`) and `Job` (`QUEUED`) in PostgreSQL, and enqueues a Celery task.
3. FastAPI returns `202 Accepted` with the instance and job IDs.
4. Celery worker picks up the task, transitions `Instance` to `PROVISIONING`, invokes `MockComputeProvider`, and updates `Instance` to `RUNNING` (or `FAILED` on error) and `Job` to `COMPLETED` (or `FAILED`).
