
from datetime import datetime
from typing import Any, Literal

from pydantic import BaseModel, ConfigDict, Field


BugStatus = Literal[
    "Submitted",
    "Triaged",
    "In Progress",
    "Resolved",
    "Duplicate",
]

ALLOWED_STATUSES = (
    "Submitted",
    "Triaged",
    "In Progress",
    "Resolved",
    "Duplicate",
)


class BugReportCreate(BaseModel):
    """Fields required when submitting a new bug report."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    summary: str = Field(
        min_length=5,
        max_length=500,
        description="Short title describing the software bug."
    )

    description: str = Field(
        min_length=10,
        max_length=20000,
        description="Detailed explanation of the bug."
    )

    project_name: str | None = Field(
        default=None,
        max_length=100
    )

    component: str | None = Field(
        default=None,
        max_length=100
    )

    environment: str | None = Field(
        default=None,
        max_length=500
    )


class BugReportUpdate(BaseModel):
    """Fields that can be changed after a bug report is created."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    status: BugStatus | None = None

    assigned_team: str | None = Field(
        default=None,
        min_length=1,
        max_length=120
    )

    # Link this report to the report it duplicates (also sets status=Duplicate).
    duplicate_of: str | None = Field(
        default=None,
        min_length=24,
        max_length=24
    )


class BulkStatusUpdate(BaseModel):
    """Change the status of many reports at once."""

    model_config = ConfigDict(extra="forbid")

    ids: list[str] = Field(min_length=1, max_length=100)
    status: BugStatus


class BugReportResponse(BaseModel):
    """Structure returned when retrieving a bug report."""

    id: str
    summary: str
    description: str
    project_name: str | None = None
    component: str | None = None
    environment: str | None = None
    status: str
    created_at: datetime

    # Lifecycle / review metadata.
    assigned_team: str | None = None
    review_status: str | None = None
    updated_at: datetime | None = None
    duplicate_of: str | None = None

    # External issue-tracker metadata (GitHub / Jira webhooks).
    external_source: str | None = None
    external_id: str | None = None
    external_url: str | None = None

    # Latest saved AI analysis, if one exists.
    has_analysis: bool = False
    latest_analysis_id: str | None = None
    analyzed_at: datetime | None = None

    priority_prediction: Any | None = None
    team_recommendation: Any | None = None
    resolution_time_estimate: Any | None = None
    duplicate_detection: Any | None = None
    rag_analysis: Any | None = None
