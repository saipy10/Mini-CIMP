import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.plan import Plan


class PlanRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, plan_id: uuid.UUID) -> Plan | None:
        return self.db.get(Plan, plan_id)

    def get_by_name(self, name: str) -> Plan | None:
        stmt = select(Plan).where(Plan.name == name)
        return self.db.scalar(stmt)

    def list_all(self) -> list[Plan]:
        stmt = select(Plan).order_by(Plan.vcpu.asc())
        return list(self.db.scalars(stmt).all())
