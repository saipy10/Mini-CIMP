# Mini CIMP Performance Report

## Workload Configuration
Performance testing is defined in [locust/locustfile.py](file:///f:/Project/Akamai/locust/locustfile.py) and targets:
- `GET /api/v1/instances` (weight 3)
- `GET /api/v1/plans` (weight 2)
- `GET /api/v1/instances/{id}` (weight 2)
- `GET /api/v1/jobs/{id}` (weight 2)
- `POST /api/v1/instances` with `Idempotency-Key` (weight 1)

## How to Run Load Tests
1. Start the full stack:
   ```bash
   docker compose up --build -d
   docker compose exec api alembic upgrade head
   ```
2. Run Locust (headless example: 50 users, spawn rate 5/s, 1 minute):
   ```bash
   locust -f locust/locustfile.py --headless -u 50 -r 5 -t 1m --host http://localhost:8000
   ```

## Measured Results
> [!NOTE]
> Live Locust load tests against a running Docker Compose stack have **not** been executed in this local build session. Run the command above in your target environment and record the measured `Requests/sec`, `p50`, `p95`, `p99` latencies, and failure rate here.
