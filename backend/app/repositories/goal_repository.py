
from datetime import date
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.goal import Goal


class GoalRepository:
    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: UUID, data: dict) -> Goal:
        goal = Goal(
            user_id=user_id,
            **data,
        )

        self.db.add(goal)
        self.db.commit()
        self.db.refresh(goal)

        return goal

    def get_by_id(self, goal_id: UUID, user_id: UUID) -> Goal | None:
        statement = select(Goal).where(
            Goal.id == goal_id,
            Goal.user_id == user_id,
        )

        return self.db.scalar(statement)

    def get_all(
        self,
        user_id: UUID,
        status: str | None = None,
        category: str | None = None,
    ) -> list[Goal]:
        statement = select(Goal).where(Goal.user_id == user_id)

        if status:
            statement = statement.where(Goal.status == status)

        if category:
            statement = statement.where(Goal.category == category)

        statement = statement.order_by(
            Goal.target_date.asc().nullslast(),
            Goal.created_at.desc(),
        )

        return list(self.db.scalars(statement).all())

    def update(self, goal: Goal, data: dict) -> Goal:
        for field, value in data.items():
            setattr(goal, field, value)

        self.db.commit()
        self.db.refresh(goal)

        return goal

    def delete(self, goal: Goal) -> None:
        self.db.delete(goal)
        self.db.commit()

    def get_summary(self, user_id: UUID) -> dict:
        goals = self.get_all(user_id)

        total = len(goals)
        completed = sum(goal.status == "completed" for goal in goals)
        in_progress = sum(goal.status == "in_progress" for goal in goals)
        pending = sum(goal.status == "pending" for goal in goals)
        cancelled = sum(goal.status == "cancelled" for goal in goals)

        active_goals = [
            goal for goal in goals
            if goal.status != "cancelled"
        ]

        average_progress = (
            round(
                sum(goal.progress for goal in active_goals)
                / len(active_goals)
            )
            if active_goals
            else 0
        )

        overdue = sum(
            goal.target_date is not None
            and goal.target_date < date.today()
            and goal.status not in ("completed", "cancelled")
            for goal in goals
        )

        return {
            "total": total,
            "completed": completed,
            "in_progress": in_progress,
            "pending": pending,
            "cancelled": cancelled,
            "average_progress": average_progress,
            "overdue": overdue,
        }
