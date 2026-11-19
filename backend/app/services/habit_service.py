from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.habit_repository import HabitRepository
from app.schemas.habit import HabitCreate, HabitUpdate


class HabitService:

    def __init__(self, db: Session):
        self.repository = HabitRepository(db)

    def create_habit(self, user_id: UUID, data: HabitCreate):
        return self.repository.create(
            user_id,
            data.model_dump(),
        )

    def get_habits(self, user_id: UUID, active_only: bool = False):
        return self.repository.get_all(user_id, active_only)

    def get_habit(self, habit_id: UUID, user_id: UUID):
        habit = self.repository.get_by_id(habit_id, user_id)

        if not habit:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Hábito não encontrado.",
            )

        return habit

    def update_habit(
        self,
        habit_id: UUID,
        user_id: UUID,
        data: HabitUpdate,
    ):
        habit = self.get_habit(habit_id, user_id)

        update_data = data.model_dump(exclude_unset=True)

        return self.repository.update(habit, update_data)

    def delete_habit(self, habit_id: UUID, user_id: UUID):
        habit = self.get_habit(habit_id, user_id)
        self.repository.delete(habit)

    def complete_habit(self, habit_id: UUID, user_id: UUID):
        habit = self.get_habit(habit_id, user_id)

        if not habit.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é possível concluir um hábito inativo.",
            )

        return self.repository.complete_today(habit)

    def get_completions(self, habit_id: UUID, user_id: UUID):
        self.get_habit(habit_id, user_id)
        return self.repository.get_completions(habit_id)

    def get_summary(self, user_id: UUID):
        return self.repository.get_summary(user_id)