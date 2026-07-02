from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.services.notification_service import notification_service

router = APIRouter(prefix="/api/notifications", tags=["Notifications"])


@router.get("")
async def get_notifications(current_user: dict = Depends(get_current_user)):
    return await notification_service.get_all(current_user["id"])


@router.get("/unread-count")
async def get_unread_count(current_user: dict = Depends(get_current_user)):
    count = await notification_service.get_unread_count(current_user["id"])
    return {"count": count}


@router.put("/{notification_id}/read")
async def mark_as_read(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    await notification_service.mark_as_read(notification_id, current_user["id"])
    return {"message": "Notification marked as read"}


@router.put("/read-all")
async def mark_all_read(current_user: dict = Depends(get_current_user)):
    count = await notification_service.mark_all_read(current_user["id"])
    return {"message": f"{count} notifications marked as read"}


@router.delete("/{notification_id}")
async def delete_notification(
    notification_id: str,
    current_user: dict = Depends(get_current_user),
):
    await notification_service.delete(notification_id, current_user["id"])
    return {"message": "Notification deleted"}
