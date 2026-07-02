from datetime import datetime
from bson import ObjectId

from app.database.connection import get_database


class NotificationService:
    @staticmethod
    def _get_collection():
        return get_database().notifications

    @staticmethod
    def _serialize(notif: dict) -> dict:
        if notif and "_id" in notif:
            notif["id"] = str(notif.pop("_id"))
        return notif

    async def create(self, user_id: str, title: str, message: str, type: str = "info") -> dict:
        notif = {
            "userId": user_id,
            "title": title,
            "message": message,
            "read": False,
            "type": type,
            "createdAt": datetime.utcnow(),
        }
        result = await self._get_collection().insert_one(notif)
        notif["_id"] = result.inserted_id
        return self._serialize(notif)

    async def get_all(self, user_id: str, unread_only: bool = False) -> list:
        query = {"userId": user_id}
        if unread_only:
            query["read"] = False

        notifications = []
        cursor = self._get_collection().find(query).sort("createdAt", -1).limit(50)
        async for notif in cursor:
            notifications.append(self._serialize(notif))
        return notifications

    async def get_unread_count(self, user_id: str) -> int:
        return await self._get_collection().count_documents(
            {"userId": user_id, "read": False}
        )

    async def mark_as_read(self, notification_id: str, user_id: str) -> bool:
        result = await self._get_collection().update_one(
            {"_id": ObjectId(notification_id), "userId": user_id},
            {"$set": {"read": True}},
        )
        return result.modified_count > 0

    async def mark_all_read(self, user_id: str) -> int:
        result = await self._get_collection().update_many(
            {"userId": user_id, "read": False},
            {"$set": {"read": True}},
        )
        return result.modified_count

    async def delete(self, notification_id: str, user_id: str) -> bool:
        result = await self._get_collection().delete_one(
            {"_id": ObjectId(notification_id), "userId": user_id}
        )
        return result.deleted_count > 0


notification_service = NotificationService()
