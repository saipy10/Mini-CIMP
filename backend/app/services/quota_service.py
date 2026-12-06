import uuid

from fastapi import HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.enums import InstanceStatus
from app.models.instance import Instance
from app.models.plan import Plan
from app.schemas.plan import AccountUsageResponse


class QuotaService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.settings = get_settings()

    def get_usage(self, user_id: uuid.UUID) -> AccountUsageResponse:
        stmt = (
            select(
                func.count(Instance.id),
                func.coalesce(func.sum(Plan.vcpu), 0),
                func.coalesce(func.sum(Plan.ram_gb), 0),
            )
            .join(Plan, Instance.plan_id == Plan.id)
            .where(
                Instance.user_id == user_id,
                Instance.status != InstanceStatus.TERMINATED,
            )
        )
        row = self.db.execute(stmt).one()
        return AccountUsageResponse(
            instance_count=int(row[0]),
            max_instances=self.settings.MAX_INSTANCES_PER_USER,
            total_vcpu=int(row[1]),
            max_vcpu=self.settings.MAX_VCPU_PER_USER,
            total_ram_gb=int(row[2]),
            max_ram_gb=self.settings.MAX_RAM_GB_PER_USER,
        )

    def check_quota(self, user_id: uuid.UUID, requested_plan: Plan) -> None:
        usage = self.get_usage(user_id)
        if usage.instance_count + 1 > usage.max_instances:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"Instance quota exceeded (max {usage.max_instances})",
            )
        if usage.total_vcpu + requested_plan.vcpu > usage.max_vcpu:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"vCPU quota exceeded (max {usage.max_vcpu})",
            )
        if usage.total_ram_gb + requested_plan.ram_gb > usage.max_ram_gb:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"RAM quota exceeded (max {usage.max_ram_gb} GB)",
            )
