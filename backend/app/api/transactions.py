from fastapi import APIRouter, Depends, Query
from typing import Optional

from app.middleware.auth import get_current_user
from app.services.transaction_service import transaction_service

router = APIRouter(prefix="/api/transactions", tags=["Transactions"])


@router.post("")
async def create_transaction(
    data: dict,
    current_user: dict = Depends(get_current_user),
):
    from app.schemas.transaction import TransactionCreate
    txn_data = TransactionCreate(**data)
    return await transaction_service.create(current_user["id"], txn_data)


@router.get("")
async def get_transactions(
    page: int = Query(1, ge=1),
    limit: int = Query(20, ge=1, le=100),
    type: Optional[str] = None,
    category: Optional[str] = None,
    startDate: Optional[str] = None,
    endDate: Optional[str] = None,
    minAmount: Optional[float] = None,
    maxAmount: Optional[float] = None,
    search: Optional[str] = None,
    current_user: dict = Depends(get_current_user),
):
    from datetime import datetime

    filters = {}
    if type:
        filters["type"] = type
    if category:
        filters["category"] = category
    if startDate:
        filters["startDate"] = datetime.fromisoformat(startDate)
    if endDate:
        filters["endDate"] = datetime.fromisoformat(endDate)
    if minAmount is not None:
        filters["minAmount"] = minAmount
    if maxAmount is not None:
        filters["maxAmount"] = maxAmount
    if search:
        filters["search"] = search

    return await transaction_service.get_all(current_user["id"], filters, page, limit)


@router.get("/summary")
async def get_summary(
    month: Optional[int] = None,
    year: Optional[int] = None,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.get_summary(current_user["id"], month, year)


@router.get("/recent")
async def get_recent(
    limit: int = Query(5, ge=1, le=20),
    current_user: dict = Depends(get_current_user),
):
    from app.repositories.transaction_repository import transaction_repository
    return await transaction_repository.get_recent(current_user["id"], limit)


@router.get("/categories")
async def get_categories():
    from app.models.transaction import TransactionModel
    return {"categories": TransactionModel.CATEGORIES}


@router.get("/{transaction_id}")
async def get_transaction(
    transaction_id: str,
    current_user: dict = Depends(get_current_user),
):
    return await transaction_service.get_by_id(transaction_id, current_user["id"])


@router.put("/{transaction_id}")
async def update_transaction(
    transaction_id: str,
    data: dict,
    current_user: dict = Depends(get_current_user),
):
    from app.schemas.transaction import TransactionUpdate
    update_data = TransactionUpdate(**data)
    return await transaction_service.update(transaction_id, current_user["id"], update_data)


@router.delete("/{transaction_id}")
async def delete_transaction(
    transaction_id: str,
    current_user: dict = Depends(get_current_user),
):
    await transaction_service.delete(transaction_id, current_user["id"])
    return {"message": "Transaction deleted successfully"}
