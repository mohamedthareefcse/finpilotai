from typing import Optional
from datetime import datetime
from bson import ObjectId

from app.database.connection import get_database


class UserRepository:
    @staticmethod
    def _get_collection():
        return get_database().users

    @staticmethod
    def _serialize(user: dict) -> dict:
        if user:
            user["id"] = str(user.pop("_id"))
        return user

    async def create(self, user_data: dict) -> dict:
        user_data["createdAt"] = datetime.utcnow()
        user_data["updatedAt"] = datetime.utcnow()
        result = await self._get_collection().insert_one(user_data)
        user_data["_id"] = result.inserted_id
        return self._serialize(user_data)

    async def get_by_email(self, email: str) -> Optional[dict]:
        user = await self._get_collection().find_one({"email": email})
        if user:
            return self._serialize(user)
        return None

    async def get_by_id(self, user_id: str) -> Optional[dict]:
        user = await self._get_collection().find_one({"_id": ObjectId(user_id)})
        if user:
            return self._serialize(user)
        return None

    async def update(self, user_id: str, update_data: dict) -> Optional[dict]:
        update_data["updatedAt"] = datetime.utcnow()
        await self._get_collection().update_one(
            {"_id": ObjectId(user_id)}, {"$set": update_data}
        )
        return await self.get_by_id(user_id)


user_repository = UserRepository()
