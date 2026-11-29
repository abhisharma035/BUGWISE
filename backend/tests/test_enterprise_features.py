"""Comprehensive tests for Phases A-D: async RAG, dynamic KB, drift, webhooks, SLA model, JWT/RBAC, rate-limit & metrics."""

import hashlib
import hmac
import json
import os
import asyncio
import unittest
from types import SimpleNamespace

import numpy as np
from fastapi import FastAPI
from fastapi.testclient import TestClient
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.pipeline import Pipeline

from app.api.routes.auth import router as auth_router
from app.api.routes.bug_analyses import router as analyses_router
from app.api.routes.bug_reports import router as bug_router
from app.api.routes.feedback import router as feedback_router
from app.api.routes.integrations import (
    router as integrations_router,
    webhook_router as integrations_webhook_router,
)
from app.api.routes.metrics import router as metrics_router
from app.api.routes.monitoring import router as monitoring_router
from app.api.routes.rag import router as rag_router
from app.api.routes.settings import router as settings_router
from app.api.routes.unified_analysis import router as unified_router
from app.core.auth import create_access_token, decode_access_token, hash_password, require_role, verify_password
from app.core.middleware import ObservabilityAndRateLimitMiddleware, metrics_registry, rate_limiter
from app.rag.rag_service import BugWiseRAGService
from app.services.monitoring_service import classify_drift, compute_psi
from app.services.resolution_time_service import estimate_resolution_time
from tests.helpers import build_app


class StubDynamicRAGService:
    def __init__(self):
        self.ready = True
        self.indexed_ids = set()

    def add_bug_to_index(self, issue_id, **kwargs):
        if issue_id in self.indexed_ids:
            return {"indexed": False, "reason": "already_indexed", "issue_id": issue_id}
        self.indexed_ids.add(issue_id)
        return {"indexed": True, "issue_id": issue_id, "added_chunks": 1}


class StubDynamicDuplicateService:
    def __init__(self):
        self.indexed_ids = set()

    def find_similar_bugs(self, summary, description, top_k=5):
        return {"candidates": [], "requested_candidates": top_k}

    def add_historical_bug(self, issue_id, **kwargs):
        if issue_id in self.indexed_ids:
            return {"indexed": False, "reason": "already_indexed", "issue_id": issue_id}
        self.indexed_ids.add(issue_id)
        return {"indexed": True, "issue_id": issue_id}


class AsyncRagAndDynamicKBTests(unittest.TestCase):
    def _make_app(self, rag_error=None):
        app = build_app(
            [bug_router, analyses_router, unified_router, rag_router],
            rag_error=rag_error,
        )
        app.state.rag_service = StubDynamicRAGService()
        app.state.duplicate_service = StubDynamicDuplicateService()
        return app

    def test_async_rag_returns_fast_ml_and_completes_in_background(self):
        app = self._make_app()
        client = TestClient(app)

        bug = client.post(
            "/api/v1/bugs/",
            json={
                "summary": "Node crashes during SSTable compaction",
                "description": "Production Cassandra node runs out of memory during compaction.",
            },
        ).json()

        resp = client.post(f"/api/v1/bugs/{bug['id']}/analyze?top_k=5&async_rag=true")
        self.assertEqual(resp.status_code, 201, resp.text)
        body = resp.json()
        self.assertIsNotNone(body["priority_prediction"])
        self.assertIsNotNone(body["team_recommendation"])
        job_id = body["rag_analysis"]["job_id"]
        self.assertTrue(job_id)

        # TestClient runs FastAPI BackgroundTasks synchronously before returning
        job = client.get(f"/api/v1/bugs/{bug['id']}/analysis-jobs/{job_id}").json()
        self.assertEqual(job["status"], "completed")

        jobs = client.get(f"/api/v1/bugs/{bug['id']}/analysis-jobs").json()
        self.assertEqual(len(jobs), 1)

        latest = client.get(f"/api/v1/bugs/{bug['id']}/analyses").json()[0]
        self.assertEqual(latest["rag_analysis"]["status"], "completed")
        self.assertEqual(latest["rag_analysis"]["answer"], "Check the heap.")

    def test_async_rag_failure_marks_job_failed_without_500(self):
        app = self._make_app(rag_error=RuntimeError("Ollama down"))
        client = TestClient(app)
        bug = client.post(
            "/api/v1/bugs/",
            json={
                "summary": "Timeout connecting to coordinator",
                "description": "Write requests fail with WriteTimeoutException under load.",
            },
        ).json()

        resp = client.post(f"/api/v1/bugs/{bug['id']}/analyze?async_rag=true")
        self.assertEqual(resp.status_code, 201)
        job_id = resp.json()["rag_analysis"]["job_id"]

        job = client.get(f"/api/v1/bugs/{bug['id']}/analysis-jobs/{job_id}").json()
        self.assertEqual(job["status"], "failed")
        self.assertIn("Ollama down", job["error"])

    def test_dynamic_kb_ingest_and_auto_index_on_resolved(self):
        app = self._make_app()
        client = TestClient(app)

        bug = client.post(
            "/api/v1/bugs/",
            json={
                "summary": "Deadlock in repair coordinator",
                "description": "Incremental repair hangs forever on dropped table.",
            },
        ).json()

        # Marking status=Resolved triggers automatic dynamic indexing
        patched = client.patch(f"/api/v1/bugs/{bug['id']}", json={"status": "Resolved"})
        self.assertEqual(patched.status_code, 200)
        self.assertIn(bug["id"], app.state.rag_service.indexed_ids)
        self.assertIn(bug["id"], app.state.duplicate_service.indexed_ids)

        # Manual ingest is idempotent (already_indexed)
        ingest = client.post(f"/api/v1/rag/ingest/{bug['id']}").json()
        self.assertFalse(ingest["rag_index"]["indexed"])
        self.assertEqual(ingest["rag_index"]["reason"], "already_indexed")

    def test_chunk_text_respects_size_and_overlap(self):
        text = "word " * 400
        chunks = BugWiseRAGService.chunk_text(text, chunk_size=200, overlap=50)
        self.assertGreater(len(chunks), 3)
        self.assertTrue(all(len(c) <= 200 for c in chunks))


class DriftMonitoringTests(unittest.TestCase):
    def test_psi_and_drift_classification(self):
        base = {"Normal": 0.9, "High": 0.1}
        self.assertAlmostEqual(compute_psi(base, base), 0.0, places=4)
        self.assertEqual(classify_drift(0.02), "Low")
        self.assertEqual(classify_drift(0.15), "Moderate")
        self.assertEqual(classify_drift(0.30), "High")

    def test_drift_endpoint_and_retraining_recommendation(self):
        app = build_app([bug_router, analyses_router, feedback_router, monitoring_router])
        client = TestClient(app)

        for idx in range(5):
            bug = client.post(
                "/api/v1/bugs/",
                json={
                    "summary": f"Cluster crash incident {idx}",
                    "description": f"Severe outage on storage node {idx} causing data loss.",
                },
            ).json()
            client.post(
                f"/api/v1/bugs/{bug['id']}/analyses",
                json={
                    "priority_prediction": {
                        "predicted_priority": "Normal",
                        "predicted_class_score": 0.65,
                    }
                },
            )
            client.post(
                f"/api/v1/bugs/{bug['id']}/feedback",
                json={"decision": "needs_revision", "corrected_priority": "Urgent"},
            )

        report = client.get("/api/v1/monitoring/drift").json()
        self.assertEqual(report["summary"]["total_reports"], 5)
        self.assertEqual(report["summary"]["feedback_records"], 5)
        self.assertEqual(report["human_feedback"]["priority_override_rate"], 1.0)
        self.assertIsNotNone(report["summary"]["vocabulary_oov_rate"])
        self.assertTrue(report["retraining"]["recommended"])


class WebhookIntegrationTests(unittest.TestCase):
    def setUp(self):
        self._env = {
            k: os.environ.get(k)
            for k in ("GITHUB_WEBHOOK_SECRET", "JIRA_WEBHOOK_SECRET", "GITHUB_TOKEN")
        }
        os.environ["GITHUB_WEBHOOK_SECRET"] = "gh-secret"
        os.environ["JIRA_WEBHOOK_SECRET"] = "jira-secret"
        os.environ.pop("GITHUB_TOKEN", None)

        self.app = build_app([bug_router, integrations_router, integrations_webhook_router])
        self.client = TestClient(self.app)

    def tearDown(self):
        for k, v in self._env.items():
            if v is None:
                os.environ.pop(k, None)
            else:
                os.environ[k] = v

    def _sign_github(self, body: bytes) -> str:
        return "sha256=" + hmac.new(b"gh-secret", body, hashlib.sha256).hexdigest()

    def test_github_signature_validation_and_ingestion(self):
        payload = {
            "action": "opened",
            "repository": {"full_name": "acme/cassandra"},
            "issue": {
                "number": 42,
                "title": "Server crash on compaction restart",
                "body": "NullPointerException thrown repeatedly during SSTable compaction.",
                "html_url": "https://github.com/acme/cassandra/issues/42",
                "labels": [{"name": "storage"}],
            },
        }
        raw = json.dumps(payload).encode("utf-8")

        # Bad signature -> 401
        bad = self.client.post(
            "/api/v1/integrations/github/webhook",
            content=raw,
            headers={"X-GitHub-Event": "issues", "X-Hub-Signature-256": "sha256=deadbeef"},
        )
        self.assertEqual(bad.status_code, 401)

        # Valid signature -> 202 + ingested + triaged
        ok = self.client.post(
            "/api/v1/integrations/github/webhook",
            content=raw,
            headers={"X-GitHub-Event": "issues", "X-Hub-Signature-256": self._sign_github(raw)},
        )
        self.assertEqual(ok.status_code, 202, ok.text)
        data = ok.json()
        self.assertEqual(data["status"], "ingested")
        self.assertTrue(data["triaged"])
        self.assertIn("BugWise AI Triage Summary", data["triage_comment"])

        # Duplicate delivery -> deduplicated
        dup = self.client.post(
            "/api/v1/integrations/github/webhook",
            content=raw,
            headers={"X-GitHub-Event": "issues", "X-Hub-Signature-256": self._sign_github(raw)},
        )
        self.assertEqual(dup.json()["status"], "duplicate_webhook")

    def test_jira_webhook_ingestion_and_status(self):
        jira_payload = {
            "webhookEvent": "jira:issue_created",
            "issue": {
                "key": "BUG-101",
                "fields": {
                    "summary": "Memory leak in query planner",
                    "description": "Heap grows unbounded after running analytical joins.",
                    "project": {"name": "CoreDB"},
                    "components": [{"name": "Query Engine"}],
                },
            },
        }

        unauth = self.client.post("/api/v1/integrations/jira/webhook", json=jira_payload)
        self.assertEqual(unauth.status_code, 401)

        ok = self.client.post(
            "/api/v1/integrations/jira/webhook",
            json=jira_payload,
            headers={"X-Jira-Webhook-Secret": "jira-secret"},
        )
        self.assertEqual(ok.status_code, 202, ok.text)
        self.assertEqual(ok.json()["status"], "ingested")
        self.assertEqual(ok.json()["external_id"], "BUG-101")

        status_resp = self.client.get("/api/v1/integrations/status").json()
        self.assertTrue(status_resp["jira"]["webhook_secret_configured"])
        self.assertEqual(status_resp["jira"]["ingested_bugs"], 1)


class PersonalizedResolutionModelTests(unittest.TestCase):
    def test_personalized_sla_and_duration_estimates_vary_by_text(self):
        texts = [
            "typo in readme documentation quick fix",
            "small wording typo in help text",
            "major distributed consensus deadlock data corruption cluster failure",
            "catastrophic storage engine crash across multi datacenter replication",
        ]
        hours = np.array([2.0, 4.0, 900.0, 1200.0])
        buckets = ["< 24h", "< 24h", "> 1 month", "> 1 month"]

        reg = Pipeline([("tfidf", TfidfVectorizer()), ("reg", Ridge(alpha=1.0))]).fit(
            texts, np.log1p(hours)
        )
        clf = Pipeline([("tfidf", TfidfVectorizer()), ("clf", LogisticRegression())]).fit(
            texts, buckets
        )

        pkg = {
            "selected_model_name": "Personalized TF-IDF + Ridge & SLA Classifier",
            "selected_model": reg,
            "sla_classifier": clf,
            "inverse_transform": "expm1",
            "personalized": True,
        }

        fast = estimate_resolution_time(pkg, "typo in readme", "small quick fix")
        slow = estimate_resolution_time(pkg, "distributed deadlock", "cluster crash corruption")

        self.assertTrue(fast["personalized_estimate"])
        self.assertLess(fast["estimated_hours"], slow["estimated_hours"])
        self.assertEqual(fast["sla_bucket"], "< 24h")
        self.assertEqual(slow["sla_bucket"], "> 1 month")
        self.assertAlmostEqual(sum(fast["sla_bucket_probabilities"].values()), 1.0, places=2)


class AuthRbacPerUserSettingsAndObservabilityTests(unittest.TestCase):
    def setUp(self):
        self._old_auth = os.environ.get("BUGWISE_AUTH_REQUIRED")
        self._old_rate = os.environ.get("RATE_LIMIT_PER_MINUTE")
        metrics_registry.reset()
        rate_limiter.reset()

    def tearDown(self):
        if self._old_auth is None:
            os.environ.pop("BUGWISE_AUTH_REQUIRED", None)
        else:
            os.environ["BUGWISE_AUTH_REQUIRED"] = self._old_auth
        if self._old_rate is None:
            os.environ.pop("RATE_LIMIT_PER_MINUTE", None)
        else:
            os.environ["RATE_LIMIT_PER_MINUTE"] = self._old_rate

    def test_password_hashing_and_jwt_round_trip(self):
        hashed = hash_password("SuperSecret123")
        self.assertTrue(verify_password("SuperSecret123", hashed))
        self.assertFalse(verify_password("WrongPass", hashed))

        token = create_access_token({"sub": "u1", "role": "admin"}, expires_minutes=10)
        claims = decode_access_token(token)
        self.assertEqual(claims["sub"], "u1")
        self.assertEqual(claims["role"], "admin")

    def test_register_login_auth_enforcement_and_per_user_settings(self):
        os.environ["BUGWISE_AUTH_REQUIRED"] = "true"
        app = build_app([settings_router], with_models=False, protected=True)
        app.include_router(auth_router)

        @app.get("/api/v1/admin-only")
        async def admin_only(_user=require_role("admin")):
            return {"ok": True}

        client = TestClient(app)

        # Seed an admin directly (the first registered account becomes admin;
        # afterwards self-registration can only ever create developers).
        asyncio.run(app.state.db["users"].insert_one({
            "name": "Admin User",
            "email": "admin@example.com",
            "password_hash": hash_password("Password123!"),
            "role": "admin",
        }))

        # Unauthenticated blocked when BUGWISE_AUTH_REQUIRED=true
        self.assertEqual(client.get("/api/v1/settings/").status_code, 401)

        # Self-registration, even asking for admin, only yields a developer
        reg_dev = client.post(
            "/api/v1/auth/register",
            json={
                "name": "Dev One",
                "email": "dev@example.com",
                "password": "Password123!",
                "role": "admin",
            },
        )
        self.assertEqual(reg_dev.status_code, 201)
        self.assertEqual(reg_dev.json()["user"]["role"], "developer")
        dev_token = reg_dev.json()["access_token"]

        # Duplicate email -> 409
        dup_reg = client.post(
            "/api/v1/auth/register",
            json={
                "name": "Dev Dup",
                "email": "dev@example.com",
                "password": "Password123!",
            },
        )
        self.assertEqual(dup_reg.status_code, 409)

        admin_login = client.post(
            "/api/v1/auth/login",
            json={"email": "admin@example.com", "password": "Password123!"},
        )
        self.assertEqual(admin_login.status_code, 200)
        admin_token = admin_login.json()["access_token"]

        # Login works
        login = client.post(
            "/api/v1/auth/login",
            json={"email": "dev@example.com", "password": "Password123!"},
        )
        self.assertEqual(login.status_code, 200)

        # /me works
        me = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {dev_token}"})
        self.assertEqual(me.json()["role"], "developer")

        # RBAC check
        self.assertEqual(
            client.get("/api/v1/admin-only", headers={"Authorization": f"Bearer {dev_token}"}).status_code,
            403,
        )
        self.assertEqual(
            client.get("/api/v1/admin-only", headers={"Authorization": f"Bearer {admin_token}"}).status_code,
            200,
        )

        # Per-user settings isolation
        client.put(
            "/api/v1/settings/",
            json={"profile": {"name": "Dev Custom", "email": "dev@example.com"}},
            headers={"Authorization": f"Bearer {dev_token}"},
        )
        admin_settings = client.get(
            "/api/v1/settings/",
            headers={"Authorization": f"Bearer {admin_token}"},
        ).json()
        dev_settings = client.get(
            "/api/v1/settings/",
            headers={"Authorization": f"Bearer {dev_token}"},
        ).json()
        self.assertEqual(dev_settings["settings"]["profile"]["name"], "Dev Custom")
        self.assertEqual(admin_settings["settings"]["profile"]["name"], "BugWise User")

    def test_rate_limit_and_prometheus_metrics(self):
        os.environ["RATE_LIMIT_PER_MINUTE"] = "3"
        app = FastAPI()
        app.add_middleware(ObservabilityAndRateLimitMiddleware)
        app.include_router(metrics_router)

        @app.get("/api/v1/ping")
        async def ping():
            return {"ok": True}

        client = TestClient(app)

        for _ in range(3):
            res = client.get("/api/v1/ping")
            self.assertEqual(res.status_code, 200)
            self.assertIn("X-Request-ID", res.headers)
            self.assertEqual(res.headers["X-RateLimit-Limit"], "3")

        blocked = client.get("/api/v1/ping")
        self.assertEqual(blocked.status_code, 429)
        self.assertEqual(blocked.headers["Retry-After"], "60")

        # /metrics is exempt from rate limit and exposes Prometheus format
        prom = client.get("/metrics")
        self.assertEqual(prom.status_code, 200)
        self.assertIn("bugwise_http_requests_total", prom.text)
        self.assertIn("bugwise_rate_limited_total 1", prom.text)

        summary = metrics_registry.snapshot()
        self.assertEqual(summary["rate_limited_total"], 1)


class LocalPersistentStoreTests(unittest.TestCase):
    def test_persists_across_reloads_and_supports_nested_set(self):
        import asyncio
        import tempfile
        from pathlib import Path
        from app.db.local_store import LocalMongoDatabase

        async def run():
            with tempfile.TemporaryDirectory() as tmp:
                path = Path(tmp) / "db.json"
                db1 = LocalMongoDatabase(path)
                await db1.create_collection("bug_analyses")
                res = await db1["bug_analyses"].insert_one({"rag_analysis": {"status": "pending"}})
                await db1["bug_analyses"].update_one(
                    {"_id": res.inserted_id},
                    {"$set": {"rag_analysis.status": "running"}},
                )

                # Reload from disk into a fresh instance
                db2 = LocalMongoDatabase(path)
                loaded = await db2["bug_analyses"].find_one({"_id": res.inserted_id})
                self.assertIsNotNone(loaded)
                self.assertEqual(loaded["rag_analysis"]["status"], "running")

        asyncio.run(run())


if __name__ == "__main__":
    unittest.main()
