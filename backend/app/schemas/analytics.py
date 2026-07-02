from pydantic import BaseModel
from typing import Optional, List
from datetime import datetime


class NotificationResponse(BaseModel):
    id: str
    userId: str
    title: str
    message: str
    read: bool = False
    type: str = "info"
    createdAt: datetime


class FinancialScoreResponse(BaseModel):
    score: int = 0
    rating: str = "N/A"
    savingsRatio: float = 0
    budgetAdherence: float = 0
    spendingConsistency: float = 0
    recommendations: List[str] = []
    createdAt: Optional[datetime] = None


class AIInsightRequest(BaseModel):
    prompt: str


class AIInsightResponse(BaseModel):
    id: str
    prompt: str
    response: str
    createdAt: datetime


class MonthlyReport(BaseModel):
    month: int
    year: int
    totalIncome: float = 0
    totalExpenses: float = 0
    savings: float = 0
    topCategories: list = []
    budgetPerformance: list = []
    savingsProgress: list = []
