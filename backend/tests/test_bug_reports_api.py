import os
import unittest

from bson import ObjectId
from fastapi.testclient import TestClient

from app.api.routes.bug_analyses import router as analyses_router
from app.api.routes.bug_reports import router as bug_router
from app.api.routes.feedback import router as feedback_router
from tests.helpers import build_app

VALID_BUG = {
    "summary": "Server crashes with null pointer",
    "description": "The server crashes whenever the compaction task runs twice.",
    "project_name": "Cassandra",
}


def make_client(**kwargs):
    app = build_app(
        [bug_router, analyses_router, feedback_router],
        with_models=False,
        **kwargs,
    )
    return TestClient(app), app


class BugReportApiTests(unittest.TestCase):
    def setUp(self):
        self.client, self.app = make_client()

    def create(self, **overrides):
        payload = {**VALID_BUG, **overrides}
        response = self.client.post("/api/v1/bugs/", json=payload)
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()

    def test_create_returns_submitted_report(self):
        report = self.create()
        self.assertEqual(report["status"], "Submitted")
        self.assertFalse(report["has_analysis"])
        self.assertIsNone(report["review_status"])

    def test_create_rejects_short_summary_and_unknown_fields(self):
        bad = self.client.post(
            "/api/v1/bugs/", json={**VALID_BUG, "summary": "abc"}
        )
        self.assertEqual(bad.status_code, 422)
        extra = self.client.post(
            "/api/v1/bugs/", json={**VALID_BUG, "hacker": "x"}
        )
        self.assertEqual(extra.status_code, 422)

    def test_get_invalid_id_is_400_and_unknown_is_404(self):
        self.assertEqual(self.client.get("/api/v1/bugs/not-an-id").status_code, 400)
        self.assertEqual(
            self.client.get(f"/api/v1/bugs/{ObjectId()}").status_code, 404
        )

    def test_list_pagination_and_total_header(self):
        for index in range(5):
            self.create(summary=f"Bug number {index} exists here")
        response = self.client.get("/api/v1/bugs/?skip=1&limit=2")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(len(response.json()), 2)
        self.assertEqual(response.headers["X-Total-Count"], "5")

    def test_list_filters_by_search_status_and_project(self):
        a = self.create(summary="Memory leak in heap manager")
        self.create(summary="Typo on settings page", project_name="Spark")
        self.client.patch(f"/api/v1/bugs/{a['id']}", json={"status": "Triaged"})

        by_search = self.client.get("/api/v1/bugs/?search=memory")
        self.assertEqual([r["id"] for r in by_search.json()], [a["id"]])

        by_status = self.client.get("/api/v1/bugs/?status=Triaged")
        self.assertEqual(by_status.headers["X-Total-Count"], "1")

        by_project = self.client.get("/api/v1/bugs/?project_name=Spark")
        self.assertEqual(by_project.headers["X-Total-Count"], "1")

        # Regex metacharacters in search must be treated literally.
        literal = self.client.get("/api/v1/bugs/?search=.*")
        self.assertEqual(literal.json(), [])

    def test_list_rejects_bad_filters(self):
        self.assertEqual(self.client.get("/api/v1/bugs/?status=Bogus").status_code, 422)
        self.assertEqual(self.client.get("/api/v1/bugs/?priority=Bogus").status_code, 422)
        self.assertEqual(self.client.get("/api/v1/bugs/?limit=1000").status_code, 422)

    def test_list_priority_filter_and_batched_analysis_lookup(self):
        urgent = self.create(summary="Urgent crash in production")
        normal = self.create(summary="Normal logging request here")
        for bug, label in ((urgent, "Urgent"), (normal, "Normal")):
            self.client.post(
                f"/api/v1/bugs/{bug['id']}/analyses",
                json={"priority_prediction": {"predicted_priority": label}},
            )

        response = self.client.get("/api/v1/bugs/?priority=Urgent")
        data = response.json()
        self.assertEqual([r["id"] for r in data], [urgent["id"]])
        self.assertTrue(data[0]["has_analysis"])

        analyses = self.app.state.db["bug_analyses"]
        analyses.find_calls = 0
        self.client.get("/api/v1/bugs/?limit=100")
        # One batched query, not one per report (the old N+1 bug).
        self.assertEqual(analyses.find_calls, 1)

    def test_patch_updates_status_and_team(self):
        bug = self.create()
        response = self.client.patch(
            f"/api/v1/bugs/{bug['id']}",
            json={"status": "In Progress", "assigned_team": "Storage"},
        )
        self.assertEqual(response.status_code, 200)
        body = response.json()
        self.assertEqual(body["status"], "In Progress")
        self.assertEqual(body["assigned_team"], "Storage")
        self.assertIsNotNone(body["updated_at"])

    def test_patch_validation_and_errors(self):
        bug = self.create()
        url = f"/api/v1/bugs/{bug['id']}"
        self.assertEqual(self.client.patch(url, json={"status": "Bogus"}).status_code, 422)
        self.assertEqual(self.client.patch(url, json={}).status_code, 422)
        self.assertEqual(
            self.client.patch("/api/v1/bugs/zzz", json={"status": "Resolved"}).status_code, 400
        )
        self.assertEqual(
            self.client.patch(f"/api/v1/bugs/{ObjectId()}", json={"status": "Resolved"}).status_code,
            404,
        )


class FeedbackAndAnalysisTests(unittest.TestCase):
    def setUp(self):
        self.client, self.app = make_client()
        self.bug = self.client.post("/api/v1/bugs/", json=VALID_BUG).json()

    def test_feedback_marks_report_reviewed_and_assigns_team(self):
        response = self.client.post(
            f"/api/v1/bugs/{self.bug['id']}/feedback",
            json={"decision": "approved", "corrected_team": "Storage"},
        )
        self.assertEqual(response.status_code, 201)
        report = self.client.get(f"/api/v1/bugs/{self.bug['id']}").json()
        self.assertEqual(report["review_status"], "Reviewed")
        self.assertEqual(report["assigned_team"], "Storage")

    def test_needs_revision_keeps_item_in_queue(self):
        self.client.post(
            f"/api/v1/bugs/{self.bug['id']}/feedback",
            json={"decision": "needs_revision"},
        )
        report = self.client.get(f"/api/v1/bugs/{self.bug['id']}").json()
        self.assertEqual(report["review_status"], "Needs Revision")

    def test_feedback_validation(self):
        url = f"/api/v1/bugs/{self.bug['id']}/feedback"
        self.assertEqual(self.client.post(url, json={"decision": "maybe"}).status_code, 422)
        self.assertEqual(
            self.client.post(url, json={"decision": "approved", "analysis_id": "bad"}).status_code,
            400,
        )
        self.assertEqual(
            self.client.post(
                f"/api/v1/bugs/{ObjectId()}/feedback", json={"decision": "approved"}
            ).status_code,
            404,
        )
        self.assertEqual(
            self.client.post("/api/v1/bugs/zzz/feedback", json={"decision": "approved"}).status_code,
            400,
        )

    def test_feedback_history_is_newest_first(self):
        url = f"/api/v1/bugs/{self.bug['id']}/feedback"
        self.client.post(url, json={"decision": "needs_revision"})
        self.client.post(url, json={"decision": "approved"})
        history = self.client.get(url).json()
        self.assertEqual(len(history), 2)
        self.assertEqual(history[0]["decision"], "approved")

    def test_analysis_store_and_retrieve(self):
        url = f"/api/v1/bugs/{self.bug['id']}/analyses"
        self.assertEqual(self.client.post(url, json={}).status_code, 422)
        created = self.client.post(
            url, json={"priority_prediction": {"predicted_priority": "High"}}
        )
        self.assertEqual(created.status_code, 201)
        listed = self.client.get(url).json()
        self.assertEqual(len(listed), 1)
        self.assertEqual(
            self.client.get(f"/api/v1/bugs/{ObjectId()}/analyses").status_code, 404
        )


class ApiKeyTests(unittest.TestCase):
    def setUp(self):
        self._old = os.environ.get("BUGWISE_API_KEY")

    def tearDown(self):
        if self._old is None:
            os.environ.pop("BUGWISE_API_KEY", None)
        else:
            os.environ["BUGWISE_API_KEY"] = self._old

    def test_open_when_no_key_configured(self):
        os.environ.pop("BUGWISE_API_KEY", None)
        client, _ = make_client(protected=True)
        self.assertEqual(client.get("/api/v1/bugs/").status_code, 200)

    def test_requires_matching_key_when_configured(self):
        os.environ["BUGWISE_API_KEY"] = "secret-key"
        client, _ = make_client(protected=True)
        self.assertEqual(client.get("/api/v1/bugs/").status_code, 401)
        self.assertEqual(
            client.get("/api/v1/bugs/", headers={"X-API-Key": "wrong"}).status_code, 401
        )
        self.assertEqual(
            client.get("/api/v1/bugs/", headers={"X-API-Key": "secret-key"}).status_code, 200
        )


if __name__ == "__main__":
    unittest.main()
