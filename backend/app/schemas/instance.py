import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.models.enums import InstanceStatus


class InstanceCreateRequest(BaseModel):
    name: str = Field(min_length=1, max_length=128)
    region: str = Field(min_length=2, max_length=64)
    plan: str = Field(min_length=1, max_length=64)
    image: str = Field(min_length=1, max_length=128)


class InstanceResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    plan_id: uuid.UUID
    name: str
    region: str
    image: str
    status: InstanceStatus
    provider_id: str | None = None
    ip_address: str | None = None
    version: int
    created_at: datetime
    updated_at: datetime


class InstanceActionResponse(BaseModel):
    instance_id: uuid.UUID
    job_id: uuid.UUID
    status: InstanceStatus
    message: str
