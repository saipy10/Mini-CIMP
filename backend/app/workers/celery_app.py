from celery import Celery

from app.core.config import get_settings

settings = get_settings()

celery_app = Celery(
    "minicimp",
    broker=settings.REDIS_URL,
    backend=None if settings.CELERY_TASK_ALWAYS_EAGER else settings.REDIS_URL,
    include=["app.workers.tasks"],
)

celery_app.conf.update(
    task_serializer="json",
    accept_content=["json"],
    result_serializer="json",
    timezone="UTC",
    enable_utc=True,
    task_acks_late=True,
    worker_prefetch_multiplier=1,
    task_always_eager=settings.CELERY_TASK_ALWAYS_EAGER,
    broker_connection_retry_on_startup=False,
    broker_transport_options={
        "max_retries": 1,
        "socket_connect_timeout": 1,
        "socket_timeout": 1,
    },
    result_backend_transport_options={
        "retry_policy": {"max_retries": 1},
    },
)
