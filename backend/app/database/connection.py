import sys
from datetime import datetime
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase
from pymongo.errors import ServerSelectionTimeoutError
from app.core.config import settings

client: AsyncIOMotorClient = None
database = None
is_mock = False


class MockResult:
    def __init__(self, inserted_id=None, modified_count=0, deleted_count=0):
        self.inserted_id = inserted_id
        self.modified_count = modified_count
        self.deleted_count = deleted_count


class MockCursor:
    def __init__(self, data):
        self.data = data
        self._index = 0

    def sort(self, key, direction=-1):
        try:
            self.data.sort(
                key=lambda x: x.get(key, datetime.min) if key == "date" else x.get(key),
                reverse=(direction == -1),
            )
        except Exception:
            pass
        return self

    def skip(self, n):
        self.data = self.data[n:]
        return self

    def limit(self, n):
        self.data = self.data[:n]
        return self

    def __aiter__(self):
        return self

    async def __anext__(self):
        if self._index < len(self.data):
            val = self.data[self._index]
            self._index += 1
            return val
        raise StopAsyncIteration


class MockCollection:
    def __init__(self):
        self.docs = []

    async def create_index(self, *args, **kwargs):
        return None

    async def insert_one(self, doc):
        if "_id" not in doc:
            doc["_id"] = ObjectId()
        new_doc = dict(doc)
        self.docs.append(new_doc)
        return MockResult(inserted_id=new_doc["_id"])

    async def find_one(self, filter_dict):
        for doc in self.docs:
            if self._matches(doc, filter_dict):
                return dict(doc)
        return None

    async def count_documents(self, filter_dict):
        count = 0
        for doc in self.docs:
            if self._matches(doc, filter_dict):
                count += 1
        return count

    def find(self, filter_dict):
        matched = []
        for doc in self.docs:
            if self._matches(doc, filter_dict):
                matched.append(dict(doc))
        return MockCursor(matched)

    async def update_one(self, filter_dict, update_dict):
        modified = 0
        for doc in self.docs:
            if self._matches(doc, filter_dict):
                if "$set" in update_dict:
                    doc.update(update_dict["$set"])
                    modified = 1
                if "$inc" in update_dict:
                    for k, v in update_dict["$inc"].items():
                        doc[k] = doc.get(k, 0) + v
                    modified = 1
                break
        return MockResult(modified_count=modified)

    async def update_many(self, filter_dict, update_dict):
        modified = 0
        for doc in self.docs:
            if self._matches(doc, filter_dict):
                if "$set" in update_dict:
                    doc.update(update_dict["$set"])
                    modified += 1
                if "$inc" in update_dict:
                    for k, v in update_dict["$inc"].items():
                        doc[k] = doc.get(k, 0) + v
                    modified += 1
        return MockResult(modified_count=modified)

    async def delete_one(self, filter_dict):
        deleted = 0
        for i, doc in enumerate(self.docs):
            if self._matches(doc, filter_dict):
                self.docs.pop(i)
                deleted = 1
                break
        return MockResult(deleted_count=deleted)

    def _matches(self, doc, filter_dict) -> bool:
        for k, v in filter_dict.items():
            if k == "$or":
                any_match = False
                for cond in v:
                    if all(
                        self._match_val(doc.get(sub_k), sub_v)
                        for sub_k, sub_v in cond.items()
                    ):
                        any_match = True
                        break
                if not any_match:
                    return False
                continue

            doc_val = doc.get(k)
            if not self._match_val(doc_val, v):
                return False
        return True

    def _match_val(self, doc_val, filter_val) -> bool:
        if isinstance(filter_val, dict):
            for op, val in filter_val.items():
                if op == "$gte" and not (doc_val is not None and doc_val >= val):
                    return False
                if op == "$lte" and not (doc_val is not None and doc_val <= val):
                    return False
                if op == "$gt" and not (doc_val is not None and doc_val > val):
                    return False
                if op == "$lt" and not (doc_val is not None and doc_val < val):
                    return False
                if op == "$regex":
                    import re
                    pattern = val
                    options = filter_val.get("$options", "")
                    flags = 0
                    if "i" in options:
                        flags |= re.IGNORECASE
                    if not (
                        isinstance(doc_val, str) and re.search(pattern, doc_val, flags)
                    ):
                        return False
            return True
        return doc_val == filter_val

    def aggregate(self, pipeline):
        results = [dict(d) for d in self.docs]

        for stage in pipeline:
            if "$match" in stage:
                match_filter = stage["$match"]
                results = [r for r in results if self._matches(r, match_filter)]
            elif "$group" in stage:
                group_config = stage["$group"]
                group_id_expr = group_config["_id"]

                groups = {}
                for r in results:
                    if isinstance(group_id_expr, str) and group_id_expr.startswith("$"):
                        group_key = r.get(group_id_expr[1:])
                    elif isinstance(group_id_expr, dict):
                        g_key_parts = {}
                        for gk, gv in group_id_expr.items():
                            if isinstance(gv, dict):
                                if "$year" in gv:
                                    field = gv["$year"][1:]
                                    val = r.get(field)
                                    g_key_parts[gk] = (
                                        val.year if isinstance(val, datetime) else 2025
                                    )
                                elif "$month" in gv:
                                    field = gv["$month"][1:]
                                    val = r.get(field)
                                    g_key_parts[gk] = (
                                        val.month if isinstance(val, datetime) else 1
                                    )
                            else:
                                g_key_parts[gk] = (
                                    r.get(gv[1:])
                                    if isinstance(gv, str) and gv.startswith("$")
                                    else gv
                                )
                        group_key = tuple(sorted(g_key_parts.items()))
                    else:
                        group_key = group_id_expr

                    if group_key not in groups:
                        groups[group_key] = []
                    groups[group_key].append(r)

                new_results = []
                for k, group_docs in groups.items():
                    agg_record = {}
                    if isinstance(k, tuple):
                        agg_record["_id"] = dict(k)
                    else:
                        agg_record["_id"] = k

                    for field, expr in group_config.items():
                        if field == "_id":
                            continue
                        if isinstance(expr, dict):
                            if "$sum" in expr:
                                sum_expr = expr["$sum"]
                                if isinstance(sum_expr, (int, float)):
                                    agg_record[field] = len(group_docs) * sum_expr
                                elif isinstance(sum_expr, str) and sum_expr.startswith(
                                    "$"
                                ):
                                    agg_record[field] = sum(
                                        doc.get(sum_expr[1:], 0) for doc in group_docs
                                    )
                    new_results.append(agg_record)
                results = new_results

            elif "$sort" in stage:
                sort_config = stage["$sort"]
                for sort_k, sort_dir in sort_config.items():
                    results.sort(
                        key=lambda x: x.get(sort_k, 0), reverse=(sort_dir == -1)
                    )

        return MockCursor(results)


class MockDatabase:
    def __init__(self):
        self.collections = {}

    def __getattr__(self, name):
        if name not in self.collections:
            self.collections[name] = MockCollection()
        return self.collections[name]

    def __getitem__(self, name):
        return getattr(self, name)


async def connect_to_mongodb():
    global client, database, is_mock
    try:
        # Create client with small timeouts to fail quickly on local connection issues
        client = AsyncIOMotorClient(
            settings.MONGODB_URL,
            serverSelectionTimeoutMS=2000,
            connectTimeoutMS=2000,
        )
        database = client[settings.DATABASE_NAME]

        # Trigger quick connection test
        await client.admin.command("ping")

        # Create indexes
        await database.users.create_index("email", unique=True)
        await database.transactions.create_index([("userId", 1), ("date", -1)])
        await database.budgets.create_index(
            [("userId", 1), ("month", 1), ("year", 1)]
        )
        await database.savings_goals.create_index("userId")
        await database.notifications.create_index([("userId", 1), ("createdAt", -1)])
        await database.financial_scores.create_index([("userId", 1), ("createdAt", -1)])
        await database.ai_insights.create_index([("userId", 1), ("createdAt", -1)])

        is_mock = False
        print(f"[SUCCESS] Connected to MongoDB Atlas: {settings.DATABASE_NAME}")

    except (ServerSelectionTimeoutError, Exception) as e:
        is_mock = True
        database = MockDatabase()
        print(
            "[WARNING] MongoDB connection failed. Falling back to In-Memory mock database for demo presentation!"
        )


async def close_mongodb_connection():
    global client
    if client and not is_mock:
        client.close()
        print("[CLOSED] MongoDB connection closed")


def get_database():
    return database
