import uuid

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.job import Job


class JobRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, job_id: uuid.UUID) -> Job | None:
        return self.db.get(Job, job_id)

    def list_by_instance(self, instance_id: uuid.UUID) -> list[Job]:
        stmt = select(Job).where(Job.instance_id == instance_id).order_by(Job.created_at.desc())
        return list(self.db.scalars(stmt).all())

    def create(self, job: Job) -> Job:
        self.db.add(job)
        self.db.flush()
        return job
