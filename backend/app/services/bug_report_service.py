
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from app.schemas.bug_report import (
    BugReportCreate,
    BugReportResponse
)


class BugReportService:
    """Handles bug reports and their latest saved AI analysis."""

    def __init__(self, database: Any):
        self.collection = database["bug_reports"]
        self.analysis_collection = database["bug_analyses"]

    @staticmethod
    def serialize_report(document: dict) -> BugReportResponse:
        """Convert a MongoDB bug report into an API response."""

        return BugReportResponse(
            id=str(document["_id"]),
            summary=document["summary"],
            description=document["description"],
            project_name=document.get("project_name"),
            component=document.get("component"),
            environment=document.get("environment"),
            status=document["status"],
            created_at=document["created_at"]
        )

    async def serialize_report_with_analysis(
        self,
        document: dict
    ) -> BugReportResponse:
        """Return a bug report enriched with its latest AI analysis."""

        report = self.serialize_report(document)

        analysis = await self.analysis_collection.find_one(
            {"bug_report_id": document["_id"]},
            sort=[("analyzed_at", -1)]
        )

        if analysis is None:
            return report

        return report.model_copy(
            update={
                "has_analysis": True,
                "latest_analysis_id": str(analysis["_id"]),
                "analyzed_at": analysis.get("analyzed_at"),
                "priority_prediction": analysis.get(
                    "priority_prediction"
                ),
                "team_recommendation": analysis.get(
                    "team_recommendation"
                ),
                "resolution_time_estimate": analysis.get(
                    "resolution_time_estimate"
                ),
                "duplicate_detection": analysis.get(
                    "duplicate_detection"
                ),
                "rag_analysis": analysis.get(
                    "rag_analysis"
                )
            }
        )

    async def create_bug_report(
        self,
        report: BugReportCreate
    ) -> BugReportResponse:
        """Save a new bug report in MongoDB."""

        document = report.model_dump()

        document["status"] = "Submitted"
        document["created_at"] = datetime.now(timezone.utc)

        result = await self.collection.insert_one(document)
        document["_id"] = result.inserted_id

        # A newly submitted report has no AI analysis yet.
        return self.serialize_report(document)

    async def get_bug_report(
        self,
        report_id: str
    ) -> BugReportResponse | None:
        """Retrieve one bug report with its latest AI analysis."""

        if not ObjectId.is_valid(report_id):
            return None

        document = await self.collection.find_one(
            {"_id": ObjectId(report_id)}
        )

        if document is None:
            return None

        return await self.serialize_report_with_analysis(document)

    async def list_bug_reports(
        self,
        skip: int = 0,
        limit: int = 50
    ) -> list[BugReportResponse]:
        """Retrieve bug reports with their latest AI analyses."""

        cursor = (
            self.collection
            .find({})
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )

        documents = await cursor.to_list(length=limit)

        reports = []

        for document in documents:
            report = await self.serialize_report_with_analysis(
                document
            )
            reports.append(report)

        return reports
