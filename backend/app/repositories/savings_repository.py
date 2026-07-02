from typing import Optional, List
from datetime import datetime
from bson import ObjectId

from app.database.connection import get_database


class SavingsRepository:
    @staticmethod
    def _get_collection():
        return get_database().savings_goals

    @staticmethod
    def _serialize(goal: dict) -> dict:
        if goal and "_id" in goal:
            goal["id"] = str(goal.pop("_id"))
        return goal

    async def create(self, data: dict) -> dict:
        data["createdAt"] = datetime.utcnow()
        data["savedAmount"] = 0
        data["status"] = "active"
        result = await self._get_collection().insert_one(data)
        data["_id"] = result.inserted_id
        return self._serialize(data)

    async def get_by_id(self, goal_id: str, user_id: str) -> Optional[dict]:
        goal = await self._get_collection().find_one(
            {"_id": ObjectId(goal_id), "userId": user_id}
        )
        if goal:
            return self._serialize(goal)
        return None

    async def get_all(self, user_id: str, status: str = None) -> List[dict]:
        query = {"userId": user_id}
        if status:
            query["status"] = status
        goals = []
        async for goal in self._get_collection().find(query).sort("createdAt", -1):
            goals.append(self._serialize(goal))
        return goals

    async def update(self, goal_id: str, user_id: str, data: dict) -> Optional[dict]:
        result = await self._get_collection().update_one(
            {"_id": ObjectId(goal_id), "userId": user_id},
            {"$set": data},
        )
        if result.modified_count:
            return await self.get_by_id(goal_id, user_id)
        return None

    async def add_contribution(self, goal_id: str, user_id: str, amount: float) -> Optional[dict]:
        result = await self._get_collection().update_one(
            {"_id": ObjectId(goal_id), "userId": user_id},
            {"$inc": {"savedAmount": amount}},
        )
        if result.modified_count:
            goal = await self.get_by_id(goal_id, user_id)
            if goal and goal["savedAmount"] >= goal["targetAmount"]:
                await self._get_collection().update_one(
                    {"_id": ObjectId(goal_id)},
                    {"$set": {"status": "completed"}},
                )
                goal["status"] = "completed"
            return goal
        return None

    async def delete(self, goal_id: str, user_id: str) -> bool:
        result = await self._get_collection().delete_one(
            {"_id": ObjectId(goal_id), "userId": user_id}
        )
        return result.deleted_count > 0


savings_repository = SavingsRepository()
