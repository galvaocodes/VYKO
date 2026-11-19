from datetime import date
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.habit import Habit, HabitCompletion


class HabitRepository:

    def __init__(self, db: Session):
        self.db = db

    def create(self, user_id: UUID, data: dict) -> Habit:
        habit = Habit(user_id=user_id, **data)
        self.db.add(habit)
        self.db.commit()
        self.db.refresh(habit)
        return habit

    def get_by_id(self, habit_id: UUID, user_id: UUID):
        return self.db.scalar(
            select(Habit).where(
                Habit.id == habit_id,
                Habit.user_id == user_id,
            )
        )

    def get_all(self, user_id: UUID, active_only: bool = False):
        query = select(Habit).where(Habit.user_id == user_id)

        if active_only:
            query = query.where(Habit.is_active.is_(True))

        return self.db.scalars(
            query.order_by(Habit.created_at.desc())
        ).all()

    def update(self, habit: Habit, data: dict) -> Habit:
        for field, value in data.items():
            setattr(habit, field, value)

        self.db.commit()
        self.db.refresh(habit)
        return habit

    def delete(self, habit: Habit):
        self.db.delete(habit)
        self.db.commit()

    def complete_today(self, habit: Habit):
        today = date.today()

        existing = self.db.scalar(
            select(HabitCompletion).where(
                HabitCompletion.habit_id == habit.id,
                HabitCompletion.completion_date == today,
            )
        )

        if existing:
            return existing

        completion = HabitCompletion(
            habit_id=habit.id,
            completion_date=today,
        )

        self.db.add(completion)
        self.db.commit()
        self.db.refresh(completion)
        return completion

    def get_completions(self, habit_id: UUID):
        return self.db.scalars(
            select(HabitCompletion)
            .where(HabitCompletion.habit_id == habit_id)
            .order_by(HabitCompletion.completion_date.desc())
        ).all()

    def get_summary(self, user_id: UUID):
        today = date.today()

        total = self.db.scalar(
            select(func.count(Habit.id)).where(
                Habit.user_id == user_id
            )
        ) or 0

        active = self.db.scalar(
            select(func.count(Habit.id)).where(
                Habit.user_id == user_id,
                Habit.is_active.is_(True),
            )
        ) or 0

        completed_today = self.db.scalar(
            select(func.count(HabitCompletion.id))
            .join(Habit, Habit.id == HabitCompletion.habit_id)
            .where(
                Habit.user_id == user_id,
                Habit.is_active.is_(True),
                HabitCompletion.completion_date == today,
            )
        ) or 0

        total_completions = self.db.scalar(
            select(func.count(HabitCompletion.id))
            .join(Habit, Habit.id == HabitCompletion.habit_id)
            .where(Habit.user_id == user_id)
        ) or 0

        return {
            "total": total,
            "active": active,
            "completed_today": completed_today,
            "total_completions": total_completions,
        }