# Mini CIMP Database Design

## Source of Truth
PostgreSQL is the single source of truth for all control-plane state, using UUID primary keys, foreign key constraints, and optimistic locking (`version` column on `instances`).

## Core Entities

| Model | Purpose | Key Fields |
| :--- | :--- | :--- |
| `User` | Platform users | `id`, `email`, `hashed_password`, `role`, `is_active`, `created_at` |
| `APIKey` | Programmatic API credentials | `id`, `user_id`, `key_hash`, `name`, `is_active`, `created_at` |
| `Plan` | Compute resource configurations | `id`, `name`, `vcpu`, `ram_gb`, `disk_gb`, `price_per_hour` |
| `Instance` | Virtual machine instances | `id`, `user_id`, `plan_id`, `name`, `region`, `image`, `status`, `provider_id`, `ip_address`, `version`, `created_at`, `updated_at` |
| `Job` | Asynchronous operations | `id`, `instance_id`, `operation`, `status`, `retry_count`, `error_message`, `created_at`, `completed_at` |
| `InstanceMetric` | Resource usage snapshots | `id`, `instance_id`, `cpu_usage`, `memory_usage`, `recorded_at` |
| `AuditLog` | Infrastructure activity log | `id`, `user_id`, `instance_id`, `action`, `success`, `details`, `created_at` |
| `IdempotencyRecord` | Duplicate request protection | `id`, `user_id`, `idempotency_key`, `request_hash`, `response_status`, `response_body`, `expires_at` |

## Relationships
- `User` 1:N `APIKey`
- `User` 1:N `Instance`
- `Plan` 1:N `Instance`
- `Instance` 1:N `Job`
- `Instance` 1:N `InstanceMetric`
- `User` 1:N `AuditLog`
