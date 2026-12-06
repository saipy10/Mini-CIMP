# Mini CIMP Provisioning Flow

## Overview
All compute operations (`create`, `start`, `stop`, `restart`, `terminate`) are executed asynchronously so HTTP clients never block on infrastructure latency.

## Step-by-Step Flow (`POST /api/v1/instances`)
1. **Authentication & Rate Limiting**: `get_current_user` validates JWT or `X-API-Key`; `check_rate_limit` enforces per-user Redis window limits.
2. **Idempotency Check**: If `Idempotency-Key` is provided, `IdempotencyService` hashes `(method, path, body)` and checks `idempotency_records`.
   - Matching key + hash → returns cached `202` response immediately.
   - Matching key + different hash → returns `409 Conflict`.
3. **Quota Validation**: `QuotaService` verifies active instances, vCPU, and RAM do not exceed user limits (`403 Forbidden` if exceeded).
4. **Persistence**: `InstanceService` creates an `Instance` (`PENDING`), a `Job` (`QUEUED`), and an `AuditLog` entry inside a single PostgreSQL transaction.
5. **Dispatch & Response**: After `db.commit()`, `provision_instance_task.delay(instance_id, job_id)` is enqueued to Redis, and FastAPI returns `202 Accepted`.
6. **Worker Execution**:
   - Celery worker transitions `Instance` to `PROVISIONING` and `Job` to `RUNNING`.
   - `MockComputeProvider.create_instance()` allocates a `provider_id` and `ip_address`.
   - Worker transitions `Instance` to `RUNNING` and `Job` to `COMPLETED`.
