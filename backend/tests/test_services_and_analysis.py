import unittest

from fastapi.testclient import TestClient

from app.api.routes.bug_reports import router as bug_router
from app.api.routes.explanation import router as explanation_router
from app.api.routes.settings import router as settings_router
from app.api.routes.unified_analysis import router as unified_router
from app.services.explainability_service import explain_priority
from app.services.priority_service import predict_priority
from app.services.resolution_time_service import estimate_resolution_time
from app.services.unified_bug_analysis_service import make_bson_safe
from tests.helpers import build_app, build_priority_model, build_resolution_package

import numpy as np

BUG = {
    "summary": "Server crash with null pointer exception",
    "description": "Production cluster crash causes data loss after compaction.",
}


class PriorityServiceTests(unittest.TestCase):
    def setUp(self):
        self.model = build_priority_model()

    def test_score_belongs_to_the_predicted_class(self):
        result = predict_priority(BUG["summary"], BUG["description"], self.model)
        predicted = result["predicted_priority"]
        self.assertEqual(
            result["predicted_class_score"], result["class_scores"][predicted]
        )
        self.assertAlmostEqual(sum(result["class_scores"].values()), 1.0, places=2)

    def test_errors(self):
        with self.assertRaises(RuntimeError):
            predict_priority("a", "b", None)
        with self.assertRaises(ValueError):
            predict_priority("", "", self.model)

    def test_explanation_terms(self):
        result = explain_priority(BUG["summary"], BUG["description"], self.model)
        self.assertIn(result["predicted_priority"], {"Urgent", "High", "Normal", "Low"})
        self.assertTrue(result["supporting_terms"])
        self.assertTrue(
            all(item["contribution"] > 0 for item in result["supporting_terms"])
        )
        self.assertTrue(
            all(item["contribution"] < 0 for item in result["opposing_terms"])
        )
        with self.assertRaises(ValueError):
            explain_priority("", "", self.model)


class ResolutionAndSerializationTests(unittest.TestCase):
    def test_resolution_estimate_is_flagged_non_personalized(self):
        result = estimate_resolution_time(build_resolution_package())
        self.assertFalse(result["personalized_estimate"])
        self.assertAlmostEqual(result["estimated_hours"], 300.0, places=1)
        self.assertAlmostEqual(result["estimated_days"], 12.5, places=1)

    def test_resolution_rejects_bad_package(self):
        with self.assertRaises(TypeError):
            estimate_resolution_time(None)
        with self.assertRaises(ValueError):
            estimate_resolution_time({})

    def test_make_bson_safe(self):
        cleaned = make_bson_safe(
            {"a": np.float64(1.5), "b": np.array([1, 2]), "c": float("nan"), 5: (1, 2)}
        )
        self.assertEqual(cleaned, {"a": 1.5, "b": [1, 2], "c": None, "5": [1, 2]})
        with self.assertRaises(TypeError):
            make_bson_safe(object())


class UnifiedAnalysisApiTests(unittest.TestCase):
    def client(self, **kwargs):
        app = build_app([bug_router, unified_router, explanation_router], **kwargs)
        return TestClient(app, raise_server_exceptions=False)

    def submit(self, client):
        response = client.post("/api/v1/bugs/", json=BUG)
        return response.json()["id"]

    def test_full_analysis_persists_and_enriches_report(self):
        client = self.client()
        bug_id = self.submit(client)

        response = client.post(f"/api/v1/bugs/{bug_id}/analyze")
        self.assertEqual(response.status_code, 201, response.text)
        body = response.json()
        for key in (
            "priority_prediction",
            "team_recommendation",
            "resolution_time_estimate",
            "duplicate_detection",
            "rag_analysis",
        ):
            self.assertIsNotNone(body[key], key)

        report = client.get(f"/api/v1/bugs/{bug_id}").json()
        self.assertTrue(report["has_analysis"])
        self.assertEqual(
            report["priority_prediction"]["predicted_priority"],
            body["priority_prediction"]["predicted_priority"],
        )

    def test_rag_outage_returns_503_not_500(self):
        client = self.client(rag_error=RuntimeError("Ollama is offline"))
        bug_id = self.submit(client)
        response = client.post(f"/api/v1/bugs/{bug_id}/analyze")
        self.assertEqual(response.status_code, 503)
        self.assertIn("Ollama", response.json()["detail"])

    def test_unexpected_error_returns_generic_500(self):
        client = self.client(rag_error=KeyError("boom"))
        bug_id = self.submit(client)
        response = client.post(f"/api/v1/bugs/{bug_id}/analyze")
        self.assertEqual(response.status_code, 500)
        self.assertNotIn("boom", response.text)

    def test_missing_services_returns_503(self):
        client = self.client(with_models=False)
        bug_id = self.submit(client)
        self.assertEqual(client.post(f"/api/v1/bugs/{bug_id}/analyze").status_code, 503)

    def test_invalid_and_unknown_ids(self):
        client = self.client()
        self.assertEqual(client.post("/api/v1/bugs/zzz/analyze").status_code, 400)
        self.assertEqual(
            client.post("/api/v1/bugs/" + "a" * 24 + "/analyze").status_code, 404
        )

    def test_explanation_endpoint(self):
        client = self.client()
        bug_id = self.submit(client)
        response = client.get(f"/api/v1/bugs/{bug_id}/explanation")
        self.assertEqual(response.status_code, 200)
        self.assertIn("supporting_terms", response.json())
        self.assertEqual(client.get("/api/v1/bugs/zzz/explanation").status_code, 400)
        self.assertEqual(
            client.get("/api/v1/bugs/" + "a" * 24 + "/explanation").status_code, 404
        )


class SettingsApiTests(unittest.TestCase):
    def setUp(self):
        self.app = build_app([settings_router], with_models=False)
        self.client = TestClient(self.app)

    def test_defaults_when_nothing_stored(self):
        body = self.client.get("/api/v1/settings/").json()
        self.assertEqual(body["settings"]["profile"]["name"], "BugWise User")
        self.assertIsNone(body["updated_at"])

    def test_save_and_reload_round_trip(self):
        payload = {
            "profile": {"name": "  Asha  ", "email": "asha@example.com"},
            "workspacePreferences": {"pageSize": "50", "compact": True},
        }
        saved = self.client.put("/api/v1/settings/", json=payload)
        self.assertEqual(saved.status_code, 200)
        loaded = self.client.get("/api/v1/settings/").json()["settings"]
        self.assertEqual(loaded["profile"]["name"], "Asha")
        self.assertEqual(loaded["workspacePreferences"]["pageSize"], "50")
        self.assertTrue(loaded["workspacePreferences"]["compact"])

    def test_rejects_invalid_values(self):
        put = lambda body: self.client.put("/api/v1/settings/", json=body).status_code
        self.assertEqual(put({"profile": {"name": "   "}}), 422)
        self.assertEqual(put({"profile": {"name": "A", "email": "not-an-email"}}), 422)
        self.assertEqual(put({"workspacePreferences": {"pageSize": "100"}}), 422)
        self.assertEqual(put({"unknown": {}}), 422)

    def test_corrupted_stored_section_falls_back_instead_of_500(self):
        collection = self.app.state.db["workspace_settings"]
        collection.documents.append(
            {
                "_id": "default",
                "profile": {"name": "Kept", "email": ""},
                "workspacePreferences": {"pageSize": "9999"},
            }
        )
        response = self.client.get("/api/v1/settings/")
        self.assertEqual(response.status_code, 200)
        settings = response.json()["settings"]
        self.assertEqual(settings["profile"]["name"], "Kept")
        self.assertEqual(settings["workspacePreferences"]["pageSize"], "25")

    def test_503_without_database(self):
        del self.app.state.db
        self.assertEqual(self.client.get("/api/v1/settings/").status_code, 503)


if __name__ == "__main__":
    unittest.main()
