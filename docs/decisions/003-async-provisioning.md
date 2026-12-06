# ADR 003: Asynchronous Provisioning with Redis and Celery

## Decision
Use **Redis** as the message broker and **Celery** for background task execution.

## Rationale
- Cloud infrastructure provisioning is inherently asynchronous and long-running; HTTP requests must return `202 Accepted` immediately rather than blocking.
- Celery provides battle-tested retry mechanisms, exponential backoff, task routing, and dead-letter handling.
- Redis also serves as a fast distributed store for rate limiting and idempotency locks.
