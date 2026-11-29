
from pymongo import ASCENDING, DESCENDING, IndexModel


async def initialize_database(db):
    """Create BugWise collections and their indexes."""

    required_collections = [
        "bug_reports",
        "bug_analyses",
        "feedback",
        "workspace_settings",
        "analysis_jobs",
        "users",
        "bug_comments"
    ]

    # Find collections that already exist.
    existing_collections = set(
        await db.list_collection_names()
    )

    # Create only missing collections.
    for collection_name in required_collections:

        if collection_name not in existing_collections:
            await db.create_collection(collection_name)
            print(f"Created collection: {collection_name}")

        else:
            print(f"Collection already exists: {collection_name}")

    # --------------------------------------------------
    # BUG REPORT INDEXES
    # --------------------------------------------------

    await db["bug_reports"].create_indexes([
        IndexModel(
            [("created_at", DESCENDING)],
            name="idx_bug_reports_created_at"
        ),
        IndexModel(
            [
                ("status", ASCENDING),
                ("created_at", DESCENDING)
            ],
            name="idx_bug_reports_status_created"
        )
    ])

    # --------------------------------------------------
    # BUG ANALYSIS INDEXES
    # --------------------------------------------------

    await db["bug_analyses"].create_indexes([
        IndexModel(
            [("bug_report_id", ASCENDING)],
            name="idx_analyses_bug_report"
        ),
        IndexModel(
            [("analyzed_at", DESCENDING)],
            name="idx_analyses_created_at"
        )
    ])

    # --------------------------------------------------
    # FEEDBACK INDEXES
    # --------------------------------------------------

    await db["feedback"].create_indexes([
        IndexModel(
            [("analysis_id", ASCENDING)],
            name="idx_feedback_analysis"
        ),
        IndexModel(
            [("bug_report_id", ASCENDING), ("created_at", DESCENDING)],
            name="idx_feedback_bug_report_created"
        ),
        IndexModel(
            [("created_at", DESCENDING)],
            name="idx_feedback_created_at"
        )
    ])

    await db["analysis_jobs"].create_indexes([
        IndexModel(
            [("bug_report_id", ASCENDING), ("created_at", DESCENDING)],
            name="idx_analysis_jobs_bug_created"
        ),
        IndexModel(
            [("status", ASCENDING)],
            name="idx_analysis_jobs_status"
        )
    ])

    await db["bug_comments"].create_indexes([
        IndexModel(
            [("bug_report_id", ASCENDING), ("created_at", ASCENDING)],
            name="idx_comments_bug_created"
        )
    ])

    await db["users"].create_indexes([
        IndexModel(
            [("email", ASCENDING)],
            name="idx_users_email_unique",
            unique=True
        )
    ])

    print("\nBugWise database collections and indexes are ready!")
