
"""
BugWise - RAG Retrieval API
"""

import logging

from fastapi import APIRouter, HTTPException, Request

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
            top_k=payload.top_k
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
