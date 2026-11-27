
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from app.schemas.bug_report import (
    BugReportCreate,
    BugReportResponse
)


class BugReportService:
    """Handles storing and retrieving bug reports in MongoDB."""

    def __init__(self, database: Any):
        self.collection = database["bug_reports"]

    @staticmethod
    def serialize_report(document: dict) -> BugReportResponse:
        """Convert a MongoDB document into an API response."""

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

    async def create_bug_report(
        self,
        report: BugReportCreate
    ) -> BugReportResponse:
        """Save a new bug report in MongoDB."""

        document = report.model_dump()

        # Add backend-managed fields.
        document["status"] = "Submitted"
        document["created_at"] = datetime.now(timezone.utc)

        # Insert the document into MongoDB.
        result = await self.collection.insert_one(document)

        # Add the MongoDB-generated ID.
        document["_id"] = result.inserted_id

        return self.serialize_report(document)

    async def get_bug_report(
        self,
        report_id: str
    ) -> BugReportResponse | None:
        """Retrieve one bug report using its ID."""

        if not ObjectId.is_valid(report_id):
            return None

        document = await self.collection.find_one(
            {"_id": ObjectId(report_id)}
        )

        if document is None:
            return None

        return self.serialize_report(document)

    async def list_bug_reports(
        self,
        skip: int = 0,
        limit: int = 50
    ) -> list[BugReportResponse]:
        """Retrieve bug reports, newest first."""

        cursor = (
            self.collection
            .find({})
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )

        documents = await cursor.to_list(length=limit)

        return [
            self.serialize_report(document)
            for document in documents
        ]
