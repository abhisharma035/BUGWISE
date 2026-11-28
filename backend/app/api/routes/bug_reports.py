
from bson import ObjectId
from fastapi import (
    APIRouter,
    HTTPException,
    Query,
    Request,
    Response,
    status
)

from app.schemas.bug_report import (
    BugReportCreate,
    BugReportResponse,
    BugReportUpdate,
    BugStatus
)

from app.services.bug_report_service import BugReportService


router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Bug Reports"]
)


def get_service(request: Request) -> BugReportService:
    database = getattr(request.app.state, "db", None)

    if database is None:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="Database is unavailable."
        )

    return BugReportService(database)


def validate_object_id(report_id: str) -> None:
    if not ObjectId.is_valid(report_id):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid bug report ID."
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

    return await get_service(request).create_bug_report(report)


# --------------------------------------------------
# LIST BUG REPORTS (pagination + filters)
# --------------------------------------------------

@router.get(
    "/",
    response_model=list[BugReportResponse]
)
async def list_bug_reports(
    request: Request,
    response: Response,
    skip: int = Query(default=0, ge=0),
    limit: int = Query(default=50, ge=1, le=100),
    status_filter: BugStatus | None = Query(
        default=None,
        alias="status"
    ),
    priority: str | None = Query(
        default=None,
        pattern="^(Urgent|High|Normal|Low)$"
    ),
    search: str | None = Query(default=None, max_length=200),
    project_name: str | None = Query(default=None, max_length=100)
):
    """Retrieve submitted bug reports.

    The total number of matching reports is returned in the
    ``X-Total-Count`` response header.
    """

    reports, total = await get_service(request).list_bug_reports(
        skip=skip,
        limit=limit,
        status=status_filter,
        priority=priority,
        search=search,
        project_name=project_name
    )

    response.headers["X-Total-Count"] = str(total)

    return reports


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

    validate_object_id(report_id)

    report = await get_service(request).get_bug_report(report_id)

    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bug report not found."
        )

    return report


# --------------------------------------------------
# UPDATE STATUS / ASSIGNED TEAM
# --------------------------------------------------

@router.patch(
    "/{report_id}",
    response_model=BugReportResponse
)
async def update_bug_report(
    report_id: str,
    update: BugReportUpdate,
    request: Request
):
    """Update the lifecycle status or assigned team of a report."""

    validate_object_id(report_id)

    try:
        report = await get_service(request).update_bug_report(
            report_id,
            update
        )

    except ValueError as exc:
        raise HTTPException(
            status_code=422,
            detail=str(exc)
        )

    if report is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Bug report not found."
        )

    return report
