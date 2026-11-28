
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId

from app.schemas.feedback import (
    FeedbackCreate,
    FeedbackResponse
)


class FeedbackService:
    """Stores and retrieves human review feedback."""

    def __init__(self, database: Any):

        self.feedback_collection = database["feedback"]
        self.bug_collection = database["bug_reports"]
        self.analysis_collection = database["bug_analyses"]

    @staticmethod
    def serialize_feedback(
        document: dict
    ) -> FeedbackResponse:
        """Convert MongoDB document into API response."""

        analysis_id = document.get("analysis_id")

        return FeedbackResponse(
            id=str(document["_id"]),
            bug_report_id=str(document["bug_report_id"]),
            analysis_id=(
                str(analysis_id) if analysis_id else None
            ),
            decision=document["decision"],
            corrected_priority=document.get("corrected_priority"),
            corrected_team=document.get("corrected_team"),
            comments=document.get("comments"),
            created_at=document["created_at"]
        )

    async def create_feedback(
        self,
        bug_report_id: str,
        feedback: FeedbackCreate
    ) -> FeedbackResponse:
        """Store feedback for an existing bug report."""

        bug_id = ObjectId(bug_report_id)

        # Verify that the bug report exists.
        report = await self.bug_collection.find_one(
            {"_id": bug_id},
            {"_id": 1}
        )

        if report is None:
            raise LookupError("Bug report not found.")

        # Validate the optional analysis reference.
        analysis_id = None

        if feedback.analysis_id:

            if not ObjectId.is_valid(feedback.analysis_id):
                raise ValueError("Invalid analysis ID.")

            analysis_id = ObjectId(feedback.analysis_id)

            analysis = await self.analysis_collection.find_one(
                {
                    "_id": analysis_id,
                    "bug_report_id": bug_id
                },
                {"_id": 1}
            )

            if analysis is None:
                raise LookupError(
                    "Analysis not found for this bug report."
                )

        # Prepare the feedback document.
        document = feedback.model_dump(
            exclude_none=True,
            exclude={"analysis_id"}
        )

        document["bug_report_id"] = bug_id

        if analysis_id is not None:
            document["analysis_id"] = analysis_id

        document["created_at"] = datetime.now(timezone.utc)

        # Store feedback in MongoDB.
        result = await self.feedback_collection.insert_one(
            document
        )

        document["_id"] = result.inserted_id

        # Record the review outcome on the bug report so that
        # reviewed items leave the human-review queue.
        review_status = (
            "Needs Revision"
            if feedback.decision == "needs_revision"
            else "Reviewed"
        )

        update_fields = {
            "review_status": review_status,
            "updated_at": document["created_at"]
        }

        if feedback.corrected_team:
            update_fields["assigned_team"] = feedback.corrected_team

        await self.bug_collection.update_one(
            {"_id": bug_id},
            {"$set": update_fields}
        )

        return self.serialize_feedback(document)

    async def get_feedback_for_bug(
        self,
        bug_report_id: str,
        limit: int = 20
    ) -> list[FeedbackResponse]:
        """Retrieve feedback associated with a bug report."""

        bug_id = ObjectId(bug_report_id)

        report = await self.bug_collection.find_one(
            {"_id": bug_id},
            {"_id": 1}
        )

        if report is None:
            raise LookupError("Bug report not found.")

        cursor = (
            self.feedback_collection
            .find({"bug_report_id": bug_id})
            .sort("created_at", -1)
            .limit(limit)
        )

        documents = await cursor.to_list(length=limit)

        return [
            self.serialize_feedback(document)
            for document in documents
        ]
