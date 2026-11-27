
"""
BugWise - Team Recommendation API Route
"""

import logging

from fastapi import APIRouter, HTTPException

from app.schemas.team_recommendation import (
    TeamRecommendationRequest,
    TeamRecommendationResponse
)

from app.services.team_recommendation_service import (
    recommend_team
)


logger = logging.getLogger(__name__)


# ============================================================
# API ROUTER
# ============================================================

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Team Recommendation"]
)


# ============================================================
# TEAM RECOMMENDATION ENDPOINT
# ============================================================

@router.post(
    "/recommend-team",
    response_model=TeamRecommendationResponse
)
def recommend_bug_team(
    payload: TeamRecommendationRequest
):
    """
    Recommend the most relevant technical team.

    Uses the original Phase 4 weighted rule engine.
    """

    try:

        result = recommend_team(
            summary=payload.summary,
            description=payload.description
        )

        return result

    except Exception:

        logger.exception(
            "Unexpected error during team recommendation."
        )

        raise HTTPException(
            status_code=500,
            detail="Team recommendation failed."
        )
