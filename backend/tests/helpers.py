"""Shared test helpers: an in-memory async MongoDB fake and app builder."""

import re
from types import SimpleNamespace

from bson import ObjectId
from fastapi import Depends, FastAPI
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.pipeline import Pipeline
from sklearn.dummy import DummyRegressor
import numpy as np


# --------------------------------------------------------------
# In-memory fake of the (small) async pymongo surface BugWise uses
# --------------------------------------------------------------

def _match_value(actual, condition) -> bool:
    if isinstance(condition, dict) and any(
        key.startswith("$") for key in condition
    ):
        for operator, operand in condition.items():
            if operator == "$in":
                if actual not in operand:
                    return False
            elif operator == "$regex":
                flags = (
                    re.IGNORECASE
                    if "i" in condition.get("$options", "")
                    else 0
                )
                if not isinstance(actual, str) or not re.search(
                    operand, actual, flags
                ):
                    return False
            elif operator == "$options":
                continue
            else:
                raise NotImplementedError(operator)
        return True

    return actual == condition


def matches(document: dict, query: dict | None) -> bool:
    for key, condition in (query or {}).items():
        if key == "$or":
            if not any(matches(document, sub) for sub in condition):
                return False
        elif not _match_value(document.get(key), condition):
            return False
    return True


class FakeCursor:
    def __init__(self, documents):
        self.documents = list(documents)
        self._skip = 0
        self._limit = None

    def sort(self, key, direction=None):
        keys = key if isinstance(key, list) else [(key, direction)]
        for field, order in reversed(keys):
            self.documents.sort(
                key=lambda doc, f=field: (doc.get(f) is None, doc.get(f)),
                reverse=order == -1,
            )
        return self

    def skip(self, count):
        self._skip = count
        return self

    def limit(self, count):
        self._limit = count
        return self

    async def to_list(self, length=None):
        docs = self.documents[self._skip:]
        limit = self._limit if self._limit else length
        return docs[:limit] if limit else docs


class FakeCollection:
    def __init__(self):
        self.documents = []
        self.find_calls = 0

    async def insert_one(self, document):
        document.setdefault("_id", ObjectId())
        self.documents.append(dict(document))
        return SimpleNamespace(inserted_id=document["_id"])

    async def find_one(self, query=None, projection=None, sort=None):
        found = [d for d in self.documents if matches(d, query)]
        if sort:
            found = FakeCursor(found).sort(sort).documents
        return dict(found[0]) if found else None

    def find(self, query=None, projection=None):
        self.find_calls += 1
        return FakeCursor(
            dict(d) for d in self.documents if matches(d, query)
        )

    async def count_documents(self, query=None):
        return sum(1 for d in self.documents if matches(d, query))

    async def update_one(self, query, update, upsert=False):
        for document in self.documents:
            if matches(document, query):
                document.update(update.get("$set", {}))
                return SimpleNamespace(matched_count=1)

        if upsert:
            new = dict(query)
            new.update(update.get("$set", {}))
            new.update(update.get("$setOnInsert", {}))
            self.documents.append(new)

        return SimpleNamespace(matched_count=0)


class FakeDatabase:
    def __init__(self):
        self._collections = {}

    def __getitem__(self, name):
        return self._collections.setdefault(name, FakeCollection())


# --------------------------------------------------------------
# Tiny real models so services run end-to-end without artifacts
# --------------------------------------------------------------

TRAIN_TEXTS = [
    "server crash null pointer exception data loss urgent",
    "critical outage production down cluster crash",
    "minor typo in documentation page",
    "cosmetic ui alignment issue low impact",
    "performance slow query timeout high latency",
    "memory leak heap growing high priority",
    "normal feature request improve logging",
    "update dependency version normal task",
]
TRAIN_LABELS = [
    "Urgent", "Urgent", "Low", "Low", "High", "High", "Normal", "Normal",
]


def build_priority_model():
    model = Pipeline([
        ("tfidf", TfidfVectorizer()),
        ("classifier", LogisticRegression(max_iter=500)),
    ])
    model.fit(TRAIN_TEXTS, TRAIN_LABELS)
    return model


def build_resolution_package():
    regressor = DummyRegressor(strategy="median").fit(
        [[0.0]] * 3, np.log1p([100.0, 300.0, 500.0])
    )
    return {
        "selected_model": regressor,
        "selected_model_name": "Test Median Baseline",
        "inverse_transform": "expm1",
    }


class StubDuplicateService:
    def find_similar_bugs(self, summary, description, top_k):
        return {"candidates": [], "requested_candidates": top_k}


class StubRAGService:
    def __init__(self, error=None):
        self.error = error

    def generate_answer(self, query, top_k=5, **kwargs):
        if self.error:
            raise self.error
        return {"answer": "Check the heap.", "sources": []}


def build_app(
    routers,
    *,
    with_models=True,
    rag_error=None,
    protected=False,
):
    from app.core.security import require_api_key

    app = FastAPI()
    app.state.db = FakeDatabase()

    if with_models:
        app.state.model_loader = SimpleNamespace(
            loaded=True,
            priority_model=build_priority_model(),
            resolution_model=build_resolution_package(),
        )
        app.state.duplicate_service = StubDuplicateService()
        app.state.rag_generation_service = StubRAGService(rag_error)

    dependencies = [Depends(require_api_key)] if protected else []

    for router in routers:
        app.include_router(router, dependencies=dependencies)

    return app
