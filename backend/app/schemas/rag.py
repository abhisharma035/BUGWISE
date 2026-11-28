
"""
BugWise - RAG API Schemas

Defines request and response structures
for historical retrieval and RAG generation.
"""

from pydantic import BaseModel, ConfigDict, Field


# ============================================================
# RAG RETRIEVAL REQUEST
# ============================================================

class RAGRetrievalRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    query: str = Field(
        min_length=1,
        max_length=50000,
        description="Bug report or technical question."
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=5
    )

    allowed_statuses: list[str] | None = Field(
        default=None
    )


# ============================================================
# HISTORICAL SOURCE RESPONSE
# ============================================================

class RAGSource(BaseModel):

    rank: int = Field(ge=1)

    issue_id: str

    similarity_score: float = Field(
        ge=-1,
        le=1
    )

    summary: str

    status: str

    priority: str

    resolution: str

    created: str

    resolved: str

    matched_chunk: int = Field(ge=0)

    retrieved_evidence: str


# ============================================================
# RAG RETRIEVAL RESPONSE
# ============================================================

class RAGRetrievalResponse(BaseModel):

    query: str

    embedding_model: str

    total_index_chunks: int

    requested_results: int

    returned_results: int

    sources: list[RAGSource]

    retrieval_note: str


# ============================================================
# RAG ANSWER GENERATION REQUEST
# ============================================================

class RAGAnswerRequest(BaseModel):

    model_config = ConfigDict(
        str_strip_whitespace=True,
        extra="forbid"
    )

    query: str = Field(
        min_length=1,
        max_length=50000,
        description="New software bug report or technical question."
    )

    top_k: int = Field(
        default=5,
        ge=1,
        le=5
    )

    allowed_statuses: list[str] | None = Field(
        default=None
    )


# ============================================================
# RAG ANSWER GENERATION RESPONSE
# ============================================================

class RAGAnswerResponse(BaseModel):

    query: str

    answer: str

    llm_model: str

    embedding_model: str

    total_index_chunks: int

    retrieved_source_count: int

    cited_issue_ids: list[str]

    unsupported_issue_ids: list[str]

    citation_status: str

    sources: list[RAGSource]

    grounding_note: str
