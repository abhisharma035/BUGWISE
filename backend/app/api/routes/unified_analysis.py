
from bson import ObjectId

from fastapi import APIRouter, HTTPException, Query, Request, status

from app.schemas.bug_analysis import BugAnalysisResponse

from app.services.unified_bug_analysis_service import (
    UnifiedBugAnalysisService
)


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

    service = UnifiedBugAnalysisService(
        database=request.app.state.db,
        model_loader=request.app.state.model_loader,
        duplicate_service=request.app.state.duplicate_service,
        rag_generation_service=request.app.state.rag_generation_service
    )

    try:
        result = await service.analyze_bug_report(
            bug_report_id=bug_report_id,
            top_k=top_k
        )

        return result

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
