from fastapi import APIRouter, Depends, Query
from typing import Optional
from datetime import datetime

from app.middleware.auth import get_current_user
from app.services.budget_service import budget_service
from app.schemas.budget import BudgetCreate, BudgetUpdate

router = APIRouter(prefix="/api/budgets", tags=["Budgets"])


@router.post("")
async def create_budget(
    data: BudgetCreate,
    current_user: dict = Depends(get_current_user),
):
    return await budget_service.create(current_user["id"], data.model_dump())


@router.get("")
async def get_budgets(
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
):
    return await budget_service.get_all(current_user["id"], month, year)


@router.put("/{budget_id}")
async def update_budget(
    budget_id: str,
    data: BudgetUpdate,
    current_user: dict = Depends(get_current_user),
):
    return await budget_service.update(
        budget_id, current_user["id"], data.model_dump(exclude_unset=True)
    )


@router.delete("/{budget_id}")
async def delete_budget(
    budget_id: str,
    current_user: dict = Depends(get_current_user),
):
    await budget_service.delete(budget_id, current_user["id"])
    return {"message": "Budget deleted successfully"}
