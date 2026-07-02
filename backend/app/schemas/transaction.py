from pydantic import BaseModel, Field
from typing import Optional, List
from datetime import datetime


class TransactionCreate(BaseModel):
    type: str = Field(..., pattern="^(income|expense)$")
    amount: float = Field(..., gt=0)
    category: str
    description: str = ""
    paymentMethod: str = "Cash"
    tags: List[str] = []
    date: Optional[datetime] = None
    notes: str = ""


class TransactionUpdate(BaseModel):
    type: Optional[str] = Field(None, pattern="^(income|expense)$")
    amount: Optional[float] = Field(None, gt=0)
    category: Optional[str] = None
    description: Optional[str] = None
    paymentMethod: Optional[str] = None
    tags: Optional[List[str]] = None
    date: Optional[datetime] = None
    notes: Optional[str] = None


class TransactionResponse(BaseModel):
    id: str
    userId: str
    type: str
    amount: float
    category: str
    description: str = ""
    paymentMethod: str = "Cash"
    tags: List[str] = []
    date: datetime
    notes: str = ""
    createdAt: datetime
    updatedAt: datetime


class TransactionFilter(BaseModel):
    type: Optional[str] = None
    category: Optional[str] = None
    startDate: Optional[datetime] = None
    endDate: Optional[datetime] = None
    minAmount: Optional[float] = None
    maxAmount: Optional[float] = None
    search: Optional[str] = None
    page: int = 1
    limit: int = 20


class TransactionSummary(BaseModel):
    totalIncome: float = 0
    totalExpenses: float = 0
    savings: float = 0
    transactionCount: int = 0
    categoryBreakdown: dict = {}
    monthlyTrend: list = []
