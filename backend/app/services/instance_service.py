import logging
import threading
import uuid

from fastapi import HTTPException, status
from kombu.exceptions import KombuError
from redis.exceptions import RedisError
from sqlalchemy.orm import Session

from app.core.lifecycle import InvalidStateTransitionError
from app.models.audit import AuditLog
from app.models.enums import InstanceStatus, JobOperation, JobStatus
from app.models.instance import Instance
from app.models.job import Job
from app.models.user import User
from app.repositories.audit_repository import AuditLogRepository
from app.repositories.instance_repository import InstanceRepository, OptimisticLockError
from app.repositories.job_repository import JobRepository
from app.repositories.plan_repository import PlanRepository
from app.schemas.instance import InstanceCreateRequest
from app.services.quota_service import QuotaService
from app.workers.tasks import (
    delete_instance_task,
    provision_instance_task,
    restart_instance_task,
    start_instance_task,
    stop_instance_task,
)

logger = logging.getLogger(__name__)

_OPERATION_TASK_MAP = {
    JobOperation.START: start_instance_task,
    JobOperation.STOP: stop_instance_task,
    JobOperation.RESTART: restart_instance_task,
    JobOperation.TERMINATE: delete_instance_task,
}


class InstanceService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.instance_repo = InstanceRepository(db)
        self.plan_repo = PlanRepository(db)
        self.job_repo = JobRepository(db)
        self.audit_repo = AuditLogRepository(db)
        self.quota_service = QuotaService(db)

    def create_instance(
        self, user: User, payload: InstanceCreateRequest
    ) -> tuple[Instance, Job]:
        plan = self.plan_repo.get_by_name(payload.plan)
        if plan is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"Plan '{payload.plan}' not found",
            )

        self.quota_service.check_quota(user.id, plan)

        instance = Instance(
            user_id=user.id,
            plan_id=plan.id,
            name=payload.name,
            region=payload.region,
            image=payload.image,
            status=InstanceStatus.PENDING,
        )
        self.instance_repo.create(instance)

        job = Job(
            instance_id=instance.id,
            operation=JobOperation.PROVISION,
            status=JobStatus.QUEUED,
        )
        self.job_repo.create(job)
        self.audit_repo.create(
            AuditLog(
                user_id=user.id,
                instance_id=instance.id,
                action="instance.create",
                success=True,
                details=f"plan={plan.name}, region={payload.region}",
            )
        )
        self.db.commit()
        self.db.refresh(instance)
        self.db.refresh(job)
        self._dispatch_task(provision_instance_task, instance.id, job.id)
        return instance, job

    def list_instances(
        self,
        user: User,
        limit: int = 20,
        offset: int = 0,
        status_filter: InstanceStatus | None = None,
        region: str | None = None,
    ) -> list[Instance]:
        return self.instance_repo.list_by_user(
            user_id=user.id,
            limit=limit,
            offset=offset,
            status=status_filter,
            region=region,
        )

    def get_instance(self, user: User, instance_id: uuid.UUID) -> Instance:
        instance = self.instance_repo.get_by_id(instance_id)
        if instance is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Instance not found",
            )
        if instance.user_id != user.id:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Access denied",
            )
        return instance

    def request_lifecycle_action(
        self,
        user: User,
        instance_id: uuid.UUID,
        target_status: InstanceStatus,
        operation: JobOperation,
    ) -> tuple[Instance, Job]:
        instance = self.get_instance(user, instance_id)
        try:
            self.instance_repo.transition_status(instance, target_status)
        except InvalidStateTransitionError as exc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=str(exc),
            ) from exc
        except OptimisticLockError as exc:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail=str(exc),
            ) from exc

        job = Job(
            instance_id=instance.id,
            operation=operation,
            status=JobStatus.QUEUED,
        )
        self.job_repo.create(job)
        self.audit_repo.create(
            AuditLog(
                user_id=user.id,
                instance_id=instance.id,
                action=f"instance.{operation.value.lower()}",
                success=True,
                details=f"target_status={target_status.value}",
            )
        )
        self.db.commit()
        self.db.refresh(instance)
        self.db.refresh(job)
        task = _OPERATION_TASK_MAP[operation]
        self._dispatch_task(task, instance.id, job.id)
        return instance, job

    def _dispatch_task(self, task, instance_id: uuid.UUID, job_id: uuid.UUID) -> None:
        """Dispatch lifecycle task to Celery, falling back to an async thread if broker is down."""
        args = (str(instance_id), str(job_id))
        try:
            task.delay(*args)
        except (KombuError, RedisError, ConnectionError, OSError) as exc:
            logger.warning(
                "Celery broker unavailable (%s); running %s in background thread",
                exc,
                getattr(task, "name", "task"),
            )
            thread = threading.Thread(
                target=task.apply,
                kwargs={"args": args},
                daemon=True,
            )
            thread.start()

    # end request_lifecycle_action
