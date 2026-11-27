
from bson import ObjectId

from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Request,
    status
)

from app.schemas.bug_analysis import (
    BugAnalysisCreate,
    BugAnalysisResponse
)

from app.services.bug_analysis_service import (
    BugAnalysisService
)


router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Bug Analysis"]
)


# --------------------------------------------------
# STORE ML ANALYSIS RESULTS
# --------------------------------------------------

@router.post(
    "/{bug_report_id}/analyses",
    response_model=BugAnalysisResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_bug_analysis(
    bug_report_id: str,
    analysis: BugAnalysisCreate,
    request: Request
):
    """Store ML analysis results for a bug report."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    service = BugAnalysisService(
        request.app.state.db
    )

    result = await service.create_analysis(
        bug_report_id,
        analysis
    )

    if result is None:
        raise HTTPException(
            status_code=404,
            detail="Bug report not found."
        )

    return result


# --------------------------------------------------
# RETRIEVE ANALYSIS HISTORY
# --------------------------------------------------

@router.get(
    "/{bug_report_id}/analyses",
    response_model=list[BugAnalysisResponse]
)
async def get_bug_analyses(
    bug_report_id: str,
    request: Request,
    limit: int = Query(
        default=20,
        ge=1,
        le=100
    )
):
    """Retrieve analysis history for a bug report."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    service = BugAnalysisService(
        request.app.state.db
    )

    results = await service.get_analyses_for_bug(
        bug_report_id,
        limit
    )

    if results is None:
        raise HTTPException(
            status_code=404,
            detail="Bug report not found."
        )

    return results
