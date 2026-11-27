
from datetime import datetime
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


class FeedbackCreate(BaseModel):
    """Input schema for human review and feedback."""

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    analysis_id: str | None = None

    decision: Literal[
        "approved",
        "rejected",
        "needs_revision"
    ]

    corrected_priority: Literal[
        "Urgent",
        "High",
        "Normal",
        "Low"
    ] | None = None

    corrected_team: str | None = Field(
        default=None,
        min_length=1,
        max_length=120
    )

    comments: str | None = Field(
        default=None,
        max_length=2000
    )


class FeedbackResponse(BaseModel):
    """Response schema for stored human feedback."""

    id: str
    bug_report_id: str
    analysis_id: str | None = None

    decision: Literal[
        "approved",
        "rejected",
        "needs_revision"
    ]

    corrected_priority: str | None = None
    corrected_team: str | None = None
    comments: str | None = None

    created_at: datetime

