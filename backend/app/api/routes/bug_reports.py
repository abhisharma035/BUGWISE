
from fastapi import APIRouter, HTTPException, Query, Request, status

from app.schemas.bug_report import (
    BugReportCreate,
    BugReportResponse
)

from app.services.bug_report_service import BugReportService


router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Bug Reports"]
)


# --------------------------------------------------
# CREATE A NEW BUG REPORT
# --------------------------------------------------

@router.post(
    "/",
    response_model=BugReportResponse,
    status_code=status.HTTP_201_CREATED
)
async def create_bug_report(
    report: BugReportCreate,
    request: Request
):
    """Submit and store a new bug report."""

    service = BugReportService(request.app.state.db)

    return await service.create_bug_report(report)


# --------------------------------------------------
# GET ALL BUG REPORTS
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[BugReportResponse]
)
async def list_bug_reports(
    request: Request,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100)
):
    """Retrieve submitted bug reports."""

    service = BugReportService(request.app.state.db)

    return await service.list_bug_reports(
        skip=skip,
        limit=limit
    )


# --------------------------------------------------
# GET A SINGLE BUG REPORT
# --------------------------------------------------

@router.get(
    "/{report_id}",
    response_model=BugReportResponse
)
async def get_bug_report(
    report_id: str,
    request: Request
):
    """Retrieve a bug report using its MongoDB ID."""

    service = BugReportService(request.app.state.db)

    report = await service.get_bug_report(report_id)

    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bug report not found."
        )

    return report
