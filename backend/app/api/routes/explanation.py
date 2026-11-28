
import logging

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from app.services.explainability_service import explain_priority


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Explainability"]
)


@router.get("/{bug_report_id}/explanation")
async def explain_bug_priority(bug_report_id: str, request: Request):
    """Return the terms that drove the priority prediction."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    database = getattr(request.app.state, "db", None)
    loader = getattr(request.app.state, "model_loader", None)

    if database is None or loader is None or not loader.loaded:
        raise HTTPException(
            status_code=503,
            detail="BugWise services are not available."
        )

    report = await database["bug_reports"].find_one(
        {"_id": ObjectId(bug_report_id)}
    )

    if report is None:
        raise HTTPException(
            status_code=404,
            detail="Bug report not found."
        )

    try:
        return await run_in_threadpool(
            explain_priority,
            report.get("summary", ""),
            report.get("description", ""),
            loader.priority_model
        )

    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))

    except Exception:
        logger.exception("Priority explanation failed.")
        raise HTTPException(
            status_code=500,
            detail="Could not explain this prediction."
        )
