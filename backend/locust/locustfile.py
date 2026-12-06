import uuid

from locust import HttpUser, between, task


class MiniCIMPUser(HttpUser):
    """Simulates a cloud control-plane client exercising core API endpoints."""

    wait_time = between(0.5, 2.0)
    token: str | None = None
    instance_ids: list[str]
    job_ids: list[str]

    def on_start(self) -> None:
        self.instance_ids = []
        self.job_ids = []
        email = f"loadtest-{uuid.uuid4().hex[:8]}@minicimp.dev"
        password = "LoadTestPassword123!"

        self.client.post(
            "/api/v1/auth/register",
            json={"email": email, "password": password},
            name="/api/v1/auth/register",
        )
        resp = self.client.post(
            "/api/v1/auth/login",
            json={"email": email, "password": password},
            name="/api/v1/auth/login",
        )
        if resp.status_code == 200:
            self.token = resp.json().get("access_token")

    @property
    def auth_headers(self) -> dict[str, str]:
        if not self.token:
            return {}
        return {"Authorization": f"Bearer {self.token}"}

    @task(3)
    def list_instances(self) -> None:
        self.client.get(
            "/api/v1/instances",
            headers=self.auth_headers,
            name="/api/v1/instances [GET]",
        )

    @task(2)
    def list_plans(self) -> None:
        self.client.get("/api/v1/plans", name="/api/v1/plans")

    @task(1)
    def create_instance(self) -> None:
        headers = {
            **self.auth_headers,
            "Idempotency-Key": str(uuid.uuid4()),
        }
        resp = self.client.post(
            "/api/v1/instances",
            headers=headers,
            json={
                "name": f"locust-vm-{uuid.uuid4().hex[:6]}",
                "region": "ap-south",
                "plan": "standard-2",
                "image": "ubuntu-24.04",
            },
            name="/api/v1/instances [POST]",
        )
        if resp.status_code == 202:
            data = resp.json()
            self.instance_ids.append(data["instance_id"])
            self.job_ids.append(data["job_id"])

    @task(2)
    def get_instance_detail(self) -> None:
        if not self.instance_ids:
            return
        instance_id = self.instance_ids[-1]
        self.client.get(
            f"/api/v1/instances/{instance_id}",
            headers=self.auth_headers,
            name="/api/v1/instances/{id}",
        )

    @task(2)
    def get_job_status(self) -> None:
        if not self.job_ids:
            return
        job_id = self.job_ids[-1]
        self.client.get(
            f"/api/v1/jobs/{job_id}",
            headers=self.auth_headers,
            name="/api/v1/jobs/{id}",
        )
