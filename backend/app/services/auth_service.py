from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.core.security import (
    create_access_token,
    generate_api_key,
    hash_password,
    verify_password,
)
from app.models.user import APIKey, User
from app.repositories.user_repository import UserRepository
from app.schemas.auth import APIKeyCreateRequest, UserLoginRequest, UserRegisterRequest


class AuthService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.repo = UserRepository(db)

    def register(self, payload: UserRegisterRequest) -> User:
        existing = self.repo.get_by_email(payload.email)
        if existing is not None:
            raise HTTPException(
                status_code=status.HTTP_409_CONFLICT,
                detail="Email already registered",
            )
        user = User(
            email=payload.email,
            hashed_password=hash_password(payload.password),
        )
        self.repo.create(user)
        self.db.commit()
        self.db.refresh(user)
        return user

    def login(self, payload: UserLoginRequest) -> str:
        user = self.repo.get_by_email(payload.email)
        if user is None or not verify_password(payload.password, user.hashed_password):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )
        if not user.is_active:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="User account is inactive",
            )
        return create_access_token(subject=str(user.id), role=user.role.value)

    def create_api_key(self, user: User, payload: APIKeyCreateRequest) -> tuple[APIKey, str]:
        raw_key, key_hash = generate_api_key()
        api_key = APIKey(
            user_id=user.id,
            key_hash=key_hash,
            name=payload.name,
        )
        self.repo.create_api_key(api_key)
        self.db.commit()
        self.db.refresh(api_key)
        return api_key, raw_key
