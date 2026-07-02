from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.database.connection import connect_to_mongodb, close_mongodb_connection
from app.api.auth import router as auth_router
from app.api.transactions import router as transactions_router
from app.api.budgets import router as budgets_router
from app.api.savings import router as savings_router
from app.api.notifications import router as notifications_router
from app.api.analytics import router as analytics_router
from app.api.ai import router as ai_router

app = FastAPI(
    title=settings.APP_NAME,
    description="AI-Powered Personal Finance Assistant API",
    version="1.0.0",
)

# CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.on_event("startup")
async def startup():
    await connect_to_mongodb()


@app.on_event("shutdown")
async def shutdown():
    await close_mongodb_connection()


# Register routers
app.include_router(auth_router)
app.include_router(transactions_router)
app.include_router(budgets_router)
app.include_router(savings_router)
app.include_router(notifications_router)
app.include_router(analytics_router)
app.include_router(ai_router)


@app.get("/")
async def root():
    return {
        "name": settings.APP_NAME,
        "version": "1.0.0",
        "status": "running",
        "docs": "/docs",
    }


@app.get("/health")
async def health():
    return {"status": "healthy"}
