from pydantic import BaseModel, Field
from typing import Optional
from datetime import datetime


class SavingsGoalCreate(BaseModel):
    goalName: str = Field(..., min_length=1, max_length=100)
    targetAmount: float = Field(..., gt=0)
    deadline: Optional[datetime] = None


class SavingsGoalUpdate(BaseModel):
    goalName: Optional[str] = Field(None, min_length=1, max_length=100)
    targetAmount: Optional[float] = Field(None, gt=0)
    savedAmount: Optional[float] = Field(None, ge=0)
    deadline: Optional[datetime] = None
    status: Optional[str] = None


class SavingsContribution(BaseModel):
    amount: float = Field(..., gt=0)


class SavingsGoalResponse(BaseModel):
    id: str
    userId: str
    goalName: str
    targetAmount: float
    savedAmount: float = 0
    deadline: Optional[datetime] = None
    status: str = "active"
    createdAt: datetime
    progress: float = 0
    predictedCompletionDate: Optional[str] = None
