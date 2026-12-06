import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.user import APIKey, User


class UserRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, user_id: uuid.UUID) -> User | None:
        return self.db.get(User, user_id)

    def get_by_email(self, email: str) -> User | None:
        stmt = select(User).where(User.email == email)
        return self.db.scalar(stmt)

    def create(self, user: User) -> User:
        self.db.add(user)
        self.db.flush()
        return user

    def get_api_key_by_hash(self, key_hash: str) -> APIKey | None:
        stmt = select(APIKey).where(APIKey.key_hash == key_hash, APIKey.is_active.is_(True))
        return self.db.scalar(stmt)

    def create_api_key(self, api_key: APIKey) -> APIKey:
        self.db.add(api_key)
        self.db.flush()
        return api_key
