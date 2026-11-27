
"""
BugWise - Duplicate Detection API Schemas
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# ============================================================
# REQUEST SCHEMA
# ============================================================

class DuplicateDetectionRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    summary: str = Field(
        min_length=1,
        max_length=1000,
        description="Summary of the new bug report."
    )

    description: str = Field(
        default="",
        max_length=50000,
        description="Detailed description of the new bug report."
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=5,
        description="Maximum number of historical candidates."
    )


# ============================================================
# HISTORICAL CANDIDATE SCHEMA
# ============================================================

class DuplicateCandidate(BaseModel):

    rank: int

    issue_id: str

    summary: str

    status: str

    resolution: str

    created: str

    similarity_score: float = Field(
        ge=0,
        le=1
    )

    similarity_band: Literal[
        "High",
        "Moderate",
        "Low",
        "Weak"
    ]


# ============================================================
# RESPONSE SCHEMA
# ============================================================

class DuplicateDetectionResponse(BaseModel):

    total_historical_candidates: int

    excluded_unverifiable_historical_records: int

    historical_cutoff: str

    requested_candidates: int

    returned_candidates: int

    candidates: list[DuplicateCandidate]

    similarity_note: str
