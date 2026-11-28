
"""
BugWise - Priority Prediction API Route

Receives bug reports and returns predictions
from the trained Phase 3 priority model.
"""

import logging

from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from app.schemas.priority import (
    PriorityPredictionRequest,
    PriorityPredictionResponse
)

from app.services.priority_service import predict_priority


# ============================================================
# LOGGER
# ============================================================

logger = logging.getLogger(__name__)


# ============================================================
# API ROUTER
# ============================================================

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Priority Prediction"]
)


# ============================================================
# PRIORITY PREDICTION ENDPOINT
# ============================================================

@router.post(
    "/predict-priority",
    response_model=PriorityPredictionResponse
)
async def predict_bug_priority(
    payload: PriorityPredictionRequest,
    request: Request
):
    """
    Predict the priority of a submitted software bug.

    Receives:
        Summary and description.

    Returns:
        Predicted priority and class probability estimates.
    """

    # --------------------------------------------------------
    # 1. GET THE MODEL LOADER FROM FASTAPI
    # --------------------------------------------------------

    loader = getattr(
        request.app.state,
        "model_loader",
        None
    )

    # --------------------------------------------------------
    # 2. VERIFY MODEL AVAILABILITY
    # --------------------------------------------------------

    if loader is None or not loader.loaded:

        raise HTTPException(
            status_code=503,
            detail="BugWise ML models are not available."
        )

    # --------------------------------------------------------
    # 3. GENERATE PRIORITY PREDICTION
    # --------------------------------------------------------

    try:

        result = await run_in_threadpool(
            predict_priority,
            payload.summary,
            payload.description,
            loader.priority_model
        )

        # ----------------------------------------------------
        # 4. RETURN VALIDATED RESPONSE
        # ----------------------------------------------------

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception:

        logger.exception(
            "Unexpected error during priority prediction."
        )

        raise HTTPException(
            status_code=500,
            detail="Priority prediction failed."
       )
