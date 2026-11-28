
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, Field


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

    # Latest saved AI analysis, if one exists.
    has_analysis: bool = False
    latest_analysis_id: str | None = None
    analyzed_at: datetime | None = None

    priority_prediction: Any | None = None
    team_recommendation: Any | None = None
    resolution_time_estimate: Any | None = None
    duplicate_detection: Any | None = None
    rag_analysis: Any | None = None
