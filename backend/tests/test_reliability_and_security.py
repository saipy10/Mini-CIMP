import json
import uuid
from datetime import UTC, datetime, timedelta
from unittest.mock import MagicMock, patch

import pytest
from fastapi import HTTPException

from app.core.rate_limit import check_rate_limit
from app.models.audit import IdempotencyRecord
from app.models.job import Job
from app.models.plan import Plan
from app.models.user import User
from app.providers.base import ProviderError
from app.services.idempotency_service import IdempotencyService
from app.services.quota_service import QuotaService
from app.workers.tasks import _handle_task_retry


def test_idempotency_replay_and_conflict() -> None:
    user_id = uuid.uuid4()
    db = MagicMock()
    service = IdempotencyService(db)
    req_hash = service.compute_request_hash("POST", "/api/v1/instances", {"name": "vm-1"})

    record = IdempotencyRecord(
        user_id=user_id,
        idempotency_key="key-123",
        request_hash=req_hash,
        response_status=202,
        response_body=json.dumps({"instance_id": "abc", "status": "PENDING"}),
        expires_at=datetime.now(UTC) + timedelta(hours=1),
    )
    service.repo = MagicMock()
    service.repo.get.return_value = record

    # Matching hash -> replays cached response
    cached = service.check_or_none(user_id, "key-123", req_hash)
    assert cached == (202, {"instance_id": "abc", "status": "PENDING"})

    # Different hash -> 409 Conflict
    with pytest.raises(HTTPException) as exc_info:
        service.check_or_none(user_id, "key-123", "different-hash")
    assert exc_info.value.status_code == 409


def test_quota_exceeded_raises_403() -> None:
    db = MagicMock()
    service = QuotaService(db)
    # Simulate user already having 5 instances (max is 5)
    db.execute.return_value.one.return_value = (5, 8, 16)
    plan = Plan(
        id=uuid.uuid4(),
        name="standard-2",
        vcpu=2,
        ram_gb=4,
        disk_gb=50,
        price_per_hour=0.05,
    )

    with pytest.raises(HTTPException) as exc_info:
        service.check_quota(uuid.uuid4(), plan)
    assert exc_info.value.status_code == 403
    assert "Instance quota exceeded" in exc_info.value.detail


def test_rate_limit_exceeded_raises_429() -> None:
    user = User(id=uuid.uuid4(), email="a@b.com", hashed_password="x")
    mock_redis = MagicMock()
    mock_redis.incr.return_value = 101  # default max is 100

    with patch("app.core.rate_limit.get_redis_client", return_value=mock_redis):
        with pytest.raises(HTTPException) as exc_info:
            check_rate_limit(current_user=user)
        assert exc_info.value.status_code == 429


def test_worker_retry_exponential_backoff() -> None:
    job_id = uuid.uuid4()
    job = Job(
        id=job_id,
        instance_id=uuid.uuid4(),
        operation="PROVISION",
        status="QUEUED",
        retry_count=0,
    )
    db = MagicMock()
    task = MagicMock()
    task.request.retries = 2
    task.retry.side_effect = RuntimeError("retried")

    with patch("app.workers.tasks.JobRepository") as mock_job_repo_cls:
        mock_job_repo_cls.return_value.get_by_id.return_value = job
        with pytest.raises(RuntimeError, match="retried"):
            _handle_task_retry(task, db, job_id, ProviderError("boom"))

        assert job.retry_count == 1
        assert job.error_message == "boom"
        task.retry.assert_called_once()
        assert task.retry.call_args.kwargs["countdown"] == 4
