
import math
from datetime import date, datetime
from functools import partial
from typing import Any

from bson import ObjectId
from starlette.concurrency import run_in_threadpool

from app.services.priority_service import predict_priority
from app.services.team_recommendation_service import recommend_team
from app.services.resolution_time_service import estimate_resolution_time
from app.services.bug_analysis_service import BugAnalysisService

from app.schemas.bug_analysis import BugAnalysisCreate


def make_bson_safe(value: Any) -> Any:
    """
    Convert NumPy/Pandas-style values into BSON-compatible values.
    """

    if isinstance(value, dict):
        return {
            str(key): make_bson_safe(item)
            for key, item in value.items()
        }

    if isinstance(value, (list, tuple)):
        return [make_bson_safe(item) for item in value]

    # Convert arrays into ordinary Python lists.
    if hasattr(value, "tolist"):
        return make_bson_safe(value.tolist())

    # Convert NumPy scalar values into Python scalars.
    if hasattr(value, "item"):
        try:
            return make_bson_safe(value.item())
        except (ValueError, TypeError):
            pass

    if isinstance(value, float):
        return value if math.isfinite(value) else None

    if value is None or isinstance(
        value,
        (str, int, bool, datetime, date, ObjectId)
    ):
        return value

    raise TypeError(
        f"Unsupported analysis result type: {type(value).__name__}"
    )


def validate_analysis_result(
    result: Any,
    component_name: str
) -> dict:
    """Ensure a component returned a dictionary."""

    if not isinstance(result, dict):
        raise TypeError(
            f"{component_name} must return a dictionary."
        )

    return make_bson_safe(result)


class UnifiedBugAnalysisService:
    """
    Runs all five existing BugWise AI components
    for an already submitted bug report.
    """

    def __init__(
        self,
        database: Any,
        model_loader: Any,
        duplicate_service: Any,
        rag_generation_service: Any
    ):

        self.database = database
        self.model_loader = model_loader
        self.duplicate_service = duplicate_service
        self.rag_generation_service = rag_generation_service

        self.analysis_storage = BugAnalysisService(database)

    async def analyze_bug_report(
        self,
        bug_report_id: str,
        top_k: int = 5
    ):
        """Run the complete AI analysis and store its results."""

        # --------------------------------------------------
        # 1. FETCH THE ORIGINAL BUG REPORT
        # --------------------------------------------------

        report = await self.database["bug_reports"].find_one(
            {"_id": ObjectId(bug_report_id)}
        )

        if report is None:
            raise LookupError("Bug report not found.")

        summary = report.get("summary", "")
        description = report.get("description", "")

        if not isinstance(summary, str) or not summary.strip():
            raise ValueError("Bug report summary is missing.")

        if not isinstance(description, str) or not description.strip():
            raise ValueError("Bug report description is missing.")

        print("\n===== STARTING UNIFIED BUGWISE ANALYSIS =====")

        # --------------------------------------------------
        # 2. PRIORITY PREDICTION
        # --------------------------------------------------

        print("\nRunning priority prediction...")

        priority_result = await run_in_threadpool(
            predict_priority,
            summary,
            description,
            self.model_loader.priority_model
        )

        priority_result = validate_analysis_result(
            priority_result,
            "Priority prediction"
        )

        print("Priority prediction completed.")

        # --------------------------------------------------
        # 3. TEAM RECOMMENDATION
        # --------------------------------------------------

        print("\nRunning developer team recommendation...")

        team_result = await run_in_threadpool(
            recommend_team,
            summary,
            description
        )

        team_result = validate_analysis_result(
            team_result,
            "Team recommendation"
        )

        print("Team recommendation completed.")

        # --------------------------------------------------
        # 4. RESOLUTION-TIME ESTIMATION
        # --------------------------------------------------

        print("\nEstimating resolution time...")

        resolution_result = await run_in_threadpool(
            estimate_resolution_time,
            self.model_loader.resolution_model
        )

        resolution_result = validate_analysis_result(
            resolution_result,
            "Resolution-time estimation"
        )

        print("Resolution-time estimation completed.")

        # --------------------------------------------------
        # 5. DUPLICATE DETECTION
        # --------------------------------------------------

        print("\nSearching for similar historical bugs...")

        duplicate_result = await run_in_threadpool(
            self.duplicate_service.find_similar_bugs,
            summary,
            description,
            top_k
        )

        duplicate_result = validate_analysis_result(
            duplicate_result,
            "Duplicate detection"
        )

        print("Duplicate detection completed.")

        # --------------------------------------------------
        # 6. RAG ANSWER GENERATION
        # --------------------------------------------------

        print("\nGenerating historical debugging insights...")

        rag_query = (
            f"Bug Summary: {summary}\n\n"
            f"Bug Description: {description}"
        )

        rag_call = partial(
            self.rag_generation_service.generate_answer,
            query=rag_query,
            top_k=top_k
        )

        rag_result = await run_in_threadpool(rag_call)

        rag_result = validate_analysis_result(
            rag_result,
            "RAG generation"
        )

        print("RAG generation completed.")

        # --------------------------------------------------
        # 7. PREPARE THE COMBINED ANALYSIS
        # --------------------------------------------------

        analysis_data = BugAnalysisCreate(
            priority_prediction=priority_result,
            team_recommendation=team_result,
            resolution_time_estimate=resolution_result,
            duplicate_detection=duplicate_result,
            rag_analysis=rag_result
        )

        # --------------------------------------------------
        # 8. STORE THE RESULTS IN MONGODB
        # --------------------------------------------------

        print("\nSaving unified analysis to MongoDB...")

        saved_analysis = await self.analysis_storage.create_analysis(
            bug_report_id=bug_report_id,
            analysis=analysis_data
        )

        print("Unified analysis saved successfully.")

        print("\n===== BUGWISE ANALYSIS COMPLETED =====")

        return saved_analysis
