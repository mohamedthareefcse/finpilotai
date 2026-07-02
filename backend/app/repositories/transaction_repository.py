from typing import Optional, List
from datetime import datetime
from bson import ObjectId

from app.database.connection import get_database


class TransactionRepository:
    @staticmethod
    def _get_collection():
        return get_database().transactions

    @staticmethod
    def _serialize(transaction: dict) -> dict:
        if transaction and "_id" in transaction:
            transaction["id"] = str(transaction.pop("_id"))
        return transaction

    async def create(self, data: dict) -> dict:
        data["createdAt"] = datetime.utcnow()
        data["updatedAt"] = datetime.utcnow()
        result = await self._get_collection().insert_one(data)
        data["_id"] = result.inserted_id
        return self._serialize(data)

    async def get_by_id(self, transaction_id: str, user_id: str) -> Optional[dict]:
        txn = await self._get_collection().find_one(
            {"_id": ObjectId(transaction_id), "userId": user_id}
        )
        if txn:
            return self._serialize(txn)
        return None

    async def get_all(
        self,
        user_id: str,
        filters: dict = None,
        page: int = 1,
        limit: int = 20,
    ) -> tuple:
        query = {"userId": user_id}

        if filters:
            if filters.get("type"):
                query["type"] = filters["type"]
            if filters.get("category"):
                query["category"] = filters["category"]
            if filters.get("startDate") or filters.get("endDate"):
                date_query = {}
                if filters.get("startDate"):
                    date_query["$gte"] = filters["startDate"]
                if filters.get("endDate"):
                    date_query["$lte"] = filters["endDate"]
                query["date"] = date_query
            if filters.get("minAmount") is not None or filters.get("maxAmount") is not None:
                amount_query = {}
                if filters.get("minAmount") is not None:
                    amount_query["$gte"] = filters["minAmount"]
                if filters.get("maxAmount") is not None:
                    amount_query["$lte"] = filters["maxAmount"]
                query["amount"] = amount_query
            if filters.get("search"):
                query["$or"] = [
                    {"description": {"$regex": filters["search"], "$options": "i"}},
                    {"category": {"$regex": filters["search"], "$options": "i"}},
                    {"notes": {"$regex": filters["search"], "$options": "i"}},
                ]

        total = await self._get_collection().count_documents(query)
        skip = (page - 1) * limit
        cursor = (
            self._get_collection()
            .find(query)
            .sort("date", -1)
            .skip(skip)
            .limit(limit)
        )
        transactions = []
        async for txn in cursor:
            transactions.append(self._serialize(txn))

        return transactions, total

    async def update(self, transaction_id: str, user_id: str, data: dict) -> Optional[dict]:
        data["updatedAt"] = datetime.utcnow()
        result = await self._get_collection().update_one(
            {"_id": ObjectId(transaction_id), "userId": user_id},
            {"$set": data},
        )
        if result.modified_count:
            return await self.get_by_id(transaction_id, user_id)
        return None

    async def delete(self, transaction_id: str, user_id: str) -> bool:
        result = await self._get_collection().delete_one(
            {"_id": ObjectId(transaction_id), "userId": user_id}
        )
        return result.deleted_count > 0

    async def get_summary(self, user_id: str, month: int = None, year: int = None) -> dict:
        match_stage = {"userId": user_id}
        if month and year:
            from datetime import datetime as dt
            start = dt(year, month, 1)
            if month == 12:
                end = dt(year + 1, 1, 1)
            else:
                end = dt(year, month + 1, 1)
            match_stage["date"] = {"$gte": start, "$lt": end}

        pipeline = [
            {"$match": match_stage},
            {
                "$group": {
                    "_id": "$type",
                    "total": {"$sum": "$amount"},
                    "count": {"$sum": 1},
                }
            },
        ]
        results = {}
        async for doc in self._get_collection().aggregate(pipeline):
            results[doc["_id"]] = {"total": doc["total"], "count": doc["count"]}

        total_income = results.get("income", {}).get("total", 0)
        total_expenses = results.get("expense", {}).get("total", 0)

        return {
            "totalIncome": total_income,
            "totalExpenses": total_expenses,
            "savings": total_income - total_expenses,
            "transactionCount": sum(r.get("count", 0) for r in results.values()),
        }

    async def get_category_breakdown(self, user_id: str, month: int = None, year: int = None) -> list:
        match_stage = {"userId": user_id, "type": "expense"}
        if month and year:
            from datetime import datetime as dt
            start = dt(year, month, 1)
            if month == 12:
                end = dt(year + 1, 1, 1)
            else:
                end = dt(year, month + 1, 1)
            match_stage["date"] = {"$gte": start, "$lt": end}

        pipeline = [
            {"$match": match_stage},
            {
                "$group": {
                    "_id": "$category",
                    "total": {"$sum": "$amount"},
                    "count": {"$sum": 1},
                }
            },
            {"$sort": {"total": -1}},
        ]
        results = []
        async for doc in self._get_collection().aggregate(pipeline):
            results.append({
                "category": doc["_id"],
                "total": doc["total"],
                "count": doc["count"],
            })
        return results

    async def get_monthly_trend(self, user_id: str, months: int = 6) -> list:
        from datetime import datetime as dt, timedelta
        now = dt.utcnow()
        start = dt(now.year, now.month, 1)
        for _ in range(months - 1):
            if start.month == 1:
                start = dt(start.year - 1, 12, 1)
            else:
                start = dt(start.year, start.month - 1, 1)

        pipeline = [
            {"$match": {"userId": user_id, "date": {"$gte": start}}},
            {
                "$group": {
                    "_id": {
                        "year": {"$year": "$date"},
                        "month": {"$month": "$date"},
                        "type": "$type",
                    },
                    "total": {"$sum": "$amount"},
                }
            },
            {"$sort": {"_id.year": 1, "_id.month": 1}},
        ]

        monthly_data = {}
        async for doc in self._get_collection().aggregate(pipeline):
            key = f"{doc['_id']['year']}-{doc['_id']['month']:02d}"
            if key not in monthly_data:
                monthly_data[key] = {"month": key, "income": 0, "expense": 0}
            monthly_data[key][doc["_id"]["type"]] = doc["total"]

        return list(monthly_data.values())

    async def get_recent(self, user_id: str, limit: int = 5) -> list:
        cursor = (
            self._get_collection()
            .find({"userId": user_id})
            .sort("date", -1)
            .limit(limit)
        )
        transactions = []
        async for txn in cursor:
            transactions.append(self._serialize(txn))
        return transactions


transaction_repository = TransactionRepository()
