
"""
BugWise - Resolution-Time API Schemas
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# ============================================================
# REQUEST SCHEMA
# ============================================================

class ResolutionTimeRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    summary: str = Field(
        min_length=1,
        max_length=1000,
        description="Summary of the software bug."
    )

    description: str = Field(
        default="",
        max_length=50000,
        description="Detailed description of the software bug."
    )


# ============================================================
# RESPONSE SCHEMA
# ============================================================

class ResolutionTimeResponse(BaseModel):

    selected_model: str

    estimated_hours: float = Field(ge=0)

    estimated_days: float = Field(ge=0)

    personalized_estimate: Literal[False]

    estimate_note: str
