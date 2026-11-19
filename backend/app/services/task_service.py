
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.task_repository import TaskRepository
from app.schemas.task import TaskCreate, TaskUpdate


class TaskService:

    def __init__(self, db: Session):
        self.repository = TaskRepository(db)

    def create_task(self, user_id: UUID, data: TaskCreate):
        return self.repository.create(
            user_id,
            data.model_dump(),
        )

    def get_tasks(
        self,
        user_id: UUID,
        task_status: str | None = None,
        priority: str | None = None,
    ):
        return self.repository.get_all(
            user_id,
            task_status,
            priority,
        )

    def get_task(self, task_id: UUID, user_id: UUID):
        task = self.repository.get_by_id(task_id, user_id)

        if not task:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Tarefa não encontrada.",
            )

        return task

    def update_task(
        self,
        task_id: UUID,
        user_id: UUID,
        data: TaskUpdate,
    ):
        task = self.get_task(task_id, user_id)

        update_data = data.model_dump(exclude_unset=True)

        return self.repository.update(task, update_data)

    def delete_task(self, task_id: UUID, user_id: UUID):
        task = self.get_task(task_id, user_id)
        self.repository.delete(task)

    def get_summary(self, user_id: UUID):
        return self.repository.get_summary(user_id)
