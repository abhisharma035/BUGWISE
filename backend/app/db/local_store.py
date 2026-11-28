"""Persistent JSON-backed async MongoDB-compatible fallback store.

Used automatically for local development when MongoDB Atlas is unreachable
(e.g., IP not whitelisted or firewall blocking port 27017), or when
``USE_LOCAL_DB=true``. Persists data to ``backend/.local_db.json`` so bugs,
analyses, feedback, users, and settings survive server reloads.
"""

import json
import re
import threading
from datetime import datetime, timezone
from pathlib import Path
from types import SimpleNamespace
from typing import Any

from bson import ObjectId


def _encode(value: Any) -> Any:
    if isinstance(value, ObjectId):
        return {"$oid": str(value)}
    if isinstance(value, datetime):
        dt = value if value.tzinfo else value.replace(tzinfo=timezone.utc)
        return {"$date": dt.isoformat()}
    if isinstance(value, dict):
        return {str(k): _encode(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_encode(v) for v in value]
    return value


def _decode(value: Any) -> Any:
    if isinstance(value, dict):
        if list(value.keys()) == ["$oid"]:
            return ObjectId(value["$oid"])
        if list(value.keys()) == ["$date"]:
            return datetime.fromisoformat(value["$date"])
        return {k: _decode(v) for k, v in value.items()}
    if isinstance(value, list):
        return [_decode(v) for v in value]
    return value


def _get_nested(doc: dict, dotted_key: str) -> Any:
    current: Any = doc
    for part in dotted_key.split("."):
        if not isinstance(current, dict) or part not in current:
            return None
        current = current[part]
    return current


def _set_nested(doc: dict, dotted_key: str, value: Any) -> None:
    parts = dotted_key.split(".")
    current = doc
    for part in parts[:-1]:
        nxt = current.get(part)
        if not isinstance(nxt, dict):
            nxt = {}
            current[part] = nxt
        current = nxt
    current[parts[-1]] = value


def _match_value(actual: Any, condition: Any) -> bool:
    if isinstance(condition, dict) and any(k.startswith("$") for k in condition):
        for op, operand in condition.items():
            if op == "$in":
                if actual not in operand:
                    return False
            elif op == "$ne":
                if actual == operand:
                    return False
            elif op == "$exists":
                exists = actual is not None
                if bool(operand) != exists:
                    return False
            elif op == "$regex":
                flags = re.IGNORECASE if "i" in condition.get("$options", "") else 0
                if not isinstance(actual, str) or not re.search(operand, actual, flags):
                    return False
            elif op == "$options":
                continue
            else:
                raise NotImplementedError(f"Unsupported query operator: {op}")
        return True
    return actual == condition


def _matches(doc: dict, query: dict | None) -> bool:
    for key, condition in (query or {}).items():
        if key == "$or":
            if not any(_matches(doc, sub) for sub in condition):
                return False
        else:
            actual = _get_nested(doc, key) if "." in key else doc.get(key)
            if not _match_value(actual, condition):
                return False
    return True


class LocalCursor:
    def __init__(self, documents: list[dict]):
        self._docs = list(documents)
        self._skip = 0
        self._limit: int | None = None

    def sort(self, key: Any, direction: int | None = None):
        keys = key if isinstance(key, list) else [(key, direction)]
        for field, order in reversed(keys):
            self._docs.sort(
                key=lambda d, f=field: (d.get(f) is None, d.get(f)),
                reverse=(order == -1),
            )
        return self

    def skip(self, count: int):
        self._skip = max(0, int(count))
        return self

    def limit(self, count: int):
        self._limit = max(0, int(count))
        return self

    async def to_list(self, length: int | None = None) -> list[dict]:
        sliced = self._docs[self._skip:]
        lim = self._limit if self._limit is not None else length
        return sliced[:lim] if lim is not None else sliced


class LocalCollection:
    def __init__(self, db: "LocalMongoDatabase", name: str):
        self._db = db
        self.name = name

    def _rows(self) -> list[dict]:
        return self._db._data.setdefault(self.name, [])

    async def create_indexes(self, indexes: list[Any]):
        return [getattr(idx, "document", {}).get("name", "idx") for idx in indexes]

    async def insert_one(self, document: dict):
        with self._db._lock:
            doc = dict(document)
            doc.setdefault("_id", ObjectId())
            self._rows().append(doc)
            self._db._save()
            return SimpleNamespace(inserted_id=doc["_id"])

    async def find_one(
        self,
        query: dict | None = None,
        projection: dict | None = None,
        sort: Any = None,
    ) -> dict | None:
        with self._db._lock:
            found = [dict(d) for d in self._rows() if _matches(d, query)]
        if sort:
            found = LocalCursor(found).sort(sort)._docs
        return found[0] if found else None

    def find(self, query: dict | None = None, projection: dict | None = None) -> LocalCursor:
        with self._db._lock:
            found = [dict(d) for d in self._rows() if _matches(d, query)]
        return LocalCursor(found)

    async def count_documents(self, query: dict | None = None) -> int:
        with self._db._lock:
            return sum(1 for d in self._rows() if _matches(d, query))

    async def update_one(self, query: dict, update: dict, upsert: bool = False):
        with self._db._lock:
            rows = self._rows()
            for doc in rows:
                if _matches(doc, query):
                    for k, v in (update.get("$set") or {}).items():
                        if "." in k:
                            _set_nested(doc, k, v)
                        else:
                            doc[k] = v
                    self._db._save()
                    return SimpleNamespace(matched_count=1, modified_count=1)

            if upsert:
                new_doc = {k: v for k, v in query.items() if not k.startswith("$")}
                for k, v in (update.get("$setOnInsert") or {}).items():
                    _set_nested(new_doc, k, v) if "." in k else new_doc.__setitem__(k, v)
                for k, v in (update.get("$set") or {}).items():
                    _set_nested(new_doc, k, v) if "." in k else new_doc.__setitem__(k, v)
                new_doc.setdefault("_id", ObjectId())
                rows.append(new_doc)
                self._db._save()
                return SimpleNamespace(matched_count=0, modified_count=1, upserted_id=new_doc["_id"])

            return SimpleNamespace(matched_count=0, modified_count=0)


class LocalMongoDatabase:
    """Async MongoDB-like database persisted to a local JSON file."""

    def __init__(self, storage_path: Path):
        self.storage_path = Path(storage_path)
        self._lock = threading.RLock()
        self._data: dict[str, list[dict]] = {}
        self._collections: dict[str, LocalCollection] = {}
        self._load()

    def _load(self) -> None:
        if not self.storage_path.is_file():
            return
        try:
            raw = json.loads(self.storage_path.read_text(encoding="utf-8"))
            if isinstance(raw, dict):
                self._data = {
                    name: [_decode(doc) for doc in docs]
                    for name, docs in raw.items()
                    if isinstance(docs, list)
                }
        except Exception:
            self._data = {}

    def _save(self) -> None:
        self.storage_path.parent.mkdir(parents=True, exist_ok=True)
        payload = {
            name: [_encode(doc) for doc in docs]
            for name, docs in self._data.items()
        }
        tmp = self.storage_path.with_suffix(".tmp")
        tmp.write_text(json.dumps(payload, indent=2), encoding="utf-8")
        tmp.replace(self.storage_path)

    async def list_collection_names(self) -> list[str]:
        with self._lock:
            return list(self._data.keys())

    async def create_collection(self, name: str) -> LocalCollection:
        with self._lock:
            self._data.setdefault(name, [])
            self._save()
        return self[name]

    def __getitem__(self, name: str) -> LocalCollection:
        if name not in self._collections:
            self._collections[name] = LocalCollection(self, name)
        return self._collections[name]
