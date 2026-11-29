
from bson import ObjectId

from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Request,
    status
)

from app.schemas.feedback import (
    FeedbackCreate,
    FeedbackResponse
)

from app.core.auth import require_role
from app.services.feedback_service import FeedbackService


router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Human Review & Feedback"]
)


def _get_db(request: Request):
    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")
    return database


# --------------------------------------------------
# SUBMIT HUMAN FEEDBACK
# --------------------------------------------------

@router.post(
    "/{bug_report_id}/feedback",
    response_model=FeedbackResponse,
    status_code=status.HTTP_201_CREATED,
    dependencies=[require_role("admin", "reviewer")]
)
async def create_feedback(
    bug_report_id: str,
    feedback: FeedbackCreate,
    request: Request
):
    """Submit human review feedback for a bug report."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    service = FeedbackService(_get_db(request))

    try:
        return await service.create_feedback(
            bug_report_id,
            feedback
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except LookupError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )


# --------------------------------------------------
# RETRIEVE FEEDBACK HISTORY
# --------------------------------------------------

@router.get(
    "/{bug_report_id}/feedback",
    response_model=list[FeedbackResponse]
)
async def get_bug_feedback(
    bug_report_id: str,
    request: Request,
    limit: int = Query(
        default=20,
        ge=1,
        le=100
    )
):
    """Retrieve human feedback for a bug report."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    service = FeedbackService(_get_db(request))

    try:
        return await service.get_feedback_for_bug(
            bug_report_id,
            limit
        )

    except LookupError as exc:
        raise HTTPException(
            status_code=404,
            detail=str(exc)
        )
