
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from app.schemas.bug_analysis import (
    BugAnalysisCreate,
    BugAnalysisResponse
)


class BugAnalysisService:
    """Stores and retrieves ML analysis results in MongoDB."""

    def __init__(self, database: Any):

        self.database = database

        self.analysis_collection = database["bug_analyses"]

        self.bug_collection = database["bug_reports"]

    @staticmethod
    def serialize_analysis(
        document: dict
    ) -> BugAnalysisResponse:
        """Convert MongoDB document into API response."""

        return BugAnalysisResponse(
            id=str(document["_id"]),

            bug_report_id=str(document["bug_report_id"]),

            priority_prediction=document.get(
                "priority_prediction"
            ),

            team_recommendation=document.get(
                "team_recommendation"
            ),

            resolution_time_estimate=document.get(
                "resolution_time_estimate"
            ),

            duplicate_detection=document.get(
                "duplicate_detection"
            ),

            rag_analysis=document.get(
                "rag_analysis"
            ),

            analyzed_at=document["analyzed_at"]
        )

    async def create_analysis(
        self,
        bug_report_id: str,
        analysis: BugAnalysisCreate
    ) -> BugAnalysisResponse | None:
        """Save analysis results against an existing bug report."""

        report_object_id = ObjectId(bug_report_id)

        # Verify that the original bug report exists.
        report = await self.bug_collection.find_one(
            {"_id": report_object_id},
            {"_id": 1}
        )

        if report is None:
            return None

        # Convert the request into a MongoDB document.
        document = analysis.model_dump(
            exclude_none=True
        )

        # Connect the analysis to its original bug report.
        document["bug_report_id"] = report_object_id

        # Record the analysis timestamp.
        document["analyzed_at"] = datetime.now(
            timezone.utc
        )

        # Insert analysis into MongoDB.
        result = await self.analysis_collection.insert_one(
            document
        )

        document["_id"] = result.inserted_id

        return self.serialize_analysis(document)

    async def get_analyses_for_bug(
        self,
        bug_report_id: str,
        limit: int = 20
    ) -> list[BugAnalysisResponse] | None:
        """Retrieve all analysis records for one bug report."""

        report_object_id = ObjectId(bug_report_id)

        # Ensure the bug report exists.
        report = await self.bug_collection.find_one(
            {"_id": report_object_id},
            {"_id": 1}
        )

        if report is None:
            return None

        cursor = (
            self.analysis_collection
            .find({"bug_report_id": report_object_id})
            .sort("analyzed_at", -1)
            .limit(limit)
        )

        documents = await cursor.to_list(
            length=limit
        )

        return [
            self.serialize_analysis(document)
            for document in documents
        ]
