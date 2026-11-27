
"""
BugWise - Team Recommendation API Schemas
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# ============================================================
# REQUEST SCHEMA
# ============================================================

class TeamRecommendationRequest(BaseModel):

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
        description="Detailed bug description."
    )


# ============================================================
# RESPONSE SCHEMA
# ============================================================

class TeamRecommendationResponse(BaseModel):

    recommended_team: str

    primary_candidate: str

    secondary_candidate: str

    top_rule_score: float = Field(ge=0)

    second_rule_score: float = Field(ge=0)

    score_margin: float = Field(ge=0)

    matched_signal_count: int = Field(ge=0)

    matched_domains: str

    matched_keywords: str

    recommendation_signal: Literal[
        "Strong rule signal",
        "Moderate rule signal",
        "Weak or ambiguous rule signal"
    ]

    review_required: bool

    heuristic_confidence_index: float = Field(
        ge=0,
        le=100
    )

    confidence_level: Literal[
        "High",
        "Moderate",
        "Low"
    ]

    specialist_review_required: bool

    human_approval_before_assignment: Literal[True]

    recommended_action: str

    review_reason: str

    review_priority: str

    team_scores: dict[str, float]

    confidence_note: str
