
"""
BugWise - RAG Retrieval Service

Connects the original Phase 5 FAISS retriever
to the FastAPI backend.

The original Phase 5 retrieval implementation
is reused without modifying its artifacts.
"""

import importlib.util
import threading

from datetime import datetime, timezone
from pathlib import Path

import numpy as np
import pandas as pd


# ============================================================
# PROJECT PATHS
# ============================================================

PROJECT_ROOT = Path(__file__).resolve().parents[3]

RAG_ARTIFACT_DIR = (
    PROJECT_ROOT
    / "dataset"
    / "processed"
    / "phase5_final_evaluation"
    / "bugwise_phase5_package"
    / "rag"
)

FAISS_INDEX_PATH = (
    RAG_ARTIFACT_DIR / "faiss_index.bin"
)

HISTORICAL_CHUNKS_PATH = (
    RAG_ARTIFACT_DIR / "historical_bug_chunks.csv"
)

RETRIEVER_SCRIPT_PATH = (
    RAG_ARTIFACT_DIR / "rag_retriever.py"
)

EMBEDDING_MODEL_NAME = (
    "sentence-transformers/all-MiniLM-L6-v2"
)


# ============================================================
# LOAD ORIGINAL PHASE 5 RETRIEVER CLASS
# ============================================================

def load_original_retriever_class():
    """
    Import BugWiseRetriever directly from the
    original Phase 5 package.
    """

    if not RETRIEVER_SCRIPT_PATH.is_file():

        raise FileNotFoundError(
            f"Original RAG retriever not found: "
            f"{RETRIEVER_SCRIPT_PATH}"
        )

    spec = importlib.util.spec_from_file_location(
        "bugwise_phase5_rag_retriever",
        RETRIEVER_SCRIPT_PATH
    )

    if spec is None or spec.loader is None:

        raise ImportError(
            "Could not load the original RAG retriever module."
        )

    module = importlib.util.module_from_spec(spec)

    spec.loader.exec_module(module)

    return module.BugWiseRetriever


# ============================================================
# RAG RETRIEVAL SERVICE
# ============================================================

class BugWiseRAGService:

    """
    Reusable historical bug retrieval service.

    Loads the original FAISS index, historical chunks
    and Sentence Transformer embedding model once.
    """

    def __init__(self):

        print("\n===== INITIALIZING BUGWISE RAG =====")

        # ----------------------------------------------------
        # 1. VERIFY ARTIFACT FILES
        # ----------------------------------------------------

        required_files = [
            FAISS_INDEX_PATH,
            HISTORICAL_CHUNKS_PATH,
            RETRIEVER_SCRIPT_PATH
        ]

        for file_path in required_files:

            if not file_path.is_file():

                raise FileNotFoundError(
                    f"RAG artifact missing: {file_path}"
                )

        # ----------------------------------------------------
        # 2. LOAD ORIGINAL RETRIEVER CLASS
        # ----------------------------------------------------

        RetrieverClass = load_original_retriever_class()

        # ----------------------------------------------------
        # 3. INITIALIZE FAISS AND EMBEDDING MODEL
        # ----------------------------------------------------

        print("Loading original FAISS retriever...")

        self.retriever = RetrieverClass(
            index_path=FAISS_INDEX_PATH,
            chunks_path=HISTORICAL_CHUNKS_PATH,
            model_name=EMBEDDING_MODEL_NAME,
            device="cpu"
        )

        self.ready = True
        self._lock = threading.RLock()

        # ----------------------------------------------------
        # 4. RECORD RETRIEVAL INFORMATION
        # ----------------------------------------------------

        self.total_chunks = len(
            self.retriever.chunks
        )

        self.total_index_vectors = (
            self.retriever.index.ntotal
        )

        self.embedding_model = (
            self.retriever.model_name
        )

        # ----------------------------------------------------
        # 5. VERIFY INDEX
        # ----------------------------------------------------

        if self.total_chunks != self.total_index_vectors:

            raise ValueError(
                "FAISS index and historical chunks are not aligned."
            )

        print("\n===== BUGWISE RAG READY =====")

        print(
            "FAISS vectors:",
            self.total_index_vectors
        )

        print(
            "Historical chunks:",
            self.total_chunks
        )

        print(
            "Embedding model:",
            self.embedding_model
        )

    # --------------------------------------------------------
    # SEARCH HISTORICAL BUG REPORTS
    # --------------------------------------------------------

    def retrieve(
        self,
        query,
        top_k=5,
        allowed_statuses=None
    ):
        """
        Retrieve relevant historical bug reports.

        Parameters:
            query:
                New bug report or technical question.

            top_k:
                Maximum number of unique historical bugs.

            allowed_statuses:
                Optional statuses such as ["Resolved"].

        Returns:
            Dictionary containing ranked historical sources.
        """

        # ----------------------------------------------------
        # 1. VALIDATE INPUT
        # ----------------------------------------------------

        if not isinstance(query, str) or not query.strip():

            raise ValueError(
                "RAG search query cannot be empty."
            )

        if (
            not isinstance(top_k, int)
            or isinstance(top_k, bool)
            or top_k < 1
            or top_k > 5
        ):

            raise ValueError(
                "top_k must be between 1 and 5."
            )

        if not self.ready:

            raise RuntimeError(
                "BugWise RAG service is unavailable."
            )

        # ----------------------------------------------------
        # 2. CALL ORIGINAL PHASE 5 RETRIEVER
        # ----------------------------------------------------

        with self._lock:
            results = self.retriever.search(
                query=query,
                top_k=top_k,
                allowed_statuses=allowed_statuses
            )

        # ----------------------------------------------------
        # 3. CONVERT DATAFRAME INTO API-FRIENDLY RECORDS
        # ----------------------------------------------------

        sources = []

        for record in results.to_dict(
            orient="records"
        ):

            sources.append({

                "rank": int(record["Rank"]),

                "issue_id": str(record["Issue id"]),

                "similarity_score": round(
                    float(record["Similarity Score"]),
                    4
                ),

                "summary": self._clean_value(
                    record["Summary"]
                ),

                "status": self._clean_value(
                    record["Status"]
                ),

                "priority": self._clean_value(
                    record["Priority"]
                ),

                "resolution": self._clean_value(
                    record["Resolution"]
                ),

                "created": self._clean_value(
                    record["Created"]
                ),

                "resolved": self._clean_value(
                    record["Resolved"]
                ),

                "matched_chunk": int(
                    record["Matched Chunk"]
                ),

                "retrieved_evidence": self._clean_value(
                    record["Retrieved Evidence"]
                )

            })

        # ----------------------------------------------------
        # 4. RETURN RETRIEVAL RESULTS
        # ----------------------------------------------------

        return {

            "query": query,

            "embedding_model": self.embedding_model,

            "total_index_chunks": self.total_chunks,

            "requested_results": top_k,

            "returned_results": len(sources),

            "sources": sources,

            "retrieval_note": (
                "Results are historical text matches. "
                "Similarity does not guarantee relevance, "
                "duplicate status or applicability of a past fix."
            )
        }

    # --------------------------------------------------------
    # DYNAMIC KNOWLEDGE BASE INGESTION
    # --------------------------------------------------------

    @staticmethod
    def chunk_text(text: str, chunk_size: int = 750, overlap: int = 100) -> list[str]:
        cleaned = " ".join(str(text or "").split())
        if not cleaned:
            return []
        if len(cleaned) <= chunk_size:
            return [cleaned]
        chunks = []
        step = max(1, chunk_size - overlap)
        for start in range(0, len(cleaned), step):
            piece = cleaned[start:start + chunk_size].strip()
            if piece:
                chunks.append(piece)
            if start + chunk_size >= len(cleaned):
                break
        return chunks

    def add_bug_to_index(
        self,
        issue_id: str,
        summary: str,
        description: str,
        status: str = "Resolved",
        priority: str = "",
        resolution: str = "Fixed",
        created: str = "",
        resolved: str = "",
    ) -> dict:
        """Dynamically embed and append a newly resolved bug to the live FAISS index."""

        if not self.ready:
            raise RuntimeError("BugWise RAG service is unavailable.")

        issue_key = str(issue_id).strip()
        if not issue_key:
            raise ValueError("issue_id is required.")

        combined = f"Summary: {summary}\nDescription: {description}".strip()
        text_chunks = self.chunk_text(combined[:12000])
        if not text_chunks:
            raise ValueError("Bug text cannot be empty.")

        now_iso = datetime.now(timezone.utc).isoformat()
        resolved_ts = resolved or now_iso

        with self._lock:
            existing_ids = set(self.retriever.chunks["Issue id"].astype(str))
            if issue_key in existing_ids:
                return {
                    "indexed": False,
                    "reason": "already_indexed",
                    "issue_id": issue_key,
                    "added_chunks": 0,
                    "total_index_chunks": self.total_chunks,
                }

            embeddings = self.retriever.model.encode(
                text_chunks,
                convert_to_numpy=True,
                normalize_embeddings=True,
            )
            embeddings = np.ascontiguousarray(embeddings, dtype=np.float32)

            self.retriever.index.add(embeddings)

            new_rows = pd.DataFrame([
                {
                    "Issue id": issue_key,
                    "Summary": str(summary or ""),
                    "Status": str(status or "Resolved"),
                    "Priority": str(priority or ""),
                    "Resolution": str(resolution or "Fixed"),
                    "Created": str(created or ""),
                    "Resolved": str(resolved_ts),
                    "chunk_number": idx,
                    "chunk_text": chunk,
                }
                for idx, chunk in enumerate(text_chunks)
            ])

            self.retriever.chunks = pd.concat(
                [self.retriever.chunks, new_rows],
                ignore_index=True,
            )
            self.total_chunks = len(self.retriever.chunks)
            self.total_index_vectors = int(self.retriever.index.ntotal)

            return {
                "indexed": True,
                "issue_id": issue_key,
                "added_chunks": len(text_chunks),
                "total_index_chunks": self.total_chunks,
            }

    # --------------------------------------------------------
    # CLEAN VALUES FOR JSON RESPONSES
    # --------------------------------------------------------

    @staticmethod
    def _clean_value(value):

        if pd.isna(value):
            return ""

        if hasattr(value, "item"):
            value = value.item()

        return str(value)
