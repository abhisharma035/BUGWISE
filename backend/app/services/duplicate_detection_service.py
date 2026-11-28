
"""
BugWise - Duplicate Bug Detection Service

Uses the original Phase 5 word and character TF-IDF
vectorizers with cosine similarity.

Only historical records whose stored features can be
reproduced from their current text are searched.
"""

import threading

import numpy as np
import pandas as pd

from scipy.sparse import hstack, vstack
from sklearn.metrics.pairwise import cosine_similarity


class DuplicateDetectionService:

    """
    Retrieves historically similar software bug reports.

    Important:
        Similarity indicates textual resemblance.
        It does not prove that two reports are duplicates.
    """

    def __init__(self, duplicate_package):

        # ----------------------------------------------------
        # 1. VALIDATE MODEL PACKAGE
        # ----------------------------------------------------

        required_keys = {
            "word_vectorizer",
            "char_vectorizer",
            "feature_matrix",
            "index_records",
            "historical_cutoff",
            "maximum_candidates",
            "thresholds"
        }

        if not isinstance(duplicate_package, dict):

            raise TypeError(
                "Invalid duplicate detection model package."
            )

        missing_keys = required_keys - set(
            duplicate_package.keys()
        )

        if missing_keys:

            raise ValueError(
                f"Missing duplicate model components: "
                f"{sorted(missing_keys)}"
            )

        # ----------------------------------------------------
        # 2. RETRIEVE SAVED MODEL COMPONENTS
        # ----------------------------------------------------

        self.word_vectorizer = (
            duplicate_package["word_vectorizer"]
        )

        self.char_vectorizer = (
            duplicate_package["char_vectorizer"]
        )

        self.full_feature_matrix = (
            duplicate_package["feature_matrix"]
        )

        self.full_records = (
            duplicate_package["index_records"]
        )

        self.cutoff = pd.to_datetime(
            duplicate_package["historical_cutoff"],
            utc=True
        )

        self.maximum_candidates = min(
            5,
            int(duplicate_package["maximum_candidates"])
        )

        self.thresholds = (
            duplicate_package["thresholds"]
        )

        # ----------------------------------------------------
        # 3. SELECT HISTORICAL RECORDS
        # ----------------------------------------------------

        created_dates = pd.to_datetime(
            self.full_records["Created_Parsed"],
            errors="coerce",
            utc=True
        )

        historical_mask = (
            created_dates < self.cutoff
        ).to_numpy()

        historical_positions = np.flatnonzero(
            historical_mask
        )

        self.historical_count = len(
            historical_positions
        )

        # ----------------------------------------------------
        # 4. VERIFY HISTORICAL FEATURE ALIGNMENT
        # ----------------------------------------------------
        # Reconstruct the historical feature vectors using
        # the same raw text representation verified in
        # our Phase 5 artifact audit.

        verified_positions = []
        mismatched_positions = []

        batch_size = 128

        for start in range(
            0,
            len(historical_positions),
            batch_size
        ):

            positions = historical_positions[
                start:start + batch_size
            ]

            batch = self.full_records.iloc[
                positions
            ]

            texts = []

            for _, record in batch.iterrows():

                summary = self._safe_text(
                    record["Summary"]
                )

                description = self._safe_text(
                    record["Description"]
                )

                combined_text = (
                    summary + " " + description
                ).strip()

                texts.append(combined_text)

            # Recreate the original word features.
            word_features = (
                self.word_vectorizer.transform(texts)
            )

            # Recreate the original character features.
            char_features = (
                self.char_vectorizer.transform(texts)
            )

            reconstructed_matrix = hstack(
                [
                    word_features,
                    char_features
                ],
                format="csr"
            )

            original_matrix = (
                self.full_feature_matrix[positions]
            )

            difference = (
                reconstructed_matrix - original_matrix
            ).tocsr()

            # Ignore negligible numerical differences.
            difference.data[
                np.abs(difference.data) <= 1e-10
            ] = 0

            difference.eliminate_zeros()

            row_mismatches = (
                difference.getnnz(axis=1) > 0
            )

            for local_position, mismatch in enumerate(
                row_mismatches
            ):

                original_position = positions[
                    local_position
                ]

                if mismatch:

                    mismatched_positions.append(
                        original_position
                    )

                else:

                    verified_positions.append(
                        original_position
                    )

        # ----------------------------------------------------
        # 5. BUILD VERIFIED HISTORICAL INDEX
        # ----------------------------------------------------

        self.verified_positions = np.asarray(
            verified_positions,
            dtype=np.int64
        )

        self.excluded_positions = np.asarray(
            mismatched_positions,
            dtype=np.int64
        )

        self.historical_records = (
            self.full_records
            .iloc[self.verified_positions]
            .reset_index(drop=True)
        )

        self.historical_feature_matrix = (
            self.full_feature_matrix[
                self.verified_positions
            ]
        )

        self.verified_historical_count = (
            len(self.historical_records)
        )
        self._lock = threading.RLock()

        self.excluded_historical_count = (
            len(self.excluded_positions)
        )

        # ----------------------------------------------------
        # 6. VALIDATE THE FINAL INDEX
        # ----------------------------------------------------

        if (
            self.historical_feature_matrix.shape[0]
            != self.verified_historical_count
        ):

            raise ValueError(
                "Historical feature matrix and records "
                "are not aligned."
            )

        if self.verified_historical_count == 0:

            raise ValueError(
                "No verified historical bug records available."
            )

        print("\n===== DUPLICATE DETECTION INDEX READY =====")

        print(
            "Historical records:",
            self.historical_count
        )

        print(
            "Verified historical records:",
            self.verified_historical_count
        )

        print(
            "Excluded unverifiable historical records:",
            self.excluded_historical_count
        )

        print(
            "Historical cutoff:",
            self.cutoff
        )

    # --------------------------------------------------------
    # SAFE TEXT CONVERSION
    # --------------------------------------------------------

    @staticmethod
    def _safe_text(value):

        if value is None:
            return ""

        if pd.isna(value):
            return ""

        return str(value)

    # --------------------------------------------------------
    # SIMILARITY BAND CLASSIFICATION
    # --------------------------------------------------------

    def _get_similarity_band(self, score):

        if score >= self.thresholds["high"]:

            return "High"

        elif score >= self.thresholds["moderate"]:

            return "Moderate"

        elif score >= self.thresholds["low"]:

            return "Low"

        return "Weak"

    def add_historical_bug(
        self,
        issue_id: str,
        summary: str,
        description: str = "",
        status: str = "Resolved",
        resolution: str = "Fixed",
        created: str = "",
    ) -> dict:
        """Append a newly resolved bug to the live duplicate-detection index."""

        issue_key = str(issue_id).strip()
        combined = f"{self._safe_text(summary)} {self._safe_text(description)}".strip()
        if not issue_key or not combined:
            raise ValueError("issue_id and text are required.")

        with self._lock:
            existing_ids = set(self.historical_records["Issue id"].astype(str))
            if issue_key in existing_ids:
                return {
                    "indexed": False,
                    "reason": "already_indexed",
                    "issue_id": issue_key,
                    "total_historical_records": self.verified_historical_count,
                }

            word_vec = self.word_vectorizer.transform([combined])
            char_vec = self.char_vectorizer.transform([combined])
            new_vec = hstack([word_vec, char_vec], format="csr")

            self.historical_feature_matrix = vstack(
                [self.historical_feature_matrix, new_vec],
                format="csr",
            )

            new_row = pd.DataFrame([{
                "Issue id": issue_key,
                "Summary": self._safe_text(summary),
                "Description": self._safe_text(description),
                "Created": str(created or ""),
                "Created_Parsed": pd.Timestamp.utcnow(),
                "Status": str(status or "Resolved"),
                "Resolution": str(resolution or "Fixed"),
            }])

            self.historical_records = pd.concat(
                [self.historical_records, new_row],
                ignore_index=True,
            )
            self.verified_historical_count = len(self.historical_records)

            return {
                "indexed": True,
                "issue_id": issue_key,
                "total_historical_records": self.verified_historical_count,
            }

    # --------------------------------------------------------
    # FIND SIMILAR HISTORICAL BUGS
    # --------------------------------------------------------

    def find_similar_bugs(
        self,
        summary,
        description="",
        top_k=5
    ):

        """
        Search for similar historical bug reports.

        Parameters:
            summary:
                New bug report summary.

            description:
                New bug report description.

            top_k:
                Maximum number of candidates, up to five.

        Returns:
            Dictionary containing candidate reports,
            cosine similarity scores and evidence.
        """

        # ----------------------------------------------------
        # 1. VALIDATE INPUT
        # ----------------------------------------------------

        if not isinstance(summary, str):

            raise ValueError(
                "Summary must be a string."
            )

        if not isinstance(description, str):

            raise ValueError(
                "Description must be a string."
            )

        combined_text = (
            summary + " " + description
        ).strip()

        if not combined_text:

            raise ValueError(
                "Summary and description cannot both be empty."
            )

        if (
            not isinstance(top_k, int)
            or isinstance(top_k, bool)
            or top_k < 1
        ):

            raise ValueError(
                "top_k must be a positive integer."
            )

        top_k = min(
            top_k,
            self.maximum_candidates
        )

        # ----------------------------------------------------
        # 2. CREATE QUERY FEATURES
        # ----------------------------------------------------

        word_features = (
            self.word_vectorizer.transform(
                [combined_text]
            )
        )

        char_features = (
            self.char_vectorizer.transform(
                [combined_text]
            )
        )

        query_features = hstack(
            [
                word_features,
                char_features
            ],
            format="csr"
        )

        # ----------------------------------------------------
        # 3. CALCULATE COSINE SIMILARITY
        # ----------------------------------------------------

        with self._lock:
            feature_matrix = self.historical_feature_matrix
            records_snapshot = self.historical_records

        similarity_scores = cosine_similarity(
            query_features,
            feature_matrix
        )[0]

        # ----------------------------------------------------
        # 4. RANK HISTORICAL CANDIDATES
        # ----------------------------------------------------

        ranked_positions = np.argsort(
            -similarity_scores,
            kind="stable"
        )

        candidates = []

        for position in ranked_positions:

            score = float(
                similarity_scores[position]
            )

            # Do not return zero-similarity candidates.
            if score <= 0:
                break

            record = (
                records_snapshot.iloc[
                    int(position)
                ]
            )

            candidates.append({

                "rank": len(candidates) + 1,

                "issue_id": self._safe_text(
                    record["Issue id"]
                ),

                "summary": self._safe_text(
                    record["Summary"]
                ),

                "status": self._safe_text(
                    record["Status"]
                ),

                "resolution": self._safe_text(
                    record["Resolution"]
                ),

                "created": self._safe_text(
                    record["Created"]
                ),

                "similarity_score": round(
                    score,
                    4
                ),

                "similarity_band": (
                    self._get_similarity_band(score)
                )
            })

            if len(candidates) >= top_k:
                break

        # ----------------------------------------------------
        # 5. PREPARE RESPONSE
        # ----------------------------------------------------

        return {

            "total_historical_candidates": (
                self.verified_historical_count
            ),

            "excluded_unverifiable_historical_records": (
                self.excluded_historical_count
            ),

            "historical_cutoff": (
                self.cutoff.isoformat()
            ),

            "requested_candidates": top_k,

            "returned_candidates": len(candidates),

            "candidates": candidates,

            "similarity_note": (
                "Cosine similarity measures textual resemblance. "
                "It does not establish that two bug reports "
                "are duplicates. Human verification is required."
            )
        }
