
"""
BugWise - Priority Prediction Schemas

Defines and validates API request and response data.
"""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field


# Allowed priority labels from our trained model.
PriorityLabel = Literal[
    "High",
    "Low",
    "Normal",
    "Urgent"
]


# ============================================================
# PRIORITY PREDICTION REQUEST
# ============================================================

class PriorityPredictionRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    summary: str = Field(
        min_length=1,
        max_length=1000,
        description="Short summary of the software bug."
    )

    description: str = Field(
        default="",
        max_length=50000,
        description="Detailed description of the software bug."
    )


# ============================================================
# PRIORITY PREDICTION RESPONSE
# ============================================================

class PriorityPredictionResponse(BaseModel):

    predicted_priority: PriorityLabel

    predicted_class_score: float = Field(
        ge=0,
        le=1
    )

    class_scores: dict[PriorityLabel, float]

    score_note: str
