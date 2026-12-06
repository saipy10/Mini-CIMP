import uuid

from fastapi import APIRouter, Depends, Header, Query, status
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.core.rate_limit import check_rate_limit
from app.models.enums import InstanceStatus, JobOperation
from app.models.instance import Instance
from app.models.user import User
from app.schemas.instance import InstanceActionResponse, InstanceCreateRequest, InstanceResponse
from app.services.idempotency_service import IdempotencyService
from app.services.instance_service import InstanceService

router = APIRouter(
    prefix="/instances",
    tags=["instances"],
    dependencies=[Depends(check_rate_limit)],
)


@router.post("", response_model=InstanceActionResponse, status_code=status.HTTP_202_ACCEPTED)
def create_instance(
    payload: InstanceCreateRequest,
    idempotency_key: str | None = Header(default=None, alias="Idempotency-Key"),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InstanceActionResponse | JSONResponse:
    idempotency_service = IdempotencyService(db)
    request_hash = ""
    if idempotency_key is not None:
        request_hash = idempotency_service.compute_request_hash(
            "POST", "/api/v1/instances", payload.model_dump()
        )
        cached = idempotency_service.check_or_none(current_user.id, idempotency_key, request_hash)
        if cached is not None:
            cached_status, cached_body = cached
            return JSONResponse(status_code=cached_status, content=cached_body)

    instance, job = InstanceService(db).create_instance(current_user, payload)
    response = InstanceActionResponse(
        instance_id=instance.id,
        job_id=job.id,
        status=instance.status,
        message="Instance provisioning queued",
    )
    if idempotency_key is not None:
        idempotency_service.save(
            current_user.id,
            idempotency_key,
            request_hash,
            status.HTTP_202_ACCEPTED,
            response.model_dump(mode="json"),
        )
    return response


@router.get("", response_model=list[InstanceResponse])
def list_instances(
    limit: int = Query(default=20, ge=1, le=100),
    offset: int = Query(default=0, ge=0),
    status_filter: InstanceStatus | None = Query(default=None, alias="status"),
    region: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[Instance]:
    return InstanceService(db).list_instances(
        current_user, limit=limit, offset=offset, status_filter=status_filter, region=region
    )


@router.get("/{instance_id}", response_model=InstanceResponse)
def get_instance(
    instance_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> Instance:
    return InstanceService(db).get_instance(current_user, instance_id)


@router.post(
    "/{instance_id}/start",
    response_model=InstanceActionResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def start_instance(
    instance_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InstanceActionResponse:
    instance, job = InstanceService(db).request_lifecycle_action(
        current_user, instance_id, InstanceStatus.STARTING, JobOperation.START
    )
    return InstanceActionResponse(
        instance_id=instance.id,
        job_id=job.id,
        status=instance.status,
        message="Instance start queued",
    )


@router.post(
    "/{instance_id}/stop",
    response_model=InstanceActionResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def stop_instance(
    instance_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InstanceActionResponse:
    instance, job = InstanceService(db).request_lifecycle_action(
        current_user, instance_id, InstanceStatus.STOPPING, JobOperation.STOP
    )
    return InstanceActionResponse(
        instance_id=instance.id,
        job_id=job.id,
        status=instance.status,
        message="Instance stop queued",
    )


@router.post(
    "/{instance_id}/restart",
    response_model=InstanceActionResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def restart_instance(
    instance_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InstanceActionResponse:
    instance, job = InstanceService(db).request_lifecycle_action(
        current_user, instance_id, InstanceStatus.STOPPING, JobOperation.RESTART
    )
    return InstanceActionResponse(
        instance_id=instance.id,
        job_id=job.id,
        status=instance.status,
        message="Instance restart queued",
    )


@router.delete(
    "/{instance_id}",
    response_model=InstanceActionResponse,
    status_code=status.HTTP_202_ACCEPTED,
)
def delete_instance(
    instance_id: uuid.UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> InstanceActionResponse:
    instance, job = InstanceService(db).request_lifecycle_action(
        current_user, instance_id, InstanceStatus.TERMINATING, JobOperation.TERMINATE
    )
    return InstanceActionResponse(
        instance_id=instance.id,
        job_id=job.id,
        status=instance.status,
        message="Instance termination queued",
    )
