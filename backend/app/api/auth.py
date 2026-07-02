from fastapi import APIRouter, Depends

from app.middleware.auth import get_current_user
from app.services.auth_service import auth_service
from app.schemas.user import UserCreate, UserLogin, UserUpdate, UserResponse, TokenResponse

router = APIRouter(prefix="/api/auth", tags=["Authentication"])


@router.post("/register", response_model=TokenResponse)
async def register(user_data: UserCreate):
    return await auth_service.register(user_data)


@router.post("/login", response_model=TokenResponse)
async def login(credentials: UserLogin):
    return await auth_service.login(credentials)


@router.get("/me", response_model=UserResponse)
async def get_profile(current_user: dict = Depends(get_current_user)):
    return await auth_service.get_profile(current_user)


@router.put("/me", response_model=UserResponse)
async def update_profile(
    update_data: UserUpdate,
    current_user: dict = Depends(get_current_user),
):
    return await auth_service.update_profile(
        current_user["id"], update_data.model_dump(exclude_unset=True)
    )
