
"""
BugWise - RAG Retrieval Service

Connects the original Phase 5 FAISS retriever
to the FastAPI backend.

The original Phase 5 retrieval implementation
is reused without modifying its artifacts.
"""

import importlib.util

from pathlib import Path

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
    # CLEAN VALUES FOR JSON RESPONSES
    # --------------------------------------------------------

    @staticmethod
    def _clean_value(value):

        if pd.isna(value):
            return ""

        if hasattr(value, "item"):
            value = value.item()

        return str(value)
