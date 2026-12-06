import uuid

from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.lifecycle import InstanceStateMachine
from app.models.enums import InstanceStatus
from app.models.instance import Instance


class OptimisticLockError(RuntimeError):
    """Raised when a concurrent modification conflicts on instance version."""


class InstanceRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, instance_id: uuid.UUID) -> Instance | None:
        return self.db.get(Instance, instance_id)

    def list_by_user(
        self,
        user_id: uuid.UUID,
        limit: int = 20,
        offset: int = 0,
        status: InstanceStatus | None = None,
        region: str | None = None,
    ) -> list[Instance]:
        stmt = select(Instance).where(Instance.user_id == user_id)
        if status is not None:
            stmt = stmt.where(Instance.status == status)
        if region is not None:
            stmt = stmt.where(Instance.region == region)
        stmt = stmt.order_by(Instance.created_at.desc()).limit(limit).offset(offset)
        return list(self.db.scalars(stmt).all())

    def create(self, instance: Instance) -> Instance:
        self.db.add(instance)
        self.db.flush()
        return instance

    def transition_status(
        self,
        instance: Instance,
        target_status: InstanceStatus,
        provider_id: str | None = None,
        ip_address: str | None = None,
    ) -> Instance:
        InstanceStateMachine.validate_transition(instance.status, target_status)

        values: dict[str, object] = {
            "status": target_status,
            "version": instance.version + 1,
        }
        if provider_id is not None:
            values["provider_id"] = provider_id
        if ip_address is not None:
            values["ip_address"] = ip_address

        stmt = (
            update(Instance)
            .where(Instance.id == instance.id, Instance.version == instance.version)
            .values(**values)
        )
        result = self.db.execute(stmt)
        if result.rowcount == 0:
            raise OptimisticLockError(
                f"Concurrent update detected for instance {instance.id} "
                f"(version {instance.version})"
            )
        self.db.refresh(instance)
        return instance
