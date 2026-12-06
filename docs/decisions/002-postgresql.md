# ADR 002: PostgreSQL over SQLite

## Decision
Use **PostgreSQL** as the primary database and source of truth.

## Rationale
- Full ACID compliance with row-level locking and optimistic concurrency control (`version` column) needed for concurrent instance lifecycle operations.
- Native `UUID` column types, JSONB support for audit logs/idempotency payloads, and robust connection pooling.
- SQLite lacks concurrent write scalability and multi-process locking required when FastAPI and Celery workers access the database simultaneously.
