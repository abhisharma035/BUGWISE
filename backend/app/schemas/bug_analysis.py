
from datetime import datetime
from typing import Any

from pydantic import BaseModel, ConfigDict, model_validator


class BugAnalysisCreate(BaseModel):
    """Input schema for storing BugWise analysis results."""

    model_config = ConfigDict(
        extra="forbid"
    )

    priority_prediction: dict[str, Any] | None = None

    team_recommendation: dict[str, Any] | None = None

    resolution_time_estimate: dict[str, Any] | None = None

    duplicate_detection: dict[str, Any] | None = None

    rag_analysis: dict[str, Any] | None = None

    @model_validator(mode="after")
    def validate_analysis(self):
        """Ensure at least one analysis result is supplied."""

        results = [
            self.priority_prediction,
            self.team_recommendation,
            self.resolution_time_estimate,
            self.duplicate_detection,
            self.rag_analysis
        ]

        if not any(results):
            raise ValueError(
                "At least one analysis result must be provided."
            )

        return self


class BugAnalysisResponse(BaseModel):
    """Response schema for stored analysis results."""

    id: str

    bug_report_id: str

    priority_prediction: dict[str, Any] | None = None

    team_recommendation: dict[str, Any] | None = None

    resolution_time_estimate: dict[str, Any] | None = None

    duplicate_detection: dict[str, Any] | None = None

    rag_analysis: dict[str, Any] | None = None

    analyzed_at: datetime
