
import logging
import re
from datetime import datetime, timezone
from typing import Literal

from fastapi import APIRouter, HTTPException, Request
from pydantic import BaseModel, ConfigDict, Field, ValidationError, field_validator


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/settings",
    tags=["Settings"],
)

EMAIL_PATTERN = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")


# --------------------------------------------------
# SETTINGS MODELS
# --------------------------------------------------

class _Strict(BaseModel):
    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid",
    )


class ProfileSettings(_Strict):
    name: str = Field(default="BugWise User", min_length=1, max_length=100)
    email: str = Field(default="", max_length=254)

    @field_validator("email")
    @classmethod
    def validate_email(cls, value: str) -> str:
        if value and not EMAIL_PATTERN.match(value):
            raise ValueError("Enter a valid email address.")
        return value


class NotificationSettings(_Strict):
    analysis: bool = True
    review: bool = True
    updates: bool = False


class AIPreferences(_Strict):
    showConfidenceScores: bool = True

    confidenceThreshold: Literal[
        "default", "50", "60", "70", "80", "90"
    ] = "default"

    duplicateDetection: bool = True
    requireHumanReview: bool = True
    automaticTeamRouting: bool = True

    explanationDetail: Literal[
        "brief", "detailed"
    ] = "detailed"


class WorkspacePreferences(_Strict):
    defaultPage: Literal[
        "/", "/bugs", "/ai-insights", "/review"
    ] = "/"

    sortOrder: Literal[
        "newest", "oldest", "priority"
    ] = "newest"

    pageSize: Literal[
        "10", "25", "50"
    ] = "25"

    compact: bool = False


class SettingsPayload(_Strict):
    profile: ProfileSettings = Field(
        default_factory=ProfileSettings
    )

    notifications: NotificationSettings = Field(
        default_factory=NotificationSettings
    )

    aiPreferences: AIPreferences = Field(
        default_factory=AIPreferences
    )

    workspacePreferences: WorkspacePreferences = Field(
        default_factory=WorkspacePreferences
    )


SECTION_MODELS = {
    "profile": ProfileSettings,
    "notifications": NotificationSettings,
    "aiPreferences": AIPreferences,
    "workspacePreferences": WorkspacePreferences,
}


def default_settings() -> dict:
    return SettingsPayload().model_dump()


def sanitize_stored_settings(document: dict) -> dict:
    """Validate each stored section, falling back to defaults.

    A legacy or corrupted value in MongoDB must never turn a simple
    read into an HTTP 500.
    """

    sanitized = {}

    for key, model in SECTION_MODELS.items():
        try:
            sanitized[key] = model(**(document.get(key) or {})).model_dump()
        except (ValidationError, TypeError):
            logger.warning("Resetting invalid stored settings section: %s", key)
            sanitized[key] = model().model_dump()

    return sanitized


# --------------------------------------------------
# DATABASE HELPER
# --------------------------------------------------

def get_settings_collection(request: Request):
    database = getattr(request.app.state, "db", None)

    if database is None:
        raise HTTPException(
            status_code=503,
            detail="MongoDB database is unavailable.",
        )

    return database["workspace_settings"]


def _settings_doc_id(request: Request) -> str:
    user = getattr(request.state, "user", None)
    if isinstance(user, dict) and user.get("sub"):
        return f"user:{user['sub']}"
    return "default"


# --------------------------------------------------
# GET SETTINGS
# --------------------------------------------------

@router.get("/")
async def get_settings(request: Request):

    collection = get_settings_collection(request)
    doc_id = _settings_doc_id(request)

    try:
        document = await collection.find_one({"_id": doc_id})
    except Exception:
        logger.exception("Settings retrieval error")
        raise HTTPException(
            status_code=500,
            detail="Could not retrieve workspace settings.",
        )

    if not document:
        return {
            "settings": default_settings(),
            "updated_at": None,
            "scope": doc_id,
        }

    return {
        "settings": sanitize_stored_settings(document),
        "updated_at": document.get("updated_at"),
        "scope": doc_id,
    }


# --------------------------------------------------
# SAVE SETTINGS
# --------------------------------------------------

@router.put("/")
async def save_settings(
    payload: SettingsPayload,
    request: Request,
):

    collection = get_settings_collection(request)
    doc_id = _settings_doc_id(request)

    updated_at = datetime.now(timezone.utc)

    document = {
        **payload.model_dump(),
        "updated_at": updated_at,
    }

    try:
        await collection.update_one(
            {"_id": doc_id},
            {
                "$set": document,
                "$setOnInsert": {"created_at": updated_at},
            },
            upsert=True,
        )
    except Exception:
        logger.exception("Settings save error")
        raise HTTPException(
            status_code=500,
            detail="Could not save workspace settings.",
        )

    return {
        "message": "Settings saved successfully.",
        "settings": payload.model_dump(),
        "updated_at": updated_at,
        "scope": doc_id,
    }
