
from datetime import date
from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.dependencies import get_current_user
from app.database.session import get_db
from app.models.user import User
from app.schemas.finance import (
    FinanceSummaryResponse,
    FinanceTransactionCreate,
    FinanceTransactionResponse,
)
from app.services.finance_service import FinanceService


router = APIRouter(
    prefix="/finance",
    tags=["Finance"],
)


@router.post(
    "/transactions",
    response_model=FinanceTransactionResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_transaction(
    transaction_data: FinanceTransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return FinanceService.create_transaction(
        db=db,
        user_id=current_user.id,
        transaction_data=transaction_data,
    )


@router.get(
    "/transactions",
    response_model=list[FinanceTransactionResponse],
)
def get_transactions(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return FinanceService.get_transactions(
        db=db,
        user_id=current_user.id,
        start_date=start_date,
        end_date=end_date,
    )


@router.patch("/transactions/{transaction_id}", response_model=FinanceTransactionResponse)
def update_transaction(
    transaction_id: UUID,
    data: FinanceTransactionCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return FinanceService.update_transaction(db, transaction_id, current_user.id, data)


@router.delete(
    "/transactions/{transaction_id}",
    status_code=status.HTTP_204_NO_CONTENT,
)
def delete_transaction(
    transaction_id: UUID,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    FinanceService.delete_transaction(
        db=db,
        transaction_id=transaction_id,
        user_id=current_user.id,
    )


@router.get(
    "/summary",
    response_model=FinanceSummaryResponse,
)
def get_finance_summary(
    start_date: date | None = Query(default=None),
    end_date: date | None = Query(default=None),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    return FinanceService.get_summary(
        db=db,
        user_id=current_user.id,
        start_date=start_date,
        end_date=end_date,
    )
