from datetime import datetime
from typing import Optional


class SavingsGoalModel:
    """Savings goal document structure for MongoDB."""

    STATUSES = ["active", "completed", "paused", "cancelled"]

    def __init__(
        self,
        user_id: str,
        goal_name: str,
        target_amount: float,
        saved_amount: float = 0.0,
        deadline: Optional[datetime] = None,
        status: str = "active",
        created_at: Optional[datetime] = None,
        _id: Optional[str] = None,
    ):
        self.user_id = user_id
        self.goal_name = goal_name
        self.target_amount = target_amount
        self.saved_amount = saved_amount
        self.deadline = deadline
        self.status = status
        self.created_at = created_at or datetime.utcnow()
        if _id:
            self._id = _id

    def to_dict(self) -> dict:
        data = {
            "userId": self.user_id,
            "goalName": self.goal_name,
            "targetAmount": self.target_amount,
            "savedAmount": self.saved_amount,
            "deadline": self.deadline,
            "status": self.status,
            "createdAt": self.created_at,
        }
        if hasattr(self, "_id"):
            data["_id"] = self._id
        return data
