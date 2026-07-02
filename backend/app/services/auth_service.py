from fastapi import HTTPException, status

from app.core.security import hash_password, verify_password, create_access_token
from app.repositories.user_repository import user_repository
from app.schemas.user import UserCreate, UserLogin


class AuthService:
    async def register(self, user_data: UserCreate) -> dict:
        existing = await user_repository.get_by_email(user_data.email)
        if existing:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Email already registered",
            )

        hashed_pw = hash_password(user_data.password)
        user_dict = {
            "name": user_data.name,
            "email": user_data.email,
            "password": hashed_pw,
            "avatar": "",
            "currency": user_data.currency,
        }

        user = await user_repository.create(user_dict)
        token = create_access_token({"sub": user["id"]})

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "avatar": user.get("avatar", ""),
                "currency": user.get("currency", "INR"),
                "createdAt": user["createdAt"],
            },
        }

    async def login(self, credentials: UserLogin) -> dict:
        user = await user_repository.get_by_email(credentials.email)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        if not verify_password(credentials.password, user["password"]):
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Invalid email or password",
            )

        token = create_access_token({"sub": user["id"]})

        return {
            "access_token": token,
            "token_type": "bearer",
            "user": {
                "id": user["id"],
                "name": user["name"],
                "email": user["email"],
                "avatar": user.get("avatar", ""),
                "currency": user.get("currency", "INR"),
                "createdAt": user["createdAt"],
            },
        }

    async def get_profile(self, user: dict) -> dict:
        return {
            "id": user["id"],
            "name": user["name"],
            "email": user["email"],
            "avatar": user.get("avatar", ""),
            "currency": user.get("currency", "INR"),
            "createdAt": user["createdAt"],
        }

    async def update_profile(self, user_id: str, update_data: dict) -> dict:
        filtered = {k: v for k, v in update_data.items() if v is not None}
        if not filtered:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="No data to update",
            )

        updated = await user_repository.update(user_id, filtered)
        return {
            "id": updated["id"],
            "name": updated["name"],
            "email": updated["email"],
            "avatar": updated.get("avatar", ""),
            "currency": updated.get("currency", "INR"),
            "createdAt": updated["createdAt"],
        }


auth_service = AuthService()
