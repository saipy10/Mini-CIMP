import random
import time
import uuid

from app.providers.base import (
    ComputeProvider,
    ProviderError,
    ProvisionConfig,
    ProvisionResult,
)


class MockComputeProvider(ComputeProvider):
    """Simulated compute provider with configurable latency and failure injection."""

    def __init__(self, delay_seconds: float = 0.05, failure_rate: float = 0.0) -> None:
        self.delay_seconds = delay_seconds
        self.failure_rate = failure_rate

    def _simulate(self, operation: str) -> None:
        if self.delay_seconds > 0:
            time.sleep(self.delay_seconds)
        if self.failure_rate > 0 and random.random() < self.failure_rate:
            raise ProviderError(f"Simulated provider failure during {operation}")

    def create_instance(self, config: ProvisionConfig) -> ProvisionResult:
        self._simulate("create_instance")
        provider_id = f"mock-{uuid.uuid4().hex[:12]}"
        ip_address = f"10.0.{random.randint(1, 254)}.{random.randint(2, 254)}"
        return ProvisionResult(provider_id=provider_id, ip_address=ip_address)

    def start_instance(self, provider_id: str) -> None:
        self._simulate("start_instance")

    def stop_instance(self, provider_id: str) -> None:
        self._simulate("stop_instance")

    def restart_instance(self, provider_id: str) -> None:
        self._simulate("restart_instance")

    def delete_instance(self, provider_id: str) -> None:
        self._simulate("delete_instance")
