import uuid
from unittest.mock import MagicMock, patch

from kombu.exceptions import OperationalError

from app.core.config import Settings
from app.models.enums import InstanceStatus, JobOperation
from app.models.instance import Instance
from app.models.plan import Plan
from app.models.user import User
from app.schemas.instance import InstanceCreateRequest
from app.services.instance_service import InstanceService


def test_database_url_normalization() -> None:
    s1 = Settings(DATABASE_URL="postgres://user:pass@host:5432/db")
    assert s1.DATABASE_URL == "postgresql+psycopg://user:pass@host:5432/db"

    s2 = Settings(DATABASE_URL="postgresql://user:pass@host:5432/db")
    assert s2.DATABASE_URL == "postgresql+psycopg://user:pass@host:5432/db"

    s3 = Settings(DATABASE_URL="postgresql+psycopg://user:pass@host:5432/db")
    assert s3.DATABASE_URL == "postgresql+psycopg://user:pass@host:5432/db"


def test_cors_origins_parsing() -> None:
    assert Settings(CORS_ORIGINS="*").cors_origins_list == ["*"]
    parsed = Settings(
        CORS_ORIGINS="https://mini-cimp-frontend.onrender.com/, http://localhost:5173"
    ).cors_origins_list
    assert parsed == ["https://mini-cimp-frontend.onrender.com", "http://localhost:5173"]


def test_dispatch_task_falls_back_to_thread_when_broker_unavailable() -> None:
    user = User(id=uuid.uuid4(), email="live@minicimp.dev", hashed_password="x")
    instance = Instance(
        id=uuid.uuid4(),
        user_id=user.id,
        plan_id=uuid.uuid4(),
        name="live-vm",
        region="ap-south",
        image="ubuntu-24.04",
        status=InstanceStatus.STOPPED,
        version=1,
    )
    db = MagicMock()

    def _refresh(obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()

    db.refresh.side_effect = _refresh
    service = InstanceService(db)
    service.instance_repo = MagicMock()
    service.instance_repo.get_by_id.return_value = instance

    mock_task = MagicMock()
    mock_task.name = "start_instance_task"
    mock_task.delay.side_effect = OperationalError("redis unavailable")

    with (
        patch.dict(
            "app.services.instance_service._OPERATION_TASK_MAP",
            {JobOperation.START: mock_task},
        ),
        patch("app.services.instance_service.threading.Thread") as mock_thread_cls,
    ):
        service.request_lifecycle_action(
            user, instance.id, InstanceStatus.STARTING, JobOperation.START
        )

    mock_task.delay.assert_called_once()
    mock_thread_cls.assert_called_once()
    mock_thread_cls.return_value.start.assert_called_once()


def test_create_instance_fallback_without_broker() -> None:
    user = User(id=uuid.uuid4(), email="live@minicimp.dev", hashed_password="x")
    plan = Plan(
        id=uuid.uuid4(),
        name="standard-2",
        vcpu=2,
        ram_gb=4,
        disk_gb=50,
        price_per_hour=0.03,
    )
    db = MagicMock()
    db.execute.return_value.one.return_value = (0, 0, 0)

    def _refresh(obj) -> None:
        if getattr(obj, "id", None) is None:
            obj.id = uuid.uuid4()

    db.refresh.side_effect = _refresh
    service = InstanceService(db)
    service.plan_repo = MagicMock()
    service.plan_repo.get_by_name.return_value = plan

    payload = InstanceCreateRequest(
        name="vm-fallback",
        region="ap-south",
        plan="standard-2",
        image="ubuntu-24.04",
    )

    with (
        patch("app.services.instance_service.provision_instance_task") as mock_task,
        patch("app.services.instance_service.threading.Thread") as mock_thread_cls,
    ):
        mock_task.delay.side_effect = OperationalError("broker down")
        inst, job = service.create_instance(user, payload)

    assert inst.status == InstanceStatus.PENDING
    assert inst.id is not None
    assert job.id is not None
    mock_thread_cls.return_value.start.assert_called_once()
