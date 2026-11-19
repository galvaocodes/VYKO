
from datetime import date
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.task import Task


class TaskRepository:

    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: UUID, data: dict) -> Task:
        task = Task(user_id=user_id, **data)
        self.db.add(task)
        self.db.commit()
        self.db.refresh(task)
        return task

    def get_by_id(self, task_id: UUID, user_id: UUID):
        return self.db.scalar(
            select(Task).where(
                Task.id == task_id,
                Task.user_id == user_id,
            )
        )

    def get_all(
        self,
        user_id: UUID,
        status: str | None = None,
        priority: str | None = None,
    ):
        query = select(Task).where(Task.user_id == user_id)

        if status:
            query = query.where(Task.status == status)

        if priority:
            query = query.where(Task.priority == priority)

        return self.db.scalars(
            query.order_by(
                Task.due_date.asc().nullslast(),
                Task.created_at.desc(),
            )
        ).all()

    def update(self, task: Task, data: dict) -> Task:
        for field, value in data.items():
            setattr(task, field, value)

        self.db.commit()
        self.db.refresh(task)
        return task

    def delete(self, task: Task):
        self.db.delete(task)
        self.db.commit()

    def get_summary(self, user_id: UUID):
        today = date.today()

        total = self.db.scalar(
            select(func.count(Task.id)).where(
                Task.user_id == user_id
            )
        ) or 0

        pending = self.db.scalar(
            select(func.count(Task.id)).where(
                Task.user_id == user_id,
                Task.status == "pending",
            )
        ) or 0

        in_progress = self.db.scalar(
            select(func.count(Task.id)).where(
                Task.user_id == user_id,
                Task.status == "in_progress",
            )
        ) or 0

        completed = self.db.scalar(
            select(func.count(Task.id)).where(
                Task.user_id == user_id,
                Task.status == "completed",
            )
        ) or 0

        overdue = self.db.scalar(
            select(func.count(Task.id)).where(
                Task.user_id == user_id,
                Task.due_date < today,
                Task.status.notin_(["completed", "cancelled"]),
            )
        ) or 0

        return {
            "total": total,
            "pending": pending,
            "in_progress": in_progress,
            "completed": completed,
            "overdue": overdue,
        }
