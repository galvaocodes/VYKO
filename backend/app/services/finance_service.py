
from datetime import date
from decimal import Decimal
from uuid import UUID

from fastapi import HTTPException, status
from sqlalchemy.orm import Session

from app.repositories.finance_repository import FinanceRepository
from app.schemas.finance import (
    FinanceSummaryResponse,
    FinanceTransactionCreate,
    FinanceTransactionResponse,
)


class FinanceService:

    @staticmethod
    def create_transaction(
        db: Session,
        user_id: UUID,
        transaction_data: FinanceTransactionCreate,
    ) -> FinanceTransactionResponse:
        transaction = FinanceRepository.create(
            db=db,
            user_id=user_id,
            transaction_data=transaction_data,
        )

        return FinanceTransactionResponse.model_validate(transaction)

    @staticmethod
    def get_transactions(
        db: Session,
        user_id: UUID,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> list[FinanceTransactionResponse]:
        FinanceService._validate_date_range(start_date, end_date)

        transactions = FinanceRepository.get_all(
            db=db,
            user_id=user_id,
            start_date=start_date,
            end_date=end_date,
        )

        return [
            FinanceTransactionResponse.model_validate(transaction)
            for transaction in transactions
        ]

    @staticmethod
    def update_transaction(
        db: Session,
        transaction_id: UUID,
        user_id: UUID,
        data: FinanceTransactionCreate,
    ) -> FinanceTransactionResponse:
        transaction = FinanceRepository.get_by_id(
            db=db, transaction_id=transaction_id, user_id=user_id
        )
        if transaction is None:
            raise HTTPException(status_code=404, detail="Transação não encontrada.")
        for field, value in data.model_dump().items():
            setattr(transaction, field, value)
        db.commit()
        db.refresh(transaction)
        return FinanceTransactionResponse.model_validate(transaction)

    @staticmethod
    def delete_transaction(
        db: Session,
        transaction_id: UUID,
        user_id: UUID,
    ) -> None:
        transaction = FinanceRepository.get_by_id(
            db=db,
            transaction_id=transaction_id,
            user_id=user_id,
        )

        if transaction is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transação não encontrada.",
            )

        FinanceRepository.delete(
            db=db,
            transaction=transaction,
        )

    @staticmethod
    def get_summary(
        db: Session,
        user_id: UUID,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> FinanceSummaryResponse:
        FinanceService._validate_date_range(start_date, end_date)

        summary = FinanceRepository.get_summary(
            db=db,
            user_id=user_id,
            start_date=start_date,
            end_date=end_date,
        )

        return FinanceSummaryResponse(
            total_income=Decimal(str(summary["total_income"])),
            total_expenses=Decimal(str(summary["total_expenses"])),
            balance=Decimal(str(summary["balance"])),
        )

    @staticmethod
    def _validate_date_range(
        start_date: date | None,
        end_date: date | None,
    ) -> None:
        if start_date and end_date and start_date > end_date:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="A data inicial não pode ser posterior à data final.",
            )
