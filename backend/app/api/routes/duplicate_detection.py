
"""
BugWise - Duplicate Detection API Route
"""

import logging

from fastapi import APIRouter, HTTPException, Request

from app.schemas.duplicate_detection import (
    DuplicateDetectionRequest,
    DuplicateDetectionResponse
)


logger = logging.getLogger(__name__)


# ============================================================
# API ROUTER
# ============================================================

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Duplicate Detection"]
)


# ============================================================
# DUPLICATE DETECTION ENDPOINT
# ============================================================

@router.post(
    "/find-duplicates",
    response_model=DuplicateDetectionResponse
)
def find_duplicate_bugs(
    payload: DuplicateDetectionRequest,
    request: Request
):
    """
    Retrieve similar historical bug reports.

    Similarity is textual evidence, not confirmation
    that two reports are actual duplicates.
    """

    # --------------------------------------------------------
    # 1. GET THE DUPLICATE DETECTION SERVICE
    # --------------------------------------------------------

    service = getattr(
        request.app.state,
        "duplicate_service",
        None
    )

    # --------------------------------------------------------
    # 2. CHECK SERVICE AVAILABILITY
    # --------------------------------------------------------

    if service is None:

        raise HTTPException(
            status_code=503,
            detail="Duplicate detection service is unavailable."
        )

    # --------------------------------------------------------
    # 3. SEARCH HISTORICAL BUG REPORTS
    # --------------------------------------------------------

    try:

        result = service.find_similar_bugs(
            summary=payload.summary,
            description=payload.description,
            top_k=payload.top_k
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception:

        logger.exception(
            "Unexpected error during duplicate detection."
        )

        raise HTTPException(
            status_code=500,
            detail="Duplicate detection failed."
        )
