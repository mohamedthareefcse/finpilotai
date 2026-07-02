import asyncio
from motor.motor_asyncio import AsyncIOMotorClient
import sys
import os

# Add backend to path so we can import app
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from app.core.config import settings

async def main():
    print(f"Connecting to MongoDB at: {settings.MONGODB_URL}")
    print(f"Target Database: {settings.DATABASE_NAME}")
    
    if "<db_password>" in settings.MONGODB_URL:
        print("\n[ERROR] The MONGODB_URL still contains the '<db_password>' placeholder.")
        print("Please replace '<db_password>' in your backend/.env file with your actual database password and run this script again.")
        sys.exit(1)
        
    try:
        client = AsyncIOMotorClient(
            settings.MONGODB_URL,
            serverSelectionTimeoutMS=5000,
            connectTimeoutMS=5000,
        )
        # Test connection
        await client.admin.command("ping")
        print("\n[SUCCESS] Connected to MongoDB successfully!")
        
        database = client[settings.DATABASE_NAME]
        
        print("Creating indexes/collections...")
        await database.users.create_index("email", unique=True)
        await database.transactions.create_index([("userId", 1), ("date", -1)])
        await database.budgets.create_index([("userId", 1), ("month", 1), ("year", 1)])
        await database.savings_goals.create_index("userId")
        await database.notifications.create_index([("userId", 1), ("createdAt", -1)])
        await database.financial_scores.create_index([("userId", 1), ("createdAt", -1)])
        await database.ai_insights.create_index([("userId", 1), ("createdAt", -1)])
        
        print("[SUCCESS] All collections and indexes created successfully!")
        client.close()
    except Exception as e:
        print(f"\n[ERROR] Failed to connect or set up database: {e}")
        print("Please ensure your IP address is whitelisted in MongoDB Atlas under Network Access, and check that your password is correct.")
        sys.exit(1)

if __name__ == "__main__":
    asyncio.run(main())
