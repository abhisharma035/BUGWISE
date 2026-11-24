
import pandas as pd
import numpy as np
import faiss

from sentence_transformers import SentenceTransformer


class BugWiseRetriever:

    """
    Searches historical Cassandra bug reports using
    Sentence Transformer embeddings and a FAISS index.
    """

    def __init__(
        self,
        index_path,
        chunks_path,
        model_name="sentence-transformers/all-MiniLM-L6-v2",
        device="cpu"
    ):

        # Load the saved FAISS vector index.

        self.index = faiss.read_index(
            str(index_path)
        )


        # Load the original chunk metadata.

        self.chunks = pd.read_csv(
            chunks_path,
            dtype={"Issue id": "string"}
        )


        # Ensure metadata rows match vector positions.

        if self.index.ntotal != len(self.chunks):

            raise ValueError(
                "FAISS index and chunk metadata counts do not match."
            )


        # Load the embedding model.

        self.model = SentenceTransformer(
            model_name,
            device=device
        )

        self.model_name = model_name


    def search(
        self,
        query,
        top_k=5,
        allowed_statuses=None
    ):

        """
        Returns the most relevant historical bug reports.

        Parameters:
            query:
                New bug report or natural-language question.

            top_k:
                Maximum number of unique historical issues.

            allowed_statuses:
                Optional list such as ["Resolved"].

        Returns:
            A DataFrame containing ranked historical bug reports.
        """

        # Validate the incoming query.

        if not isinstance(query, str) or not query.strip():

            raise ValueError(
                "Search query cannot be empty."
            )


        if not isinstance(top_k, int) or top_k < 1:

            raise ValueError(
                "top_k must be a positive integer."
            )


        # Convert the new query into a normalized embedding.

        query_embedding = self.model.encode(
            [query],
            convert_to_numpy=True,
            normalize_embeddings=True
        )

        query_embedding = np.ascontiguousarray(
            query_embedding,
            dtype=np.float32
        )


        # Search the entire vector index.
        # We search all chunks so duplicate chunks belonging
        # to one issue do not prevent finding enough unique issues.

        scores, indices = self.index.search(
            query_embedding,
            self.index.ntotal
        )


        # Prepare optional status filtering.

        if allowed_statuses is not None:

            allowed_statuses = {
                str(status).strip().casefold()
                for status in allowed_statuses
            }


        results = []

        seen_issue_ids = set()


        # Results are already ordered by similarity score.

        for score, index_position in zip(
            scores[0],
            indices[0]
        ):


            if index_position < 0:

                continue


            record = self.chunks.iloc[
                int(index_position)
            ]


            issue_id = str(
                record["Issue id"]
            )


            # Avoid returning several chunks from the same issue.

            if issue_id in seen_issue_ids:

                continue


            status = (
                str(record.get("Status", "")).strip()
            )


            # Apply optional status filtering.

            if (
                allowed_statuses is not None
                and status.casefold() not in allowed_statuses
            ):

                continue


            seen_issue_ids.add(
                issue_id
            )


            results.append({

                "Rank": len(results) + 1,

                "Issue id": issue_id,

                "Similarity Score": float(score),

                "Summary": record["Summary"],

                "Status": status,

                "Priority": record.get("Priority", ""),

                "Resolution": record.get("Resolution", ""),

                "Created": record.get("Created", ""),

                "Resolved": record.get("Resolved", ""),

                "Matched Chunk": int(
                    record["chunk_number"]
                ),

                "Retrieved Evidence": record["chunk_text"]

            })


            if len(results) >= top_k:

                break


        return pd.DataFrame(results)
