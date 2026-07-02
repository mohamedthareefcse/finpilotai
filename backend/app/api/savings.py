from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.services.savings_service import savings_service
from app.schemas.savings_goal import SavingsGoalCreate, SavingsGoalUpdate, SavingsContribution

router = APIRouter(prefix="/api/savings-goals", tags=["Savings Goals"])


@router.post("")
async def create_goal(
    data: SavingsGoalCreate,
    current_user: dict = Depends(get_current_user),
):
    return await savings_service.create(current_user["id"], data.model_dump())


@router.get("")
async def get_goals(current_user: dict = Depends(get_current_user)):
    return await savings_service.get_all(current_user["id"])


@router.get("/{goal_id}")
async def get_goal(
    goal_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await savings_service.get_by_id(goal_id, current_user["id"])


@router.put("/{goal_id}")
async def update_goal(
    goal_id: str,
    data: SavingsGoalUpdate,
    current_user: dict = Depends(get_current_user),
):
    return await savings_service.update(
        goal_id, current_user["id"], data.model_dump(exclude_unset=True)
    )


@router.post("/{goal_id}/contribute")
async def contribute_to_goal(
    goal_id: str,
    data: SavingsContribution,
    current_user: dict = Depends(get_current_user),
):
    return await savings_service.contribute(goal_id, current_user["id"], data.amount)


@router.delete("/{goal_id}")
async def delete_goal(
    goal_id: str,
    current_user: dict = Depends(get_current_user),
):
    await savings_service.delete(goal_id, current_user["id"])
    return {"message": "Savings goal deleted successfully"}
