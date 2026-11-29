"""Discussion comments on a bug report (activity timeline)."""

from datetime import datetime, timezone

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Query, Request, status
from pydantic import BaseModel, ConfigDict, Field


router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Comments"],
)


class CommentCreate(BaseModel):
    model_config = ConfigDict(str_strip_whitespace=True, extra="forbid")

    body: str = Field(min_length=1, max_length=2000)


def _serialize(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]),
        "bug_report_id": str(doc["bug_report_id"]),
        "author": doc.get("author", "Anonymous"),
        "author_role": doc.get("author_role"),
        "body": doc["body"],
        "created_at": doc["created_at"],
    }


async def _require_bug(request: Request, bug_report_id: str):
    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(status_code=400, detail="Invalid bug report ID.")

    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")

    bug = await database["bug_reports"].find_one(
        {"_id": ObjectId(bug_report_id)}, {"_id": 1}
    )
    if bug is None:
        raise HTTPException(status_code=404, detail="Bug report not found.")

    return database, ObjectId(bug_report_id)


@router.post("/{bug_report_id}/comments", status_code=status.HTTP_201_CREATED)
async def add_comment(bug_report_id: str, payload: CommentCreate, request: Request):
    database, bug_oid = await _require_bug(request, bug_report_id)

    user = getattr(request.state, "user", None) or {}
    doc = {
        "bug_report_id": bug_oid,
        "author": user.get("name") or "Anonymous",
        "author_role": user.get("role"),
        "body": payload.body,
        "created_at": datetime.now(timezone.utc),
    }
    inserted = await database["bug_comments"].insert_one(doc)
    doc["_id"] = inserted.inserted_id
    return _serialize(doc)


@router.get("/{bug_report_id}/comments")
async def list_comments(
    bug_report_id: str,
    request: Request,
    limit: int = Query(default=50, ge=1, le=200),
):
    database, bug_oid = await _require_bug(request, bug_report_id)

    cursor = (
        database["bug_comments"]
        .find({"bug_report_id": bug_oid})
        .sort("created_at", 1)
        .limit(limit)
    )
    return [_serialize(doc) for doc in await cursor.to_list(length=limit)]
