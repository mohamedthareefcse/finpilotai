from fastapi import HTTPException, status
from datetime import datetime

from app.repositories.budget_repository import budget_repository
from app.services.notification_service import notification_service


class BudgetService:
    async def create(self, user_id: str, data: dict) -> dict:
        # Check for existing budget in same category/month/year
        existing = await budget_repository.get_by_category(
            user_id, data["category"], data["month"], data["year"]
        )
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail=f"Budget for {data['category']} already exists for {data['month']}/{data['year']}",
            )

        budget_dict = {
            "userId": user_id,
            "category": data["category"],
            "monthlyLimit": data["monthlyLimit"],
            "month": data["month"],
            "year": data["year"],
        }

        return await budget_repository.create(budget_dict)

    async def get_all(self, user_id: str, month: int = None, year: int = None) -> list:
        if not month:
            month = datetime.utcnow().month
        if not year:
            year = datetime.utcnow().year

        budgets = await budget_repository.get_all(user_id, month, year)

        enriched = []
        for budget in budgets:
            spent = budget.get("currentSpent", 0)
            limit = budget.get("monthlyLimit", 1)
            percent = round((spent / limit) * 100, 1) if limit > 0 else 0
            remaining = max(0, limit - spent)

            if percent >= 100:
                budget_status = "exceeded"
            elif percent >= 80:
                budget_status = "warning"
            else:
                budget_status = "on_track"

            budget["percentUsed"] = percent
            budget["remaining"] = remaining
            budget["status"] = budget_status
            enriched.append(budget)

        return enriched

    async def update(self, budget_id: str, user_id: str, data: dict) -> dict:
        filtered = {k: v for k, v in data.items() if v is not None}
        if not filtered:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No data to update",
            )

        budget = await budget_repository.update(budget_id, user_id, filtered)
        if not budget:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Budget not found",
            )
        return budget

    async def delete(self, budget_id: str, user_id: str) -> bool:
        deleted = await budget_repository.delete(budget_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Budget not found",
            )
        return True

    async def check_budget_alerts(self, user_id: str, category: str, month: int, year: int):
        budget = await budget_repository.get_by_category(user_id, category, month, year)
        if not budget:
            return

        spent = budget.get("currentSpent", 0)
        limit = budget.get("monthlyLimit", 1)
        percent = (spent / limit) * 100 if limit > 0 else 0

        if percent >= 100:
            await notification_service.create(
                user_id,
                "Budget Exceeded! 🚨",
                f"You've exceeded your {category} budget of ₹{limit:,.0f}. Current spending: ₹{spent:,.0f}",
                "warning",
            )
        elif percent >= 80:
            await notification_service.create(
                user_id,
                "Budget Warning ⚠️",
                f"You've used {percent:.0f}% of your {category} budget (₹{spent:,.0f} of ₹{limit:,.0f})",
                "warning",
            )


budget_service = BudgetService()
