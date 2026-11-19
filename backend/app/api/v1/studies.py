
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response, status
from sqlalchemy.orm import Session

from app.database.session import get_db
from app.core.dependencies import get_current_user
from app.models.user import User

from app.schemas.study import (
    StudySubjectCreate,
    StudySubjectUpdate,
    StudySubjectResponse,
    StudySessionCreate,
    StudySessionUpdate,
    StudySessionResponse,
    StudySummary,
)

from app.services.study_service import StudyService


router = APIRouter(prefix="/studies", tags=["Studies"])


def get_service(db: Session = Depends(get_db)):
    return StudyService(db)


# MATÉRIAS

@router.post(
    "/subjects",
    response_model=StudySubjectResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_subject(
    data: StudySubjectCreate,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.create_subject(
        current_user.id,
        data.model_dump(),
    )


@router.get("/subjects", response_model=list[StudySubjectResponse])
def get_subjects(
    active_only: bool = False,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.get_subjects(current_user.id, active_only)


@router.get(
    "/subjects/{subject_id}",
    response_model=StudySubjectResponse,
)
def get_subject(
    subject_id: UUID,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.get_subject(subject_id, current_user.id)


@router.patch(
    "/subjects/{subject_id}",
    response_model=StudySubjectResponse,
)
def update_subject(
    subject_id: UUID,
    data: StudySubjectUpdate,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.update_subject(
        subject_id,
        current_user.id,
        data.model_dump(exclude_unset=True),
    )


@router.delete(
    "/subjects/{subject_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_subject(
    subject_id: UUID,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    service.delete_subject(subject_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# SESSÕES DE ESTUDO

@router.post(
    "/sessions",
    response_model=StudySessionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_session(
    data: StudySessionCreate,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.create_session(
        current_user.id,
        data.model_dump(exclude_unset=True, exclude_none=True),
    )


@router.get("/sessions", response_model=list[StudySessionResponse])
def get_sessions(
    subject_id: UUID | None = None,
    start_date: date | None = None,
    end_date: date | None = None,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.get_sessions(
        current_user.id,
        subject_id,
        start_date,
        end_date,
    )


@router.get(
    "/sessions/{session_id}",
    response_model=StudySessionResponse,
)
def get_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.get_session(session_id, current_user.id)


@router.patch(
    "/sessions/{session_id}",
    response_model=StudySessionResponse,
)
def update_session(
    session_id: UUID,
    data: StudySessionUpdate,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.update_session(
        session_id,
        current_user.id,
        data.model_dump(exclude_unset=True),
    )


@router.delete(
    "/sessions/{session_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_session(
    session_id: UUID,
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    service.delete_session(session_id, current_user.id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


# RESUMO

@router.get("/summary", response_model=StudySummary)
def get_summary(
    current_user: User = Depends(get_current_user),
    service: StudyService = Depends(get_service),
):
    return service.get_summary(current_user.id)
