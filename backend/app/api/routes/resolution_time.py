
"""
BugWise - Resolution-Time API Route
"""

import logging

from fastapi import APIRouter, HTTPException, Request

from app.schemas.resolution_time import (
    ResolutionTimeRequest,
    ResolutionTimeResponse
)

from app.services.resolution_time_service import (
    estimate_resolution_time
)


logger = logging.getLogger(__name__)


# ============================================================
# API ROUTER
# ============================================================

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Resolution-Time Estimation"]
)


# ============================================================
# RESOLUTION-TIME ENDPOINT
# ============================================================

@router.post(
    "/estimate-resolution-time",
    response_model=ResolutionTimeResponse
)
def estimate_bug_resolution_time(
    payload: ResolutionTimeRequest,
    request: Request
):
    """
    Return the experimental historical resolution-time baseline.

    The current selected model does not use bug-specific
    summary or description features.
    """

    # Retrieve models loaded during FastAPI startup.
    loader = getattr(
        request.app.state,
        "model_loader",
        None
    )

    if loader is None or not loader.loaded:

        raise HTTPException(
            status_code=503,
            detail="BugWise ML models are not available."
        )

    try:

        result = estimate_resolution_time(
            loader.resolution_model,
            summary=payload.summary,
            description=payload.description,
        )

        return result

    except (TypeError, ValueError) as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception:

        logger.exception(
            "Resolution-time estimation failed."
        )

        raise HTTPException(
            status_code=500,
            detail="Resolution-time estimation failed."
        )
