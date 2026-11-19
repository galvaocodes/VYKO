
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.goal_repository import GoalRepository


class GoalService:
    def __init__(self, db: Session):
        self.repository = GoalRepository(db)

    def create_goal(self, user_id: UUID, data: dict):
        return self.repository.create(user_id, data)

    def get_goals(
        self,
        user_id: UUID,
        goal_status: str | None = None,
        category: str | None = None,
    ):
        return self.repository.get_all(
            user_id=user_id,
            status=goal_status,
            category=category,
        )

    def get_goal(self, goal_id: UUID, user_id: UUID):
        goal = self.repository.get_by_id(goal_id, user_id)

        if not goal:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Meta não encontrada.",
            )

        return goal

    def update_goal(self, goal_id: UUID, user_id: UUID, data: dict):
        goal = self.get_goal(goal_id, user_id)

        if data.get("status") == "completed":
            data["progress"] = 100

        elif data.get("progress") == 100:
            data["status"] = "completed"

        return self.repository.update(goal, data)

    def delete_goal(self, goal_id: UUID, user_id: UUID):
        goal = self.get_goal(goal_id, user_id)
        self.repository.delete(goal)

    def get_summary(self, user_id: UUID):
        return self.repository.get_summary(user_id)
