from datetime import datetime, timedelta
from fastapi import HTTPException, status

from app.repositories.savings_repository import savings_repository


class SavingsService:
    async def create(self, user_id: str, data: dict) -> dict:
        goal_dict = {
            "userId": user_id,
            "goalName": data["goalName"],
            "targetAmount": data["targetAmount"],
            "deadline": data.get("deadline"),
        }
        return await savings_repository.create(goal_dict)

    async def get_all(self, user_id: str) -> list:
        goals = await savings_repository.get_all(user_id)
        enriched = []
        for goal in goals:
            target = goal.get("targetAmount", 1)
            saved = goal.get("savedAmount", 0)
            progress = round((saved / target) * 100, 1) if target > 0 else 0
            goal["progress"] = min(progress, 100)

            # Predict completion date
            if saved > 0 and goal.get("createdAt") and progress < 100:
                created = goal["createdAt"]
                if isinstance(created, str):
                    created = datetime.fromisoformat(created)
                elapsed_days = max((datetime.utcnow() - created).days, 1)
                daily_rate = saved / elapsed_days
                remaining = target - saved
                if daily_rate > 0:
                    days_to_complete = remaining / daily_rate
                    predicted = datetime.utcnow() + timedelta(days=days_to_complete)
                    goal["predictedCompletionDate"] = predicted.strftime("%B %d, %Y")
                else:
                    goal["predictedCompletionDate"] = None
            else:
                goal["predictedCompletionDate"] = None

            enriched.append(goal)
        return enriched

    async def get_by_id(self, goal_id: str, user_id: str) -> dict:
        goal = await savings_repository.get_by_id(goal_id, user_id)
        if not goal:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Savings goal not found",
            )
        return goal

    async def update(self, goal_id: str, user_id: str, data: dict) -> dict:
        filtered = {k: v for k, v in data.items() if v is not None}
        if not filtered:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No data to update",
            )
        goal = await savings_repository.update(goal_id, user_id, filtered)
        if not goal:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Savings goal not found",
            )
        return goal

    async def contribute(self, goal_id: str, user_id: str, amount: float) -> dict:
        goal = await savings_repository.add_contribution(goal_id, user_id, amount)
        if not goal:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Savings goal not found",
            )
        return goal

    async def delete(self, goal_id: str, user_id: str) -> bool:
        deleted = await savings_repository.delete(goal_id, user_id)
        if not deleted:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Savings goal not found",
            )
        return True


savings_service = SavingsService()
