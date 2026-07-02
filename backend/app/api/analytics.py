from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.middleware.auth import get_current_user
from app.services.financial_score import financial_score_service
from app.repositories.transaction_repository import transaction_repository

router = APIRouter(prefix="/api/analytics", tags=["Analytics"])


@router.get("/score")
async def get_financial_score(current_user: dict = Depends(get_current_user)):
    return await financial_score_service.calculate(current_user["id"])


@router.get("/monthly-report")
async def get_monthly_report(
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
):
    from datetime import datetime

    if not month:
        month = datetime.utcnow().month
    if not year:
        year = datetime.utcnow().year

    summary = await transaction_repository.get_summary(current_user["id"], month, year)
    categories = await transaction_repository.get_category_breakdown(current_user["id"], month, year)
    trend = await transaction_repository.get_monthly_trend(current_user["id"], 12)

    return {
        "month": month,
        "year": year,
        "summary": summary,
        "categoryBreakdown": categories,
        "monthlyTrend": trend,
    }


@router.get("/category-spending")
async def get_category_spending(
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_repository.get_category_breakdown(
        current_user["id"], month, year
    )


@router.get("/trends")
async def get_trends(
    months: int = Query(6, ge=1, le=24),
    current_user: dict = Depends(get_current_user),
):
    return await transaction_repository.get_monthly_trend(current_user["id"], months)
