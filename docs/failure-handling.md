# Mini CIMP Failure Handling & Reliability

## 1. Duplicate Requests (Idempotency)
- Clients pass `Idempotency-Key` on `POST /api/v1/instances`.
- Responses are stored in `idempotency_records` with a 24-hour TTL (`IDEMPOTENCY_TTL_HOURS`) and SHA-256 request fingerprinting.

## 2. Concurrent Lifecycle Operations
- Every `Instance` carries an integer `version` column.
- `InstanceRepository.transition_status()` executes a conditional `UPDATE ... WHERE id = :id AND version = :version`.
- If `rowcount == 0`, `OptimisticLockError` is raised and mapped to HTTP `409 Conflict`.

## 3. Worker & Provider Failures
- `MockComputeProvider` raises `ProviderError` on simulated failures.
- `_execute_provision` and `_execute_lifecycle` transition the `Instance` and `Job` to `FAILED` and record `error_message` and `completed_at`.
- Celery tasks catch `ProviderError`, increment `job.retry_count`, and retry with exponential backoff (`countdown = 2 ** retries`, up to `max_retries=3`).

## 4. Database & Redis Outages
- **PostgreSQL outage**: `GET /api/v1/ready` returns `503 Service Unavailable`; `InstanceService.create_instance` aborts before dispatching any Celery task so no orphaned jobs are queued.
- **Redis outage**: `check_rate_limit` fails open on `redis.RedisError` so core control-plane reads/writes remain available; `GET /api/v1/ready` reports `"redis": "degraded"`.
