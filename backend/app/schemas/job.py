import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.models.enums import JobOperation, JobStatus


class JobResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    instance_id: uuid.UUID
    operation: JobOperation
    status: JobStatus
    retry_count: int
    error_message: str | None = None
    created_at: datetime
    completed_at: datetime | None = None
