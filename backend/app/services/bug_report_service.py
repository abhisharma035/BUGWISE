
import re
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from app.schemas.bug_report import (
    BugReportCreate,
    BugReportResponse,
    BugReportUpdate
)


ANALYSIS_FIELDS = (
    "priority_prediction",
    "team_recommendation",
    "resolution_time_estimate",
    "duplicate_detection",
    "rag_analysis",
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
            created_at=document["created_at"],
            assigned_team=document.get("assigned_team"),
            review_status=document.get("review_status"),
            updated_at=document.get("updated_at"),
            duplicate_of=(
                str(document["duplicate_of"])
                if document.get("duplicate_of") else None
            ),
            external_source=document.get("external_source"),
            external_id=document.get("external_id"),
            external_url=document.get("external_url"),
        )

    @staticmethod
    def attach_analysis(
        report: BugReportResponse,
        analysis: dict | None
    ) -> BugReportResponse:
        """Merge the latest analysis document into a report response."""

        if analysis is None:
            return report

        update = {
            "has_analysis": True,
            "latest_analysis_id": str(analysis["_id"]),
            "analyzed_at": analysis.get("analyzed_at"),
        }

        for field in ANALYSIS_FIELDS:
            update[field] = analysis.get(field)

        return report.model_copy(update=update)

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

        return self.attach_analysis(report, analysis)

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

    async def update_bug_report(
        self,
        report_id: str,
        update: BugReportUpdate
    ) -> BugReportResponse | None:
        """Change the lifecycle status or assigned team of a report."""

        if not ObjectId.is_valid(report_id):
            return None

        changes = update.model_dump(exclude_none=True)

        if not changes:
            raise ValueError("No changes supplied.")

        if "duplicate_of" in changes:
            target_id = changes["duplicate_of"]

            if not ObjectId.is_valid(target_id):
                raise ValueError("duplicate_of is not a valid bug report ID.")

            if target_id == report_id:
                raise ValueError("A bug report cannot be a duplicate of itself.")

            target = await self.collection.find_one(
                {"_id": ObjectId(target_id)},
                {"_id": 1}
            )
            if target is None:
                raise ValueError("duplicate_of target bug report does not exist.")

            changes["duplicate_of"] = ObjectId(target_id)
            changes.setdefault("status", "Duplicate")

        changes["updated_at"] = datetime.now(timezone.utc)

        existing = await self.collection.find_one(
            {"_id": ObjectId(report_id)},
            {"_id": 1}
        )

        if existing is None:
            return None

        await self.collection.update_one(
            {"_id": ObjectId(report_id)},
            {"$set": changes}
        )

        return await self.get_bug_report(report_id)

    async def bulk_update_status(
        self,
        ids: list[str],
        new_status: str
    ) -> dict:
        """Set the status of several reports. Returns updated and missing IDs."""

        updated: list[str] = []
        missing: list[str] = []
        now = datetime.now(timezone.utc)

        for report_id in dict.fromkeys(ids):
            if not ObjectId.is_valid(report_id):
                missing.append(report_id)
                continue

            existing = await self.collection.find_one(
                {"_id": ObjectId(report_id)},
                {"_id": 1}
            )
            if existing is None:
                missing.append(report_id)
                continue

            await self.collection.update_one(
                {"_id": ObjectId(report_id)},
                {"$set": {"status": new_status, "updated_at": now}}
            )
            updated.append(report_id)

        return {"updated": updated, "not_found": missing, "status": new_status}

    async def _latest_analyses(
        self,
        bug_ids: list | None = None
    ) -> dict:
        """Return the latest analysis per bug using ONE query."""

        query: dict = {}

        if bug_ids is not None:
            query = {"bug_report_id": {"$in": bug_ids}}

        cursor = self.analysis_collection.find(query).sort(
            "analyzed_at", -1
        )

        documents = await cursor.to_list(length=None)

        latest: dict = {}

        for document in documents:
            latest.setdefault(document["bug_report_id"], document)

        return latest

    async def _build_filter(
        self,
        status: str | None,
        priority: str | None,
        search: str | None,
        project_name: str | None
    ) -> dict:
        query: dict = {}

        if status:
            query["status"] = status

        if project_name:
            query["project_name"] = project_name

        if search:
            pattern = {"$regex": re.escape(search), "$options": "i"}
            query["$or"] = [
                {"summary": pattern},
                {"description": pattern},
            ]

        if priority:
            latest = await self._latest_analyses()
            matching = [
                bug_id
                for bug_id, analysis in latest.items()
                if (analysis.get("priority_prediction") or {}).get(
                    "predicted_priority"
                ) == priority
            ]
            query["_id"] = {"$in": matching}

        return query

    async def list_bug_reports(
        self,
        skip: int = 0,
        limit: int = 50,
        status: str | None = None,
        priority: str | None = None,
        search: str | None = None,
        project_name: str | None = None
    ) -> tuple[list[BugReportResponse], int]:
        """Retrieve a page of bug reports and the total match count.

        Latest analyses are loaded with a single batched query
        instead of one query per report.
        """

        query = await self._build_filter(
            status, priority, search, project_name
        )

        total = await self.collection.count_documents(query)

        cursor = (
            self.collection
            .find(query)
            .sort("created_at", -1)
            .skip(skip)
            .limit(limit)
        )

        documents = await cursor.to_list(length=limit)

        latest = await self._latest_analyses(
            [document["_id"] for document in documents]
        )

        reports = [
            self.attach_analysis(
                self.serialize_report(document),
                latest.get(document["_id"])
            )
            for document in documents
        ]

        return reports, total
