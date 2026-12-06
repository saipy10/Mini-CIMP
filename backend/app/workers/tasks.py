import uuid
from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.core.database import SessionLocal
from app.models.enums import InstanceStatus, JobStatus
from app.models.instance import Instance
from app.models.job import Job
from app.providers.base import ComputeProvider, ProviderError, ProvisionConfig
from app.providers.mock import MockComputeProvider
from app.repositories.instance_repository import InstanceRepository
from app.repositories.job_repository import JobRepository
from app.repositories.plan_repository import PlanRepository
from app.workers.celery_app import celery_app


def get_provider() -> ComputeProvider:
    """Return the configured compute provider (independent of FastAPI)."""
    return MockComputeProvider(delay_seconds=0.05, failure_rate=0.0)


def _execute_provision(db: Session, instance_id: uuid.UUID, job_id: uuid.UUID, provider: ComputeProvider) -> None:
    instance_repo = InstanceRepository(db)
    job_repo = JobRepository(db)
    plan_repo = PlanRepository(db)

    instance: Instance | None = instance_repo.get_by_id(instance_id)
    job: Job | None = job_repo.get_by_id(job_id)
    if instance is None or job is None:
        return

    plan = plan_repo.get_by_id(instance.plan_id)
    if plan is None:
        job.status = JobStatus.FAILED
        job.error_message = "Associated plan not found"
        job.completed_at = datetime.now(timezone.utc)
        instance_repo.transition_status(instance, InstanceStatus.FAILED)
        db.commit()
        return

    job.status = JobStatus.RUNNING
    instance_repo.transition_status(instance, InstanceStatus.PROVISIONING)
    db.commit()

    try:
        result = provider.create_instance(
            ProvisionConfig(
                instance_id=str(instance.id),
                name=instance.name,
                region=instance.region,
                image=instance.image,
                vcpu=plan.vcpu,
                ram_gb=plan.ram_gb,
                disk_gb=plan.disk_gb,
            )
        )
        instance_repo.transition_status(
            instance,
            InstanceStatus.RUNNING,
            provider_id=result.provider_id,
            ip_address=result.ip_address,
        )
        job.status = JobStatus.COMPLETED
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
    except ProviderError as exc:
        instance_repo.transition_status(instance, InstanceStatus.FAILED)
        job.status = JobStatus.FAILED
        job.error_message = str(exc)
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise


def _execute_lifecycle(
    db: Session,
    instance_id: uuid.UUID,
    job_id: uuid.UUID,
    action: str,
    target_status: InstanceStatus,
    provider: ComputeProvider,
) -> None:
    instance_repo = InstanceRepository(db)
    job_repo = JobRepository(db)

    instance = instance_repo.get_by_id(instance_id)
    job = job_repo.get_by_id(job_id)
    if instance is None or job is None:
        return

    job.status = JobStatus.RUNNING
    db.commit()

    try:
        provider_id = instance.provider_id or str(instance.id)
        if action == "start":
            provider.start_instance(provider_id)
        elif action == "stop":
            provider.stop_instance(provider_id)
        elif action == "restart":
            provider.restart_instance(provider_id)
            instance_repo.transition_status(instance, InstanceStatus.STOPPED)
            instance_repo.transition_status(instance, InstanceStatus.STARTING)
        elif action == "delete":
            provider.delete_instance(provider_id)

        instance_repo.transition_status(instance, target_status)
        job.status = JobStatus.COMPLETED
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
    except ProviderError as exc:
        instance_repo.transition_status(instance, InstanceStatus.FAILED)
        job.status = JobStatus.FAILED
        job.error_message = str(exc)
        job.completed_at = datetime.now(timezone.utc)
        db.commit()
        raise


def _handle_task_retry(task, db: Session, job_id: uuid.UUID, exc: Exception) -> None:
    """Increment retry_count and retry with exponential backoff."""
    job = JobRepository(db).get_by_id(job_id)
    if job is not None:
        job.retry_count += 1
        job.error_message = str(exc)
        db.commit()
    countdown = 2 ** task.request.retries
    raise task.retry(exc=exc, countdown=countdown)


@celery_app.task(bind=True, max_retries=3)
def provision_instance_task(self, instance_id: str, job_id: str) -> None:
    with SessionLocal() as db:
        try:
            _execute_provision(db, uuid.UUID(instance_id), uuid.UUID(job_id), get_provider())
        except ProviderError as exc:
            _handle_task_retry(self, db, uuid.UUID(job_id), exc)


@celery_app.task(bind=True, max_retries=3)
def start_instance_task(self, instance_id: str, job_id: str) -> None:
    with SessionLocal() as db:
        try:
            _execute_lifecycle(
                db,
                uuid.UUID(instance_id),
                uuid.UUID(job_id),
                "start",
                InstanceStatus.RUNNING,
                get_provider(),
            )
        except ProviderError as exc:
            _handle_task_retry(self, db, uuid.UUID(job_id), exc)


@celery_app.task(bind=True, max_retries=3)
def stop_instance_task(self, instance_id: str, job_id: str) -> None:
    with SessionLocal() as db:
        try:
            _execute_lifecycle(
                db,
                uuid.UUID(instance_id),
                uuid.UUID(job_id),
                "stop",
                InstanceStatus.STOPPED,
                get_provider(),
            )
        except ProviderError as exc:
            _handle_task_retry(self, db, uuid.UUID(job_id), exc)


@celery_app.task(bind=True, max_retries=3)
def restart_instance_task(self, instance_id: str, job_id: str) -> None:
    with SessionLocal() as db:
        try:
            _execute_lifecycle(
                db,
                uuid.UUID(instance_id),
                uuid.UUID(job_id),
                "restart",
                InstanceStatus.RUNNING,
                get_provider(),
            )
        except ProviderError as exc:
            _handle_task_retry(self, db, uuid.UUID(job_id), exc)


@celery_app.task(bind=True, max_retries=3)
def delete_instance_task(self, instance_id: str, job_id: str) -> None:
    with SessionLocal() as db:
        try:
            _execute_lifecycle(
                db,
                uuid.UUID(instance_id),
                uuid.UUID(job_id),
                "delete",
                InstanceStatus.TERMINATED,
                get_provider(),
            )
        except ProviderError as exc:
            _handle_task_retry(self, db, uuid.UUID(job_id), exc)
