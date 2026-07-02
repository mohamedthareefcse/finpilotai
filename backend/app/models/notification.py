from datetime import datetime
from typing import Optional, List


class NotificationModel:
    """Notification document structure for MongoDB."""

    def __init__(
        self,
        user_id: str,
        title: str,
        message: str,
        read: bool = False,
        type: str = "info",  # info, warning, success, error
        created_at: Optional[datetime] = None,
        _id: Optional[str] = None,
    ):
        self.user_id = user_id
        self.title = title
        self.message = message
        self.read = read
        self.type = type
        self.created_at = created_at or datetime.utcnow()
        if _id:
            self._id = _id

    def to_dict(self) -> dict:
        data = {
            "userId": self.user_id,
            "title": self.title,
            "message": self.message,
            "read": self.read,
            "type": self.type,
            "createdAt": self.created_at,
        }
        if hasattr(self, "_id"):
            data["_id"] = self._id
        return data
