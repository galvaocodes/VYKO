
from datetime import date, timedelta
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.study import StudySubject, StudySession


class StudyRepository:
    def __init__(self, db: Session):
        self.db = db

    # MATÉRIAS

    def create_subject(self, user_id: UUID, data: dict) -> StudySubject:
        subject = StudySubject(user_id=user_id, **data)
        self.db.add(subject)
        self.db.commit()
        self.db.refresh(subject)
        return subject

    def get_subject(self, subject_id: UUID, user_id: UUID):
        return self.db.scalar(
            select(StudySubject).where(
                StudySubject.id == subject_id,
                StudySubject.user_id == user_id,
            )
        )

    def get_subjects(self, user_id: UUID, active_only: bool = False):
        query = select(StudySubject).where(
            StudySubject.user_id == user_id
        )

        if active_only:
            query = query.where(StudySubject.is_active.is_(True))

        return self.db.scalars(
            query.order_by(StudySubject.name.asc())
        ).all()

    def update_subject(self, subject: StudySubject, data: dict):
        for field, value in data.items():
            setattr(subject, field, value)

        self.db.commit()
        self.db.refresh(subject)
        return subject

    def delete_subject(self, subject: StudySubject):
        self.db.delete(subject)
        self.db.commit()

    # SESSÕES DE ESTUDO

    def create_session(self, user_id: UUID, data: dict) -> StudySession:
        session = StudySession(user_id=user_id, **data)
        self.db.add(session)
        self.db.commit()
        self.db.refresh(session)
        return session

    def get_session(self, session_id: UUID, user_id: UUID):
        return self.db.scalar(
            select(StudySession).where(
                StudySession.id == session_id,
                StudySession.user_id == user_id,
            )
        )

    def get_sessions(
        self,
        user_id: UUID,
        subject_id: UUID | None = None,
        start_date: date | None = None,
        end_date: date | None = None,
    ):
        query = select(StudySession).where(
            StudySession.user_id == user_id
        )

        if subject_id:
            query = query.where(
                StudySession.subject_id == subject_id
            )

        if start_date:
            query = query.where(
                StudySession.study_date >= start_date
            )

        if end_date:
            query = query.where(
                StudySession.study_date <= end_date
            )

        return self.db.scalars(
            query.order_by(
                StudySession.study_date.desc(),
                StudySession.created_at.desc(),
            )
        ).all()

    def update_session(self, session: StudySession, data: dict):
        for field, value in data.items():
            setattr(session, field, value)

        self.db.commit()
        self.db.refresh(session)
        return session

    def delete_session(self, session: StudySession):
        self.db.delete(session)
        self.db.commit()

    # RESUMO DE ESTUDOS

    def get_summary(self, user_id: UUID):
        today = date.today()
        week_start = today - timedelta(days=today.weekday())
        month_start = today.replace(day=1)

        total_minutes = self.db.scalar(
            select(
                func.coalesce(
                    func.sum(StudySession.duration_minutes), 0
                )
            ).where(StudySession.user_id == user_id)
        ) or 0

        total_sessions = self.db.scalar(
            select(func.count(StudySession.id)).where(
                StudySession.user_id == user_id
            )
        ) or 0

        subjects_count = self.db.scalar(
            select(func.count(StudySubject.id)).where(
                StudySubject.user_id == user_id,
                StudySubject.is_active.is_(True),
            )
        ) or 0

        today_minutes = self._sum_minutes(
            user_id,
            today,
            today,
        )

        week_minutes = self._sum_minutes(
            user_id,
            week_start,
            today,
        )

        month_minutes = self._sum_minutes(
            user_id,
            month_start,
            today,
        )

        return {
            "total_minutes": int(total_minutes),
            "total_hours": round(total_minutes / 60, 2),
            "total_sessions": total_sessions,
            "subjects_count": subjects_count,
            "today_minutes": today_minutes,
            "week_minutes": week_minutes,
            "month_minutes": month_minutes,
        }

    def _sum_minutes(
        self,
        user_id: UUID,
        start_date: date,
        end_date: date,
    ) -> int:
        result = self.db.scalar(
            select(
                func.coalesce(
                    func.sum(StudySession.duration_minutes), 0
                )
            ).where(
                StudySession.user_id == user_id,
                StudySession.study_date >= start_date,
                StudySession.study_date <= end_date,
            )
        )

        return int(result or 0)
