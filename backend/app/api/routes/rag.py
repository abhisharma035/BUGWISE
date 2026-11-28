
"""
BugWise - RAG Retrieval API
"""

import logging

from bson import ObjectId
from fastapi import APIRouter, HTTPException, Request
from starlette.concurrency import run_in_threadpool

from app.schemas.rag import (
    RAGRetrievalRequest,
    RAGRetrievalResponse
)

from app.schemas.rag import (
    RAGAnswerRequest,
    RAGAnswerResponse
)


logger = logging.getLogger(__name__)


# ============================================================
# API ROUTER
# ============================================================

router = APIRouter(
    prefix="/api/v1/rag",
    tags=["RAG Retrieval"]
)


# ============================================================
# RAG SERVICE STATUS
# ============================================================

@router.get("/status")
def get_rag_status(request: Request):

    service = getattr(
        request.app.state,
        "rag_service",
        None
    )

    if service is None:

        raise HTTPException(
            status_code=503,
            detail="BugWise RAG service is unavailable."
        )

    return {
        "status": "ready" if service.ready else "unavailable",
        "embedding_model": service.embedding_model,
        "total_index_chunks": service.total_chunks
    }


# ============================================================
# HISTORICAL BUG RETRIEVAL
# ============================================================

@router.post(
    "/retrieve",
    response_model=RAGRetrievalResponse
)
def retrieve_historical_bugs(
    payload: RAGRetrievalRequest,
    request: Request
):

    service = getattr(
        request.app.state,
        "rag_service",
        None
    )

    if service is None or not service.ready:

        raise HTTPException(
            status_code=503,
            detail="BugWise RAG service is unavailable."
        )

    try:

        result = service.retrieve(
            query=payload.query,
            top_k=payload.top_k,
            allowed_statuses=payload.allowed_statuses
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception:

        logger.exception(
            "Historical RAG retrieval failed."
        )

        raise HTTPException(
            status_code=500,
            detail="Historical bug retrieval failed."
        )


# ============================================================
# RAG ANSWER GENERATION ENDPOINT
# ============================================================

@router.post(
    "/answer",
    response_model=RAGAnswerResponse
)
def generate_rag_answer(
    payload: RAGAnswerRequest,
    request: Request
):
    """
    Generate debugging insights using historical evidence
    and the locally hosted Ollama language model.
    """

    # Retrieve the generation service initialized at startup.
    service = getattr(
        request.app.state,
        "rag_generation_service",
        None
    )

    if service is None:

        raise HTTPException(
            status_code=503,
            detail="RAG generation service is unavailable."
        )

    try:

        result = service.generate_answer(
            query=payload.query,
            top_k=payload.top_k,
            allowed_statuses=payload.allowed_statuses
        )

        return result

    except ValueError as error:

        raise HTTPException(
            status_code=422,
            detail=str(error)
        )

    except Exception:

        logger.exception(
            "RAG answer generation failed."
        )

        raise HTTPException(
            status_code=500,
            detail="RAG answer generation failed."
        )


# ============================================================
# DYNAMIC KNOWLEDGE BASE INGESTION ENDPOINT
# ============================================================

@router.post("/ingest/{bug_report_id}")
async def ingest_bug_into_knowledge_base(
    bug_report_id: str,
    request: Request
):
    """Add an existing bug report to the live RAG and duplicate indexes."""

    if not ObjectId.is_valid(bug_report_id):
        raise HTTPException(
            status_code=400,
            detail="Invalid bug report ID."
        )

    database = getattr(request.app.state, "db", None)
    rag_service = getattr(request.app.state, "rag_service", None)
    duplicate_service = getattr(request.app.state, "duplicate_service", None)

    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")

    if rag_service is None and duplicate_service is None:
        raise HTTPException(
            status_code=503,
            detail="Knowledge base indexing services are unavailable."
        )

    report = await database["bug_reports"].find_one(
        {"_id": ObjectId(bug_report_id)}
    )
    if report is None:
        raise HTTPException(status_code=404, detail="Bug report not found.")

    latest_analysis = await database["bug_analyses"].find_one(
        {"bug_report_id": report["_id"]},
        sort=[("analyzed_at", -1)]
    )
    predicted_priority = ""
    if latest_analysis:
        predicted_priority = (
            latest_analysis.get("priority_prediction") or {}
        ).get("predicted_priority", "")

    rag_result = None
    dup_result = None

    if rag_service is not None and hasattr(rag_service, "add_bug_to_index"):
        rag_result = await run_in_threadpool(
            rag_service.add_bug_to_index,
            issue_id=str(report["_id"]),
            summary=report.get("summary", ""),
            description=report.get("description", ""),
            status=report.get("status", "Resolved"),
            priority=predicted_priority,
            resolution="Fixed",
            created=str(report.get("created_at", "")),
            resolved=str(report.get("updated_at", "")),
        )

    if duplicate_service is not None and hasattr(duplicate_service, "add_historical_bug"):
        dup_result = await run_in_threadpool(
            duplicate_service.add_historical_bug,
            issue_id=str(report["_id"]),
            summary=report.get("summary", ""),
            description=report.get("description", ""),
            status=report.get("status", "Resolved"),
            resolution="Fixed",
            created=str(report.get("created_at", "")),
        )

    return {
        "bug_report_id": bug_report_id,
        "rag_index": rag_result,
        "duplicate_index": dup_result,
    }
