from abc import ABC, abstractmethod
from dataclasses import dataclass


@dataclass(frozen=True)
class ProvisionConfig:
    instance_id: str
    name: str
    region: str
    image: str
    vcpu: int
    ram_gb: int
    disk_gb: int


@dataclass(frozen=True)
class ProvisionResult:
    provider_id: str
    ip_address: str


class ProviderError(RuntimeError):
    """Raised when an infrastructure provider operation fails."""


class ComputeProvider(ABC):
    """Abstract interface for compute infrastructure providers (independent of FastAPI)."""

    @abstractmethod
    def create_instance(self, config: ProvisionConfig) -> ProvisionResult:
        """Provision a new compute instance."""

    @abstractmethod
    def start_instance(self, provider_id: str) -> None:
        """Start a stopped compute instance."""

    @abstractmethod
    def stop_instance(self, provider_id: str) -> None:
        """Stop a running compute instance."""

    @abstractmethod
    def restart_instance(self, provider_id: str) -> None:
        """Restart a running compute instance."""

    @abstractmethod
    def delete_instance(self, provider_id: str) -> None:
        """Terminate and delete a compute instance."""
