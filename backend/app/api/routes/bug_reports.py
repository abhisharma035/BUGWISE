
import csv
import io

from bson import ObjectId
from fastapi import (
    APIRouter,
    BackgroundTasks,
    HTTPException,
    Query,
    Request,
    Response,
    status
)
from starlette.concurrency import run_in_threadpool

from app.core.auth import require_role
from app.schemas.bug_report import (
    BugReportCreate,
    BugReportResponse,
    BugReportUpdate,
    BugStatus,
    BulkStatusUpdate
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
# EXPORT CSV (must be declared before "/{report_id}")
# --------------------------------------------------

def _csv_safe(value) -> str:
    """Neutralise spreadsheet formula injection (=, +, -, @ prefixes)."""
    text = "" if value is None else str(value)
    if text[:1] in ("=", "+", "-", "@", "\t", "\r"):
        return "'" + text
    return text


@router.get("/export.csv")
async def export_bug_reports_csv(
    request: Request,
    status_filter: BugStatus | None = Query(default=None, alias="status"),
    priority: str | None = Query(
        default=None,
        pattern="^(Urgent|High|Normal|Low)$"
    ),
    search: str | None = Query(default=None, max_length=200),
    project_name: str | None = Query(default=None, max_length=100)
):
    """Download the (filtered) bug list as CSV, capped at 5000 rows."""

    reports, _total = await get_service(request).list_bug_reports(
        skip=0,
        limit=5000,
        status=status_filter,
        priority=priority,
        search=search,
        project_name=project_name
    )

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow([
        "id", "summary", "project", "component", "status", "priority",
        "recommended_team", "sla_bucket", "assigned_team", "review_status",
        "created_at"
    ])

    for report in reports:
        priority_pred = report.priority_prediction or {}
        team = report.team_recommendation or {}
        resolution = report.resolution_time_estimate or {}
        writer.writerow([
            _csv_safe(value) for value in (
                report.id,
                report.summary,
                report.project_name,
                report.component,
                report.status,
                priority_pred.get("predicted_priority"),
                team.get("recommended_team"),
                resolution.get("sla_bucket"),
                report.assigned_team,
                report.review_status,
                report.created_at.isoformat(),
            )
        ])

    return Response(
        content=buffer.getvalue(),
        media_type="text/csv",
        headers={"Content-Disposition": 'attachment; filename="bugwise_bugs.csv"'}
    )


# --------------------------------------------------
# BULK STATUS UPDATE
# --------------------------------------------------

@router.post(
    "/bulk-status",
    dependencies=[require_role("admin", "reviewer")]
)
async def bulk_update_status(payload: BulkStatusUpdate, request: Request):
    """Set the same status on up to 100 reports at once."""

    return await get_service(request).bulk_update_status(
        payload.ids,
        payload.status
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

async def _auto_index_resolved_bug(report, app_state) -> None:
    """Dynamically add newly resolved bugs to live RAG and duplicate indexes."""
    rag_service = getattr(app_state, "rag_service", None)
    duplicate_service = getattr(app_state, "duplicate_service", None)
    priority = (report.priority_prediction or {}).get("predicted_priority", "")

    if rag_service is not None and hasattr(rag_service, "add_bug_to_index"):
        try:
            await run_in_threadpool(
                rag_service.add_bug_to_index,
                issue_id=report.id,
                summary=report.summary,
                description=report.description,
                status=report.status,
                priority=priority,
                resolution="Fixed",
                created=str(report.created_at),
                resolved=str(report.updated_at or ""),
            )
        except Exception:
            pass

    if duplicate_service is not None and hasattr(duplicate_service, "add_historical_bug"):
        try:
            await run_in_threadpool(
                duplicate_service.add_historical_bug,
                issue_id=report.id,
                summary=report.summary,
                description=report.description,
                status=report.status,
                resolution="Fixed",
                created=str(report.created_at),
            )
        except Exception:
            pass


@router.patch(
    "/{report_id}",
    response_model=BugReportResponse
)
async def update_bug_report(
    report_id: str,
    update: BugReportUpdate,
    request: Request,
    background_tasks: BackgroundTasks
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

    if update.status == "Resolved":
        background_tasks.add_task(
            _auto_index_resolved_bug,
            report,
            request.app.state,
        )

    return report
