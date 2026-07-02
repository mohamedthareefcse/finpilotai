from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.ai.advisor import ai_advisor
from app.schemas.analytics import AIInsightRequest

router = APIRouter(prefix="/api/ai", tags=["AI Advisor"])


@router.post("/chat")
async def chat_with_ai(
    data: AIInsightRequest,
    current_user: dict = Depends(get_current_user),
):
    return await ai_advisor.chat(current_user["id"], data.prompt)


@router.get("/insights")
async def get_past_insights(current_user: dict = Depends(get_current_user)):
    return await ai_advisor.get_insights(current_user["id"])
