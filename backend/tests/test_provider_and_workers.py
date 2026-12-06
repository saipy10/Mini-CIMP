import uuid
from unittest.mock import MagicMock, patch

import pytest

from app.models.enums import InstanceStatus, JobOperation, JobStatus
from app.models.instance import Instance
from app.models.job import Job
from app.models.plan import Plan
from app.providers.base import ProviderError, ProvisionConfig
from app.providers.mock import MockComputeProvider
from app.workers.tasks import _execute_lifecycle, _execute_provision


def test_mock_provider_create_and_lifecycle() -> None:
    provider = MockComputeProvider(delay_seconds=0.0, failure_rate=0.0)
    config = ProvisionConfig(
        instance_id=str(uuid.uuid4()),
        name="web-1",
        region="ap-south",
        image="ubuntu-24.04",
        vcpu=2,
        ram_gb=4,
        disk_gb=50,
    )
    result = provider.create_instance(config)
    assert result.provider_id.startswith("mock-")
    assert result.ip_address.startswith("10.0.")

    provider.start_instance(result.provider_id)
    provider.stop_instance(result.provider_id)
    provider.restart_instance(result.provider_id)
    provider.delete_instance(result.provider_id)


def test_mock_provider_failure_injection() -> None:
    provider = MockComputeProvider(delay_seconds=0.0, failure_rate=1.0)
    config = ProvisionConfig(
        instance_id=str(uuid.uuid4()),
        name="fail-1",
        region="ap-south",
        image="ubuntu-24.04",
        vcpu=1,
        ram_gb=1,
        disk_gb=20,
    )
    with pytest.raises(ProviderError):
        provider.create_instance(config)


def test_execute_provision_success() -> None:
    instance_id = uuid.uuid4()
    job_id = uuid.uuid4()
    plan_id = uuid.uuid4()

    instance = Instance(
        id=instance_id,
        user_id=uuid.uuid4(),
        plan_id=plan_id,
        name="vm-1",
        region="us-east",
        image="ubuntu-24.04",
        status=InstanceStatus.PENDING,
        version=1,
    )
    job = Job(
        id=job_id,
        instance_id=instance_id,
        operation=JobOperation.PROVISION,
        status=JobStatus.QUEUED,
    )
    plan = Plan(id=plan_id, name="standard-2", vcpu=2, ram_gb=4, disk_gb=50, price_per_hour=0.05)

    db = MagicMock()
    with (
        patch("app.workers.tasks.InstanceRepository") as mock_inst_repo_cls,
        patch("app.workers.tasks.JobRepository") as mock_job_repo_cls,
        patch("app.workers.tasks.PlanRepository") as mock_plan_repo_cls,
    ):
        inst_repo = mock_inst_repo_cls.return_value
        inst_repo.get_by_id.return_value = instance
        mock_job_repo_cls.return_value.get_by_id.return_value = job
        mock_plan_repo_cls.return_value.get_by_id.return_value = plan

        provider = MockComputeProvider(delay_seconds=0.0, failure_rate=0.0)
        _execute_provision(db, instance_id, job_id, provider)

        assert job.status == JobStatus.COMPLETED
        assert job.completed_at is not None
        assert inst_repo.transition_status.call_count == 2


def test_execute_provision_failure_marks_failed() -> None:
    instance_id = uuid.uuid4()
    job_id = uuid.uuid4()
    plan_id = uuid.uuid4()

    instance = Instance(
        id=instance_id,
        user_id=uuid.uuid4(),
        plan_id=plan_id,
        name="vm-fail",
        region="us-east",
        image="ubuntu-24.04",
        status=InstanceStatus.PENDING,
        version=1,
    )
    job = Job(
        id=job_id,
        instance_id=instance_id,
        operation=JobOperation.PROVISION,
        status=JobStatus.QUEUED,
    )
    plan = Plan(id=plan_id, name="standard-2", vcpu=2, ram_gb=4, disk_gb=50, price_per_hour=0.05)

    db = MagicMock()
    with (
        patch("app.workers.tasks.InstanceRepository") as mock_inst_repo_cls,
        patch("app.workers.tasks.JobRepository") as mock_job_repo_cls,
        patch("app.workers.tasks.PlanRepository") as mock_plan_repo_cls,
    ):
        inst_repo = mock_inst_repo_cls.return_value
        inst_repo.get_by_id.return_value = instance
        mock_job_repo_cls.return_value.get_by_id.return_value = job
        mock_plan_repo_cls.return_value.get_by_id.return_value = plan

        provider = MockComputeProvider(delay_seconds=0.0, failure_rate=1.0)
        with pytest.raises(ProviderError):
            _execute_provision(db, instance_id, job_id, provider)

        assert job.status == JobStatus.FAILED
        assert job.error_message is not None
        inst_repo.transition_status.assert_any_call(instance, InstanceStatus.FAILED)


def test_execute_lifecycle_restart() -> None:
    instance_id = uuid.uuid4()
    job_id = uuid.uuid4()
    instance = Instance(
        id=instance_id,
        user_id=uuid.uuid4(),
        plan_id=uuid.uuid4(),
        name="vm-restart",
        region="us-east",
        image="ubuntu-24.04",
        status=InstanceStatus.STOPPING,
        provider_id="mock-abc123",
        version=2,
    )
    job = Job(
        id=job_id,
        instance_id=instance_id,
        operation=JobOperation.RESTART,
        status=JobStatus.QUEUED,
    )
    db = MagicMock()
    with (
        patch("app.workers.tasks.InstanceRepository") as mock_inst_repo_cls,
        patch("app.workers.tasks.JobRepository") as mock_job_repo_cls,
    ):
        inst_repo = mock_inst_repo_cls.return_value
        inst_repo.get_by_id.return_value = instance
        mock_job_repo_cls.return_value.get_by_id.return_value = job

        provider = MockComputeProvider(delay_seconds=0.0, failure_rate=0.0)
        _execute_lifecycle(db, instance_id, job_id, "restart", InstanceStatus.RUNNING, provider)

        assert job.status == JobStatus.COMPLETED
        assert inst_repo.transition_status.call_count == 3
