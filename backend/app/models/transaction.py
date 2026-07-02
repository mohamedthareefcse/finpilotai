from datetime import datetime
from typing import Optional, List


class TransactionModel:
    """Transaction document structure for MongoDB."""

    CATEGORIES = [
        "Food & Dining",
        "Shopping",
        "Transportation",
        "Entertainment",
        "Bills & Utilities",
        "Healthcare",
        "Education",
        "Travel",
        "Groceries",
        "Rent",
        "Salary",
        "Freelance",
        "Investment",
        "Gift",
        "Other Income",
        "Other Expense",
    ]

    PAYMENT_METHODS = [
        "Cash",
        "Credit Card",
        "Debit Card",
        "UPI",
        "Net Banking",
        "Wallet",
        "Other",
    ]

    def __init__(
        self,
        user_id: str,
        type: str,  # "income" or "expense"
        amount: float,
        category: str,
        description: str = "",
        payment_method: str = "Cash",
        tags: Optional[List[str]] = None,
        date: Optional[datetime] = None,
        notes: str = "",
        created_at: Optional[datetime] = None,
        updated_at: Optional[datetime] = None,
        _id: Optional[str] = None,
    ):
        self.user_id = user_id
        self.type = type
        self.amount = amount
        self.category = category
        self.description = description
        self.payment_method = payment_method
        self.tags = tags or []
        self.date = date or datetime.utcnow()
        self.notes = notes
        self.created_at = created_at or datetime.utcnow()
        self.updated_at = updated_at or datetime.utcnow()
        if _id:
            self._id = _id

    def to_dict(self) -> dict:
        data = {
            "userId": self.user_id,
            "type": self.type,
            "amount": self.amount,
            "category": self.category,
            "description": self.description,
            "paymentMethod": self.payment_method,
            "tags": self.tags,
            "date": self.date,
            "notes": self.notes,
            "createdAt": self.created_at,
            "updatedAt": self.updated_at,
        }
        if hasattr(self, "_id"):
            data["_id"] = self._id
        return data
