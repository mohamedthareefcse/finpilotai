from datetime import datetime
from typing import Optional


class BudgetModel:
    """Budget document structure for MongoDB."""

    def __init__(
        self,
        user_id: str,
        category: str,
        monthly_limit: float,
        current_spent: float = 0.0,
        month: int = 1,
        year: int = 2025,
        created_at: Optional[datetime] = None,
        _id: Optional[str] = None,
    ):
        self.user_id = user_id
        self.category = category
        self.monthly_limit = monthly_limit
        self.current_spent = current_spent
        self.month = month
        self.year = year
        self.created_at = created_at or datetime.utcnow()
        if _id:
            self._id = _id

    def to_dict(self) -> dict:
        data = {
            "userId": self.user_id,
            "category": self.category,
            "monthlyLimit": self.monthly_limit,
            "currentSpent": self.current_spent,
            "month": self.month,
            "year": self.year,
            "createdAt": self.created_at,
        }
        if hasattr(self, "_id"):
            data["_id"] = self._id
        return data
