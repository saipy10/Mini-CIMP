import uuid
from decimal import Decimal

from pydantic import BaseModel, ConfigDict


class PlanResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    name: str
    vcpu: int
    ram_gb: int
    disk_gb: int
    price_per_hour: Decimal


class AccountUsageResponse(BaseModel):
    instance_count: int
    max_instances: int
    total_vcpu: int
    max_vcpu: int
    total_ram_gb: int
    max_ram_gb: int
