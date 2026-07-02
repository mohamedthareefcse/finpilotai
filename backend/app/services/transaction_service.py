from datetime import datetime
from fastapi import HTTPException, status

from app.repositories.transaction_repository import transaction_repository
from app.repositories.budget_repository import budget_repository
from app.services.categorization import auto_categorize
from app.schemas.transaction import TransactionCreate, TransactionUpdate


class TransactionService:
    async def create(self, user_id: str, data: TransactionCreate) -> dict:
        txn_dict = data.model_dump()
        txn_dict["userId"] = user_id

        if not txn_dict.get("date"):
            txn_dict["date"] = datetime.utcnow()

        # Auto-categorize if category not specified or is generic
        if not txn_dict.get("category") or txn_dict["category"] in ("Other", ""):
            txn_dict["category"] = auto_categorize(
                txn_dict.get("description", ""), txn_dict["type"]
            )

        transaction = await transaction_repository.create(txn_dict)

        # Update budget spent amount if it's an expense
        if txn_dict["type"] == "expense":
            date = txn_dict["date"]
            await budget_repository.update_spent(
                user_id, txn_dict["category"], txn_dict["amount"],
                date.month, date.year
            )

        return transaction

    async def get_all(self, user_id: str, filters: dict = None, page: int = 1, limit: int = 20):
        transactions, total = await transaction_repository.get_all(
            user_id, filters, page, limit
        )
        return {
            "transactions": transactions,
            "total": total,
            "page": page,
            "limit": limit,
            "pages": (total + limit - 1) // limit if limit > 0 else 0,
        }

    async def get_by_id(self, transaction_id: str, user_id: str) -> dict:
        txn = await transaction_repository.get_by_id(transaction_id, user_id)
        if not txn:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found",
            )
        return txn

    async def update(self, transaction_id: str, user_id: str, data: TransactionUpdate) -> dict:
        update_dict = {k: v for k, v in data.model_dump().items() if v is not None}
        if not update_dict:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No data to update",
            )

        # Get the original transaction before update
        old_txn = await transaction_repository.get_by_id(transaction_id, user_id)
        if not old_txn:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found",
            )

        txn = await transaction_repository.update(transaction_id, user_id, update_dict)
        if not txn:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found",
            )

        # Adjust budget if there's a change in amount, category, type, or date
        # First, reverse the old transaction's budget impact if it was an expense
        if old_txn["type"] == "expense":
            old_date = old_txn["date"]
            if isinstance(old_date, str):
                old_date = datetime.fromisoformat(old_date)
            await budget_repository.update_spent(
                user_id, old_txn["category"], -old_txn["amount"],
                old_date.month, old_date.year
            )

        # Then, apply the new transaction's budget impact if it's an expense
        if txn["type"] == "expense":
            new_date = txn["date"]
            if isinstance(new_date, str):
                new_date = datetime.fromisoformat(new_date)
            await budget_repository.update_spent(
                user_id, txn["category"], txn["amount"],
                new_date.month, new_date.year
            )

        return txn

    async def delete(self, transaction_id: str, user_id: str) -> bool:
        # Get the transaction first to adjust budget
        txn = await transaction_repository.get_by_id(transaction_id, user_id)
        if not txn:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Transaction not found",
            )

        # Reverse budget impact if it's an expense
        if txn["type"] == "expense":
            date = txn["date"]
            if isinstance(date, str):
                date = datetime.fromisoformat(date)
            await budget_repository.update_spent(
                user_id, txn["category"], -txn["amount"],
                date.month, date.year
            )

        return await transaction_repository.delete(transaction_id, user_id)

    async def get_summary(self, user_id: str, month: int = None, year: int = None) -> dict:
        summary = await transaction_repository.get_summary(user_id, month, year)
        category_breakdown = await transaction_repository.get_category_breakdown(user_id, month, year)
        monthly_trend = await transaction_repository.get_monthly_trend(user_id)

        summary["categoryBreakdown"] = category_breakdown
        summary["monthlyTrend"] = monthly_trend
        return summary


transaction_service = TransactionService()
