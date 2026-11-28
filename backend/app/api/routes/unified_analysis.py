
import logging

from bson import ObjectId

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.schemas.bug_analysis import BugAnalysisResponse

from app.services.unified_bug_analysis_service import (
    UnifiedBugAnalysisService
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Unified Bug Analysis"]
)


@router.post(
    "/{bug_report_id}/analyze",
    response_model=BugAnalysisResponse,
    status_code=status.HTTP_201_CREATED
)
async def analyze_bug_report(
    bug_report_id: str,
    request: Request,
    top_k: int = Query(default=5, ge=1, le=5)
):
    """
    Run all five BugWise AI components
    and store the combined analysis.
    """

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    app_state = request.app.state

    dependencies = {
        "db": getattr(app_state, "db", None),
        "model_loader": getattr(app_state, "model_loader", None),
        "duplicate_service": getattr(
            app_state, "duplicate_service", None
        ),
        "rag_generation_service": getattr(
            app_state, "rag_generation_service", None
        ),
    }

    missing = [
        name for name, value in dependencies.items() if value is None
    ]

    if missing or not dependencies["model_loader"].loaded:
        raise HTTPException(
            status_code=503,
            detail="BugWise AI services are not available."
        )

    service = UnifiedBugAnalysisService(
        database=dependencies["db"],
        model_loader=dependencies["model_loader"],
        duplicate_service=dependencies["duplicate_service"],
        rag_generation_service=dependencies["rag_generation_service"]
    )

    try:
        result = await service.analyze_bug_report(
            bug_report_id=bug_report_id,
            top_k=top_k
        )

    except KeyError:
        # KeyError subclasses LookupError; an internal missing key is a
        # server fault, not a "bug report not found" condition.
        logger.exception("Internal KeyError during unified analysis.")
        raise HTTPException(
            status_code=500,
            detail="Bug analysis failed."
        )

    except LookupError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        )

    except RuntimeError as exc:
        logger.exception("AI service unavailable during analysis.")
        raise HTTPException(
            status_code=503,
            detail=f"AI service unavailable: {exc}"
        )

    except Exception:
        logger.exception("Unexpected error during unified analysis.")
        raise HTTPException(
            status_code=500,
            detail="Bug analysis failed."
        )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Bug report not found."
        )

    return result
