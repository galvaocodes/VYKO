
from datetime import date
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.study_repository import StudyRepository


class StudyService:
    def __init__(self, db: Session):
        self.repository = StudyRepository(db)

    # MATÉRIAS

    def create_subject(self, user_id: UUID, data: dict):
        return self.repository.create_subject(user_id, data)

    def get_subjects(self, user_id: UUID, active_only: bool = False):
        return self.repository.get_subjects(user_id, active_only)

    def get_subject(self, subject_id: UUID, user_id: UUID):
        subject = self.repository.get_subject(subject_id, user_id)

        if not subject:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Matéria não encontrada.",
            )

        return subject

    def update_subject(
        self,
        subject_id: UUID,
        user_id: UUID,
        data: dict,
    ):
        subject = self.get_subject(subject_id, user_id)

        if not data:
            return subject

        return self.repository.update_subject(subject, data)

    def delete_subject(self, subject_id: UUID, user_id: UUID):
        subject = self.get_subject(subject_id, user_id)
        self.repository.delete_subject(subject)

    # SESSÕES DE ESTUDO

    def create_session(self, user_id: UUID, data: dict):
        subject = self.get_subject(data["subject_id"], user_id)

        if not subject.is_active:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Não é possível registrar estudos em uma matéria inativa.",
            )

        return self.repository.create_session(user_id, data)

    def get_sessions(
        self,
        user_id: UUID,
        subject_id: UUID | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ):
        if start_date and end_date and start_date > end_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A data inicial não pode ser posterior à data final.",
            )

        if subject_id:
            self.get_subject(subject_id, user_id)

        return self.repository.get_sessions(
            user_id,
            subject_id,
            start_date,
            end_date,
        )

    def get_session(self, session_id: UUID, user_id: UUID):
        session = self.repository.get_session(session_id, user_id)

        if not session:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Sessão de estudo não encontrada.",
            )

        return session

    def update_session(
        self,
        session_id: UUID,
        user_id: UUID,
        data: dict,
    ):
        session = self.get_session(session_id, user_id)

        if "subject_id" in data:
            subject = self.get_subject(data["subject_id"], user_id)

            if not subject.is_active:
                raise HTTPException(
                    status_code=status.HTTP_400_BAD_REQUEST,
                    detail="Não é possível usar uma matéria inativa.",
                )

        if not data:
            return session

        return self.repository.update_session(session, data)

    def delete_session(self, session_id: UUID, user_id: UUID):
        session = self.get_session(session_id, user_id)
        self.repository.delete_session(session)

    # RESUMO

    def get_summary(self, user_id: UUID):
        return self.repository.get_summary(user_id)
