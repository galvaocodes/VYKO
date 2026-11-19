
from datetime import date
from uuid import UUID

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models.finance import FinanceTransaction
from app.schemas.finance import FinanceTransactionCreate


class FinanceRepository:

    @staticmethod
    def create(
        db: Session,
        user_id: UUID,
        transaction_data: FinanceTransactionCreate,
    ) -> FinanceTransaction:
        transaction = FinanceTransaction(
            user_id=user_id,
            **transaction_data.model_dump(),
        )

        db.add(transaction)
        db.commit()
        db.refresh(transaction)

        return transaction

    @staticmethod
    def get_by_id(
        db: Session,
        transaction_id: UUID,
        user_id: UUID,
    ) -> FinanceTransaction | None:
        statement = select(FinanceTransaction).where(
            FinanceTransaction.id == transaction_id,
            FinanceTransaction.user_id == user_id,
        )

        return db.scalar(statement)

    @staticmethod
    def get_all(
        db: Session,
        user_id: UUID,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> list[FinanceTransaction]:
        statement = select(FinanceTransaction).where(
            FinanceTransaction.user_id == user_id
        )

        if start_date:
            statement = statement.where(
                FinanceTransaction.transaction_date >= start_date
            )

        if end_date:
            statement = statement.where(
                FinanceTransaction.transaction_date <= end_date
            )

        statement = statement.order_by(
            FinanceTransaction.transaction_date.desc(),
            FinanceTransaction.created_at.desc(),
        )

        return list(db.scalars(statement).all())

    @staticmethod
    def delete(
        db: Session,
        transaction: FinanceTransaction,
    ) -> None:
        db.delete(transaction)
        db.commit()

    @staticmethod
    def get_summary(
        db: Session,
        user_id: UUID,
        start_date: date | None = None,
        end_date: date | None = None,
    ) -> dict[str, object]:
        statement = select(
            FinanceTransaction.transaction_type,
            func.coalesce(func.sum(FinanceTransaction.amount), 0),
        ).where(
            FinanceTransaction.user_id == user_id
        )

        if start_date:
            statement = statement.where(
                FinanceTransaction.transaction_date >= start_date
            )

        if end_date:
            statement = statement.where(
                FinanceTransaction.transaction_date <= end_date
            )

        statement = statement.group_by(
            FinanceTransaction.transaction_type
        )

        results = db.execute(statement).all()

        total_income = 0
        total_expenses = 0

        for transaction_type, total in results:
            if transaction_type == "income":
                total_income = total
            elif transaction_type == "expense":
                total_expenses = total

        return {
            "total_income": total_income,
            "total_expenses": total_expenses,
            "balance": total_income - total_expenses,
        }
