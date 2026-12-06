# Mini CIMP API Specification

## Conventions
- Base path: `/api/v1`
- Authentication: Bearer JWT (`Authorization: Bearer <token>`) or API Key (`X-API-Key: <key>`)
- Idempotency: `Idempotency-Key: <unique-key>` header on mutating endpoints
- Pagination: `?limit=20&offset=0`
- Error format: `{ "detail": "...", "code": "..." }`

## Endpoints

### Health
- `GET /api/v1/health` — Liveness probe
- `GET /api/v1/ready` — Readiness probe (checks PostgreSQL & Redis)

### Authentication
- `POST /api/v1/auth/register` — Register a new user
- `POST /api/v1/auth/login` — Authenticate and receive JWT access token
- `POST /api/v1/auth/api-keys` — Create an API key

### Instances
- `POST /api/v1/instances` — Provision a new instance (`202 Accepted`)
- `GET /api/v1/instances` — List user's instances (paginated, filterable, sortable)
- `GET /api/v1/instances/{id}` — Get instance details
- `POST /api/v1/instances/{id}/start` — Start a stopped instance (`202 Accepted`)
- `POST /api/v1/instances/{id}/stop` — Stop a running instance (`202 Accepted`)
- `POST /api/v1/instances/{id}/restart` — Restart a running instance (`202 Accepted`)
- `DELETE /api/v1/instances/{id}` — Terminate an instance (`202 Accepted`)

### Plans, Jobs & Account
- `GET /api/v1/plans` — List available compute plans
- `GET /api/v1/jobs/{id}` — Get asynchronous job status
- `GET /api/v1/account/usage` — Get current user's resource usage vs. quota
