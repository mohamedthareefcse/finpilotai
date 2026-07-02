from datetime import datetime
from typing import Optional


class UserModel:
    """User document structure for MongoDB."""

    def __init__(
        self,
        name: str,
        email: str,
        password: str,
        avatar: str = "",
        currency: str = "INR",
        created_at: Optional[datetime] = None,
        updated_at: Optional[datetime] = None,
        _id: Optional[str] = None,
    ):
        self.name = name
        self.email = email
        self.password = password
        self.avatar = avatar
        self.currency = currency
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()
        if _id:
            self._id = _id

    def to_dict(self) -> dict:
        data = {
            "name": self.name,
            "email": self.email,
            "password": self.password,
            "avatar": self.avatar,
            "currency": self.currency,
            "createdAt": self.created_at,
            "updatedAt": self.updated_at,
        }
        if hasattr(self, "_id"):
            data["_id"] = self._id
        return data
