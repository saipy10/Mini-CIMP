import asyncio
import uuid
from datetime import UTC, datetime
from unittest.mock import MagicMock, patch

import httpx
import pytest
from fastapi import HTTPException

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.rate_limit import check_rate_limit
from app.main import app
from app.models.enums import InstanceStatus, JobOperation, UserRole
from app.models.instance import Instance
from app.models.plan import Plan
from app.models.user import User
from app.repositories.instance_repository import OptimisticLockError
from app.schemas.instance import InstanceCreateRequest
from app.services.instance_service import InstanceService


def _make_user(user_id: uuid.UUID | None = None) -> User:
    return User(
        id=user_id or uuid.uuid4(),
        email="owner@minicimp.dev",
        hashed_password="hashed",
        role=UserRole.USER,
        is_active=True,
        created_at=datetime.now(UTC),
    )


def _request(method: str, path: str, **kwargs) -> httpx.Response:
    async def _call() -> httpx.Response:
        async with httpx.AsyncClient(
            transport=httpx.ASGITransport(app=app), base_url="http://test"
        ) as client:
            return await client.request(method, path, **kwargs)

    return asyncio.run(_call())


def test_create_instance_valid_returns_202() -> None:
    user = _make_user()
    plan = Plan(
        id=uuid.uuid4(),
        name="standard-2",
        vcpu=2,
        ram_gb=4,
        disk_gb=50,
        price_per_hour=0.05,
    )
    db = MagicMock()
    db.execute.return_value.one.return_value = (0, 0, 0)

    def _refresh(obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()

    db.refresh.side_effect = _refresh

    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[check_rate_limit] = lambda: None
    try:
        with (
            patch("app.services.instance_service.PlanRepository") as mock_plan_repo,
            patch("app.services.instance_service.provision_instance_task") as mock_task,
        ):
            mock_plan_repo.return_value.get_by_name.return_value = plan
            response = _request(
                "POST",
                "/api/v1/instances",
                json={
                    "name": "prod-api",
                    "region": "ap-south",
                    "plan": "standard-2",
                    "image": "ubuntu-24.04",
                },
            )
            assert response.status_code == 202
            body = response.json()
            assert body["status"] == "PENDING"
            assert body["message"] == "Instance provisioning queued"
            mock_task.delay.assert_called_once()
    finally:
        app.dependency_overrides.clear()


def test_create_instance_invalid_plan_returns_404() -> None:
    user = _make_user()
    db = MagicMock()
    app.dependency_overrides[get_current_user] = lambda: user
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[check_rate_limit] = lambda: None
    try:
        with patch("app.services.instance_service.PlanRepository") as mock_plan_repo:
            mock_plan_repo.return_value.get_by_name.return_value = None
            response = _request(
                "POST",
                "/api/v1/instances",
                json={
                    "name": "bad-vm",
                    "region": "ap-south",
                    "plan": "nonexistent-plan",
                    "image": "ubuntu-24.04",
                },
            )
            assert response.status_code == 404
    finally:
        app.dependency_overrides.clear()


def test_access_another_users_instance_returns_403() -> None:
    requester = _make_user()
    other_owner_id = uuid.uuid4()
    instance_id = uuid.uuid4()
    instance = Instance(
        id=instance_id,
        user_id=other_owner_id,
        plan_id=uuid.uuid4(),
        name="secret-vm",
        region="us-east",
        image="ubuntu-24.04",
        status=InstanceStatus.RUNNING,
        version=1,
    )
    db = MagicMock()
    app.dependency_overrides[get_current_user] = lambda: requester
    app.dependency_overrides[get_db] = lambda: db
    app.dependency_overrides[check_rate_limit] = lambda: None
    try:
        with patch("app.services.instance_service.InstanceRepository") as mock_inst_repo:
            mock_inst_repo.return_value.get_by_id.return_value = instance
            response = _request("GET", f"/api/v1/instances/{instance_id}")
            assert response.status_code == 403
    finally:
        app.dependency_overrides.clear()


def test_simultaneous_start_stop_optimistic_lock_conflict() -> None:
    user = _make_user()
    instance_id = uuid.uuid4()
    instance = Instance(
        id=instance_id,
        user_id=user.id,
        plan_id=uuid.uuid4(),
        name="race-vm",
        region="us-east",
        image="ubuntu-24.04",
        status=InstanceStatus.STOPPED,
        version=3,
    )
    db = MagicMock()
    service = InstanceService(db)
    service.instance_repo = MagicMock()
    service.instance_repo.get_by_id.return_value = instance
    service.instance_repo.transition_status.side_effect = OptimisticLockError("version mismatch")

    with pytest.raises(HTTPException) as exc_info:
        service.request_lifecycle_action(
            user, instance_id, InstanceStatus.STARTING, JobOperation.START
        )
    assert exc_info.value.status_code == 409


def test_database_failure_during_create_does_not_dispatch_task() -> None:
    user = _make_user()
    plan = Plan(
        id=uuid.uuid4(),
        name="standard-2",
        vcpu=2,
        ram_gb=4,
        disk_gb=50,
        price_per_hour=0.05,
    )
    db = MagicMock()
    db.execute.return_value.one.return_value = (0, 0, 0)
    db.commit.side_effect = RuntimeError("postgres connection lost")

    service = InstanceService(db)
    service.plan_repo = MagicMock()
    service.plan_repo.get_by_name.return_value = plan

    payload = InstanceCreateRequest(
        name="db-fail", region="ap-south", plan="standard-2", image="ubuntu-24.04"
    )
    with patch("app.services.instance_service.provision_instance_task") as mock_task:
        with pytest.raises(RuntimeError, match="postgres connection lost"):
            service.create_instance(user, payload)
        mock_task.delay.assert_not_called()
