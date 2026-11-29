"""Tests for security hardening and the extra product features."""

import os
import unittest
from types import SimpleNamespace

from bson import ObjectId
from fastapi.testclient import TestClient

from app.api.routes.auth import router as auth_router
from app.api.routes.bug_reports import router as bug_router
from app.api.routes.comments import router as comments_router
from app.api.routes.feedback import router as feedback_router
from app.core.auth import create_access_token
from app.core.config import DEFAULT_JWT_SECRET, validate_production_config
from app.db.local_store import LocalMongoDatabase
from app.services.integration_service import verify_github_signature, verify_jira_secret
from tests.helpers import FakeDatabase, build_app

BUG = {
    "summary": "Replication lag after node restart",
    "description": "Replicas fall minutes behind after a rolling restart of the cluster.",
}


class EnvIsolatedTestCase(unittest.TestCase):
    ENV_KEYS = (
        "BUGWISE_ENV", "BUGWISE_AUTH_REQUIRED", "JWT_SECRET_KEY",
        "MONGODB_URI", "BUGWISE_API_KEY",
    )

    def setUp(self):
        self._saved = {k: os.environ.get(k) for k in self.ENV_KEYS}
        for key in self.ENV_KEYS:
            os.environ.pop(key, None)

    def tearDown(self):
        for key, value in self._saved.items():
            if value is None:
                os.environ.pop(key, None)
            else:
                os.environ[key] = value


class RegistrationAndAdminTests(EnvIsolatedTestCase):
    def setUp(self):
        super().setUp()
        self.app = build_app([auth_router], with_models=False)
        self.client = TestClient(self.app)

    def register(self, email, role=None, token=None):
        body = {"name": "Some User", "email": email, "password": "Password123!"}
        if role:
            body["role"] = role
        headers = {"Authorization": f"Bearer {token}"} if token else {}
        return self.client.post("/api/v1/auth/register", json=body, headers=headers)

    def test_first_user_is_admin_and_later_users_cannot_self_promote(self):
        first = self.register("first@x.io")
        self.assertEqual(first.json()["user"]["role"], "admin")

        attacker = self.register("attacker@x.io", role="admin")
        self.assertEqual(attacker.status_code, 201)
        self.assertEqual(attacker.json()["user"]["role"], "developer")

    def test_admin_can_create_privileged_accounts(self):
        admin_token = self.register("root@x.io").json()["access_token"]
        reviewer = self.register("rev@x.io", role="reviewer", token=admin_token)
        self.assertEqual(reviewer.json()["user"]["role"], "reviewer")

    def test_user_management_is_admin_only_and_never_leaks_hashes(self):
        admin_token = self.register("root@x.io").json()["access_token"]
        dev = self.register("dev@x.io").json()
        auth = lambda t: {"Authorization": f"Bearer {t}"}

        self.assertEqual(self.client.get("/api/v1/auth/users").status_code, 401)
        self.assertEqual(
            self.client.get("/api/v1/auth/users", headers=auth(dev["access_token"])).status_code, 403
        )

        listing = self.client.get("/api/v1/auth/users", headers=auth(admin_token))
        self.assertEqual(listing.status_code, 200)
        self.assertEqual(len(listing.json()), 2)
        self.assertNotIn("password_hash", listing.text)

        promote = self.client.patch(
            f"/api/v1/auth/users/{dev['user']['id']}/role",
            json={"role": "reviewer"},
            headers=auth(admin_token),
        )
        self.assertEqual(promote.json()["role"], "reviewer")

    def test_last_admin_cannot_be_demoted_and_bad_ids_are_rejected(self):
        first = self.register("root@x.io").json()
        token = first["access_token"]
        auth = {"Authorization": f"Bearer {token}"}

        demote = self.client.patch(
            f"/api/v1/auth/users/{first['user']['id']}/role", json={"role": "developer"}, headers=auth
        )
        self.assertEqual(demote.status_code, 409)
        self.assertEqual(
            self.client.patch("/api/v1/auth/users/zzz/role", json={"role": "admin"}, headers=auth).status_code, 400
        )
        self.assertEqual(
            self.client.patch(f"/api/v1/auth/users/{ObjectId()}/role", json={"role": "admin"}, headers=auth).status_code,
            404,
        )


class ProductionGuardTests(EnvIsolatedTestCase):
    def test_development_has_no_requirements(self):
        self.assertEqual(validate_production_config(), [])

    def test_production_rejects_default_secret_and_open_auth(self):
        os.environ["BUGWISE_ENV"] = "production"
        problems = " ".join(validate_production_config())
        self.assertIn("JWT_SECRET_KEY", problems)
        self.assertIn("BUGWISE_AUTH_REQUIRED", problems)
        self.assertIn("MONGODB_URI", problems)

    def test_production_rejects_short_or_default_secret_explicitly(self):
        os.environ.update({
            "BUGWISE_ENV": "production", "BUGWISE_AUTH_REQUIRED": "true",
            "MONGODB_URI": "mongodb://x", "JWT_SECRET_KEY": DEFAULT_JWT_SECRET,
        })
        self.assertTrue(validate_production_config())
        os.environ["JWT_SECRET_KEY"] = "short"
        self.assertTrue(validate_production_config())

    def test_production_accepts_a_proper_configuration(self):
        os.environ.update({
            "BUGWISE_ENV": "production", "BUGWISE_AUTH_REQUIRED": "true",
            "MONGODB_URI": "mongodb://x", "JWT_SECRET_KEY": "x" * 40,
        })
        self.assertEqual(validate_production_config(), [])

    def test_webhooks_without_secrets_are_rejected_only_in_production(self):
        self.assertTrue(verify_github_signature(b"{}", None, None))
        self.assertTrue(verify_jira_secret(None, None))

        os.environ["BUGWISE_ENV"] = "production"
        self.assertFalse(verify_github_signature(b"{}", None, None))
        self.assertFalse(verify_jira_secret(None, None))


class HealthReportsDatabaseModeTests(EnvIsolatedTestCase):
    def test_health_distinguishes_atlas_from_local_fallback(self):
        import tempfile
        from pathlib import Path

        import app.main as main

        main.app.state.model_loader = SimpleNamespace(loaded=True, get_status=lambda: {})
        client = TestClient(main.app)

        main.app.state.db = FakeDatabase()
        self.assertEqual(client.get("/health").json()["database"], "mongodb-atlas")

        with tempfile.TemporaryDirectory() as tmp:
            main.app.state.db = LocalMongoDatabase(Path(tmp) / "db.json")
            body = client.get("/health").json()
            self.assertEqual(body["database"], "local-json-fallback")

        del main.app.state.db
        down = client.get("/health").json()
        self.assertEqual(down["database"], "unavailable")
        self.assertEqual(down["status"], "unhealthy")


class ProductFeatureTests(EnvIsolatedTestCase):
    def setUp(self):
        super().setUp()
        self.app = build_app([bug_router, comments_router], with_models=False)
        self.client = TestClient(self.app)

    def create(self, **overrides):
        response = self.client.post("/api/v1/bugs/", json={**BUG, **overrides})
        self.assertEqual(response.status_code, 201, response.text)
        return response.json()

    # ---- comments ----
    def test_comments_are_stored_in_order_and_validated(self):
        bug = self.create()
        url = f"/api/v1/bugs/{bug['id']}/comments"

        self.assertEqual(self.client.post(url, json={"body": "  "}).status_code, 422)
        self.assertEqual(self.client.post(url, json={"body": "x" * 2001}).status_code, 422)

        self.client.post(url, json={"body": "First thoughts"})
        self.client.post(url, json={"body": "Reproduced on 5.0"})
        comments = self.client.get(url).json()
        self.assertEqual([c["body"] for c in comments], ["First thoughts", "Reproduced on 5.0"])
        self.assertEqual(comments[0]["author"], "Anonymous")

    def test_comments_reject_bad_and_unknown_bug_ids(self):
        self.assertEqual(self.client.get("/api/v1/bugs/zzz/comments").status_code, 400)
        self.assertEqual(self.client.get(f"/api/v1/bugs/{ObjectId()}/comments").status_code, 404)
        self.assertEqual(
            self.client.post(f"/api/v1/bugs/{ObjectId()}/comments", json={"body": "hi"}).status_code, 404
        )

    # ---- duplicate_of ----
    def test_marking_a_duplicate_links_and_sets_status(self):
        original, copy = self.create(), self.create(summary="Same replication lag issue again")
        response = self.client.patch(f"/api/v1/bugs/{copy['id']}", json={"duplicate_of": original["id"]})
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(body["status"], "Duplicate")
        self.assertEqual(body["duplicate_of"], original["id"])

    def test_duplicate_of_validation(self):
        bug = self.create()
        url = f"/api/v1/bugs/{bug['id']}"
        self.assertEqual(self.client.patch(url, json={"duplicate_of": bug["id"]}).status_code, 422)
        self.assertEqual(self.client.patch(url, json={"duplicate_of": str(ObjectId())}).status_code, 422)
        self.assertEqual(self.client.patch(url, json={"duplicate_of": "short"}).status_code, 422)
        self.assertEqual(self.client.patch(url, json={"duplicate_of": "z" * 24}).status_code, 422)

    # ---- bulk ----
    def test_bulk_status_updates_existing_and_reports_missing(self):
        a, b = self.create(), self.create(summary="Another distinct bug here")
        missing = str(ObjectId())
        response = self.client.post(
            "/api/v1/bugs/bulk-status",
            json={"ids": [a["id"], b["id"], missing, "not-an-id", a["id"]], "status": "Resolved"},
        )
        self.assertEqual(response.status_code, 200, response.text)
        body = response.json()
        self.assertEqual(sorted(body["updated"]), sorted([a["id"], b["id"]]))
        self.assertEqual(sorted(body["not_found"]), sorted([missing, "not-an-id"]))
        self.assertEqual(self.client.get(f"/api/v1/bugs/{a['id']}").json()["status"], "Resolved")

    def test_bulk_status_validation(self):
        post = lambda body: self.client.post("/api/v1/bugs/bulk-status", json=body).status_code
        self.assertEqual(post({"ids": [], "status": "Resolved"}), 422)
        self.assertEqual(post({"ids": ["a" * 24], "status": "Bogus"}), 422)
        self.assertEqual(post({"ids": ["a" * 24] * 101, "status": "Resolved"}), 422)

    # ---- CSV export ----
    def test_csv_export_respects_filters_and_neutralises_formulas(self):
        self.create(summary="=HYPERLINK(\"http://evil\",\"click\")")
        self.create(summary="Normal bug about caching layer")

        response = self.client.get("/api/v1/bugs/export.csv")
        self.assertEqual(response.status_code, 200)
        self.assertTrue(response.headers["content-type"].startswith("text/csv"))
        self.assertIn("attachment", response.headers["content-disposition"])

        lines = response.text.strip().splitlines()
        self.assertEqual(len(lines), 3)  # header + 2 rows
        self.assertTrue(lines[0].startswith("id,summary"))
        self.assertIn("'=HYPERLINK", response.text)
        self.assertNotIn(",=HYPERLINK", response.text)

        filtered = self.client.get("/api/v1/bugs/export.csv?search=caching")
        self.assertEqual(len(filtered.text.strip().splitlines()), 2)

        # "export.csv" must not be swallowed by the /{report_id} route.
        self.assertEqual(self.client.get("/api/v1/bugs/export.csv?status=Bogus").status_code, 422)


class RoleBasedAccessTests(EnvIsolatedTestCase):
    def setUp(self):
        super().setUp()
        os.environ["BUGWISE_AUTH_REQUIRED"] = "true"
        self.app = build_app([bug_router, feedback_router], with_models=False, protected=True)
        self.client = TestClient(self.app)

    def headers(self, role):
        token = create_access_token({"sub": f"u-{role}", "role": role, "name": role.title()})
        return {"Authorization": f"Bearer {token}"}

    def test_developers_cannot_submit_reviews_or_bulk_update_but_reviewers_can(self):
        bug = self.client.post("/api/v1/bugs/", json=BUG, headers=self.headers("developer")).json()
        feedback_url = f"/api/v1/bugs/{bug['id']}/feedback"

        self.assertEqual(
            self.client.post(feedback_url, json={"decision": "approved"}, headers=self.headers("developer")).status_code,
            403,
        )
        self.assertEqual(
            self.client.post(feedback_url, json={"decision": "approved"}, headers=self.headers("reviewer")).status_code,
            201,
        )

        bulk = {"ids": [bug["id"]], "status": "Triaged"}
        self.assertEqual(
            self.client.post("/api/v1/bugs/bulk-status", json=bulk, headers=self.headers("developer")).status_code,
            403,
        )
        self.assertEqual(
            self.client.post("/api/v1/bugs/bulk-status", json=bulk, headers=self.headers("admin")).status_code, 200
        )

    def test_unauthenticated_requests_are_rejected_when_auth_required(self):
        self.assertEqual(self.client.get("/api/v1/bugs/").status_code, 401)
        self.assertEqual(
            self.client.get("/api/v1/bugs/", headers={"Authorization": "Bearer not.a.token"}).status_code, 401
        )


if __name__ == "__main__":
    unittest.main()
