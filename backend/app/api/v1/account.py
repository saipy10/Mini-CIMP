from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.database import get_db
from app.models.user import User
from app.schemas.plan import AccountUsageResponse
from app.services.quota_service import QuotaService

router = APIRouter(prefix="/account", tags=["account"])


@router.get("/usage", response_model=AccountUsageResponse)
def get_account_usage(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AccountUsageResponse:
    return QuotaService(db).get_usage(current_user.id)
