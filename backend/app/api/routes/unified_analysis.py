
import logging

from bson import ObjectId

from fastapi import APIRouter, BackgroundTasks, HTTPException, Query, Request, status

from app.schemas.bug_analysis import BugAnalysisResponse

from app.services.unified_bug_analysis_service import (
    UnifiedBugAnalysisService
)


logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/api/v1/bugs",
    tags=["Unified Bug Analysis"]
)


def _serialize_job(document: dict) -> dict:
    return {
        "job_id": str(document["_id"]),
        "bug_report_id": str(document["bug_report_id"]),
        "analysis_id": str(document["analysis_id"]) if document.get("analysis_id") else None,
        "status": document.get("status", "pending"),
        "top_k": document.get("top_k", 5),
        "error": document.get("error"),
        "created_at": document.get("created_at"),
        "updated_at": document.get("updated_at"),
        "completed_at": document.get("completed_at"),
    }


@router.post(
    "/{bug_report_id}/analyze",
    response_model=BugAnalysisResponse,
    status_code=status.HTTP_201_CREATED
)
async def analyze_bug_report(
    bug_report_id: str,
    request: Request,
    background_tasks: BackgroundTasks,
    top_k: int = Query(default=5, ge=1, le=5),
    async_rag: bool = Query(
        default=False,
        description="When true, return fast ML triage immediately and run RAG in the background."
    ),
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
        if async_rag:
            result, job_id, summary, description = await service.start_async_analysis(
                bug_report_id=bug_report_id,
                top_k=top_k,
            )
            background_tasks.add_task(
                service.complete_rag_job,
                job_id=job_id,
                bug_report_id=bug_report_id,
                analysis_id=result.id,
                summary=summary,
                description=description,
                top_k=top_k,
            )
        else:
            result = await service.analyze_bug_report(
                bug_report_id=bug_report_id,
                top_k=top_k
            )

    except KeyError:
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


@router.get("/{bug_report_id}/analysis-jobs")
async def list_analysis_jobs(
    bug_report_id: str,
    request: Request,
    limit: int = Query(default=10, ge=1, le=50),
):
    """List background RAG analysis jobs for a bug report."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(status_code=400, detail="Invalid bug report ID.")

    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")

    cursor = (
        database["analysis_jobs"]
        .find({"bug_report_id": ObjectId(bug_report_id)})
        .sort("created_at", -1)
        .limit(limit)
    )
    docs = await cursor.to_list(length=limit)
    return [_serialize_job(doc) for doc in docs]


@router.get("/{bug_report_id}/analysis-jobs/{job_id}")
async def get_analysis_job(
    bug_report_id: str,
    job_id: str,
    request: Request,
):
    """Check the status of a specific background RAG analysis job."""

    if not ObjectId.is_valid(bug_report_id) or not ObjectId.is_valid(job_id):
        raise HTTPException(status_code=400, detail="Invalid ID supplied.")

    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")

    doc = await database["analysis_jobs"].find_one(
        {"_id": ObjectId(job_id), "bug_report_id": ObjectId(bug_report_id)}
    )
    if doc is None:
        raise HTTPException(status_code=404, detail="Analysis job not found.")

    return _serialize_job(doc)
