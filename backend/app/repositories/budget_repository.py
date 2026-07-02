from typing import Optional, List
from datetime import datetime
from bson import ObjectId

from app.database.connection import get_database


class BudgetRepository:
    @staticmethod
    def _get_collection():
        return get_database().budgets

    @staticmethod
    def _serialize(budget: dict) -> dict:
        if budget and "_id" in budget:
            budget["id"] = str(budget.pop("_id"))
        return budget

    async def create(self, data: dict) -> dict:
        data["createdAt"] = datetime.utcnow()
        data["currentSpent"] = 0
        result = await self._get_collection().insert_one(data)
        data["_id"] = result.inserted_id
        return self._serialize(data)

    async def get_by_id(self, budget_id: str, user_id: str) -> Optional[dict]:
        budget = await self._get_collection().find_one(
            {"_id": ObjectId(budget_id), "userId": user_id}
        )
        if budget:
            return self._serialize(budget)
        return None

    async def get_all(self, user_id: str, month: int = None, year: int = None) -> List[dict]:
        query = {"userId": user_id}
        if month:
            query["month"] = month
        if year:
            query["year"] = year

        budgets = []
        async for budget in self._get_collection().find(query).sort("category", 1):
            budgets.append(self._serialize(budget))
        return budgets

    async def get_by_category(self, user_id: str, category: str, month: int, year: int) -> Optional[dict]:
        budget = await self._get_collection().find_one({
            "userId": user_id,
            "category": category,
            "month": month,
            "year": year,
        })
        if budget:
            return self._serialize(budget)
        return None

    async def update(self, budget_id: str, user_id: str, data: dict) -> Optional[dict]:
        result = await self._get_collection().update_one(
            {"_id": ObjectId(budget_id), "userId": user_id},
            {"$set": data},
        )
        if result.modified_count:
            return await self.get_by_id(budget_id, user_id)
        return None

    async def update_spent(self, user_id: str, category: str, amount: float, month: int, year: int):
        await self._get_collection().update_one(
            {"userId": user_id, "category": category, "month": month, "year": year},
            {"$inc": {"currentSpent": amount}},
        )

    async def delete(self, budget_id: str, user_id: str) -> bool:
        result = await self._get_collection().delete_one(
            {"_id": ObjectId(budget_id), "userId": user_id}
        )
        return result.deleted_count > 0


budget_repository = BudgetRepository()
