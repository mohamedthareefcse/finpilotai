from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class BudgetCreate(BaseModel):
    category: str
    monthlyLimit: float = Field(..., gt=0)
    month: int = Field(..., ge=1, le=12)
    year: int = Field(..., ge=2020, le=2099)


class BudgetUpdate(BaseModel):
    monthlyLimit: Optional[float] = Field(None, gt=0)
    category: Optional[str] = None


class BudgetResponse(BaseModel):
    id: str
    userId: str
    category: str
    monthlyLimit: float
    currentSpent: float = 0
    month: int
    year: int
    createdAt: datetime
    percentUsed: float = 0
    remaining: float = 0
    status: str = "on_track"  # on_track, warning, exceeded
