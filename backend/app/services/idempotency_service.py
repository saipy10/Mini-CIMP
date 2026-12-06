import hashlib
import json
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models.audit import IdempotencyRecord
from app.repositories.audit_repository import IdempotencyRepository


class IdempotencyService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = IdempotencyRepository(db)
        self.settings = get_settings()

    @staticmethod
    def compute_request_hash(method: str, path: str, body: dict[str, Any] | None = None) -> str:
        canonical = json.dumps(
            {"method": method, "path": path, "body": body or {}},
            sort_keys=True,
        )
        return hashlib.sha256(canonical.encode("utf-8")).hexdigest()

    def check_or_none(
        self, user_id: uuid.UUID, key: str, request_hash: str
    ) -> tuple[int, dict[str, Any]] | None:
        record = self.repo.get(user_id, key)
        if record is None:
            return None

        now = datetime.now(timezone.utc)
        expires_at = record.expires_at
        if expires_at.tzinfo is None:
            expires_at = expires_at.replace(tzinfo=timezone.utc)
        if expires_at < now:
            return None

        if record.request_hash != request_hash:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Idempotency-Key reused with different request parameters",
            )
        return record.response_status, json.loads(record.response_body)

    def save(
        self,
        user_id: uuid.UUID,
        key: str,
        request_hash: str,
        response_status: int,
        response_body: dict[str, Any],
    ) -> None:
        record = IdempotencyRecord(
            user_id=user_id,
            idempotency_key=key,
            request_hash=request_hash,
            response_status=response_status,
            response_body=json.dumps(response_body, default=str),
            expires_at=datetime.now(timezone.utc)
            + timedelta(hours=self.settings.IDEMPOTENCY_TTL_HOURS),
        )
        self.repo.create(record)
        self.db.commit()
