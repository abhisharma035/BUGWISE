"""GitHub Issues and Jira webhook ingestion and automated triage replies."""

import hashlib
import hmac
import logging
from datetime import datetime, timezone
from typing import Any

import httpx

from app.core.config import (
    get_github_token,
    get_github_webhook_secret,
    get_jira_config,
    get_jira_webhook_secret,
    is_production,
)
from app.services.unified_bug_analysis_service import UnifiedBugAnalysisService


logger = logging.getLogger(__name__)


def verify_github_signature(
    payload_bytes: bytes,
    signature_header: str | None,
    secret: str | None,
) -> bool:
    """Verify GitHub X-Hub-Signature-256 HMAC header.

    Without a configured secret, requests are accepted only outside production.
    """
    if secret is None:
        return not is_production()
    if not signature_header or not signature_header.startswith("sha256="):
        return False
    expected = "sha256=" + hmac.new(
        secret.encode("utf-8"),
        payload_bytes,
        hashlib.sha256,
    ).hexdigest()
    return hmac.compare_digest(expected, signature_header.strip())


def verify_jira_secret(
    secret_header: str | None,
    expected_secret: str | None,
) -> bool:
    """Verify Jira shared webhook secret (required in production)."""
    if expected_secret is None:
        return not is_production()
    if not secret_header:
        return False
    return hmac.compare_digest(secret_header.strip(), expected_secret)


def format_triage_comment(bug_id: str, analysis: Any) -> str:
    """Render a concise Markdown triage comment for GitHub / Jira."""
    priority_pred = getattr(analysis, "priority_prediction", None) or {}
    team_rec = getattr(analysis, "team_recommendation", None) or {}
    res_est = getattr(analysis, "resolution_time_estimate", None) or {}
    dup_det = getattr(analysis, "duplicate_detection", None) or {}

    priority = priority_pred.get("predicted_priority", "Unknown")
    score = priority_pred.get("predicted_class_score")
    score_txt = f" ({score * 100:.1f}%)" if isinstance(score, (int, float)) else ""

    team = team_rec.get("recommended_team", "Unassigned")
    review_flag = (
        " *(Human review recommended)*"
        if team_rec.get("review_required")
        else ""
    )

    sla_bucket = res_est.get("sla_bucket")
    est_days = res_est.get("estimated_days")
    if sla_bucket:
        res_txt = f"{sla_bucket} (~{est_days}d)" if est_days is not None else sla_bucket
    elif est_days is not None:
        res_txt = f"~{est_days} days"
    else:
        res_txt = "N/A"

    candidates = dup_det.get("candidates") or []
    dup_line = "None detected"
    if candidates:
        top = candidates[0]
        dup_line = (
            f"Issue `{top.get('issue_id', 'N/A')}` "
            f"({top.get('similarity_score', 0) * 100:.1f}% similarity)"
        )

    return (
        "### BugWise AI Triage Summary\n"
        f"- **Predicted Priority:** `{priority}`{score_txt}\n"
        f"- **Recommended Team:** `{team}`{review_flag}\n"
        f"- **Estimated Resolution:** {res_txt}\n"
        f"- **Top Similar Historical Issue:** {dup_line}\n"
        f"- **BugWise Record ID:** `{bug_id}`\n"
    )


async def post_github_triage_reply(
    repo_full_name: str,
    issue_number: int,
    comment_body: str,
    labels: list[str],
    token: str,
) -> None:
    """Post a triage comment and optional labels back to a GitHub issue."""
    headers = {
        "Authorization": f"Bearer {token}",
        "Accept": "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
    }
    base = f"https://api.github.com/repos/{repo_full_name}/issues/{issue_number}"
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            await client.post(
                f"{base}/comments",
                headers=headers,
                json={"body": comment_body},
            )
            if labels:
                await client.post(
                    f"{base}/labels",
                    headers=headers,
                    json={"labels": labels},
                )
        except Exception:
            logger.exception("Failed to post triage comment to GitHub %s#%s", repo_full_name, issue_number)


async def post_jira_triage_reply(
    issue_key: str,
    comment_body: str,
    jira_cfg: dict[str, str | None],
) -> None:
    """Post a triage comment back to a Jira issue via REST API v2."""
    base_url = jira_cfg.get("base_url")
    email = jira_cfg.get("email")
    token = jira_cfg.get("api_token")
    if not (base_url and email and token):
        return
    async with httpx.AsyncClient(timeout=15.0) as client:
        try:
            await client.post(
                f"{base_url}/rest/api/2/issue/{issue_key}/comment",
                auth=(email, token),
                json={"body": comment_body},
            )
        except Exception:
            logger.exception("Failed to post triage comment to Jira %s", issue_key)


class IntegrationService:
    """Handles webhook ingestion from GitHub Issues and Jira."""

    def __init__(self, database: Any, app_state: Any = None):
        self.db = database
        self.app_state = app_state

    async def get_status(self) -> dict:
        reports = await self.db["bug_reports"].find({}).to_list(length=None)
        github_count = sum(1 for r in reports if r.get("external_source") == "github")
        jira_count = sum(1 for r in reports if r.get("external_source") == "jira")
        jira_cfg = get_jira_config()
        return {
            "github": {
                "webhook_secret_configured": get_github_webhook_secret() is not None,
                "reply_token_configured": get_github_token() is not None,
                "ingested_bugs": github_count,
            },
            "jira": {
                "webhook_secret_configured": get_jira_webhook_secret() is not None,
                "reply_credentials_configured": all(jira_cfg.values()),
                "ingested_bugs": jira_count,
            },
        }

    async def _maybe_run_triage(
        self,
        bug_id: str,
        background_tasks: Any = None,
    ):
        state = self.app_state
        if state is None:
            return None
        loader = getattr(state, "model_loader", None)
        dup = getattr(state, "duplicate_service", None)
        rag_gen = getattr(state, "rag_generation_service", None)
        if loader is None or not getattr(loader, "loaded", False) or dup is None or rag_gen is None:
            return None

        unified = UnifiedBugAnalysisService(
            database=self.db,
            model_loader=loader,
            duplicate_service=dup,
            rag_generation_service=rag_gen,
        )
        analysis, job_id, summary, description = await unified.start_async_analysis(
            bug_report_id=bug_id,
            top_k=5,
        )
        if background_tasks is not None:
            background_tasks.add_task(
                unified.complete_rag_job,
                job_id=job_id,
                bug_report_id=bug_id,
                analysis_id=analysis.id,
                summary=summary,
                description=description,
                top_k=5,
            )
        return analysis

    async def ingest_github_issue(
        self,
        payload: dict,
        background_tasks: Any = None,
    ) -> dict:
        action = payload.get("action")
        issue = payload.get("issue") or {}
        repo = payload.get("repository") or {}

        if action not in {"opened", "reopened"}:
            return {"status": "ignored", "reason": f"Unsupported action: {action}"}

        repo_name = repo.get("full_name") or repo.get("name") or "github-repo"
        issue_number = issue.get("number")
        external_id = f"{repo_name}#{issue_number}"

        existing = await self.db["bug_reports"].find_one(
            {"external_source": "github", "external_id": external_id}
        )
        if existing is not None:
            return {
                "status": "duplicate_webhook",
                "bug_report_id": str(existing["_id"]),
                "external_id": external_id,
            }

        summary = str(issue.get("title") or "").strip()
        if len(summary) < 5:
            summary = f"GitHub Issue #{issue_number}: {summary}".strip()

        raw_body = str(issue.get("body") or "").strip()
        description = raw_body if len(raw_body) >= 10 else f"Imported from GitHub issue {external_id}. {raw_body}".strip()

        labels = [
            lbl.get("name") for lbl in (issue.get("labels") or []) if isinstance(lbl, dict) and lbl.get("name")
        ]

        now = datetime.now(timezone.utc)
        doc = {
            "summary": summary[:500],
            "description": description[:20000],
            "project_name": repo_name[:100],
            "component": labels[0][:100] if labels else None,
            "environment": "GitHub Issues",
            "status": "Submitted",
            "created_at": now,
            "external_source": "github",
            "external_id": external_id,
            "external_url": issue.get("html_url"),
        }
        inserted = await self.db["bug_reports"].insert_one(doc)
        bug_id = str(inserted.inserted_id)

        analysis = await self._maybe_run_triage(bug_id, background_tasks)
        comment_preview = format_triage_comment(bug_id, analysis) if analysis else None

        token = get_github_token()
        if token and analysis and issue_number is not None and background_tasks is not None:
            pred_priority = (analysis.priority_prediction or {}).get("predicted_priority")
            reply_labels = [f"priority:{pred_priority.lower()}"] if pred_priority else []
            background_tasks.add_task(
                post_github_triage_reply,
                repo_name,
                int(issue_number),
                comment_preview,
                reply_labels,
                token,
            )

        return {
            "status": "ingested",
            "source": "github",
            "external_id": external_id,
            "bug_report_id": bug_id,
            "triaged": analysis is not None,
            "predicted_priority": (
                (analysis.priority_prediction or {}).get("predicted_priority")
                if analysis else None
            ),
            "recommended_team": (
                (analysis.team_recommendation or {}).get("recommended_team")
                if analysis else None
            ),
            "triage_comment": comment_preview,
        }

    async def ingest_jira_issue(
        self,
        payload: dict,
        background_tasks: Any = None,
    ) -> dict:
        event = payload.get("webhookEvent", "")
        if event and event not in {"jira:issue_created", "jira:issue_updated"}:
            return {"status": "ignored", "reason": f"Unsupported Jira event: {event}"}

        issue = payload.get("issue") or {}
        fields = issue.get("fields") or {}
        issue_key = str(issue.get("key") or issue.get("id") or "").strip()
        if not issue_key:
            raise ValueError("Jira payload missing issue.key.")

        existing = await self.db["bug_reports"].find_one(
            {"external_source": "jira", "external_id": issue_key}
        )
        if existing is not None:
            return {
                "status": "duplicate_webhook",
                "bug_report_id": str(existing["_id"]),
                "external_id": issue_key,
            }

        summary = str(fields.get("summary") or "").strip()
        if len(summary) < 5:
            summary = f"Jira Issue {issue_key}: {summary}".strip()

        raw_desc = str(fields.get("description") or "").strip()
        description = raw_desc if len(raw_desc) >= 10 else f"Imported from Jira issue {issue_key}. {raw_desc}".strip()

        project_name = (fields.get("project") or {}).get("name") or (fields.get("project") or {}).get("key") or "Jira"
        components = fields.get("components") or []
        component = components[0].get("name") if components and isinstance(components[0], dict) else None
        jira_cfg = get_jira_config()
        external_url = f"{jira_cfg['base_url']}/browse/{issue_key}" if jira_cfg.get("base_url") else issue.get("self")

        now = datetime.now(timezone.utc)
        doc = {
            "summary": summary[:500],
            "description": description[:20000],
            "project_name": str(project_name)[:100],
            "component": str(component)[:100] if component else None,
            "environment": str(fields.get("environment") or "Jira")[:500],
            "status": "Submitted",
            "created_at": now,
            "external_source": "jira",
            "external_id": issue_key,
            "external_url": external_url,
        }
        inserted = await self.db["bug_reports"].insert_one(doc)
        bug_id = str(inserted.inserted_id)

        analysis = await self._maybe_run_triage(bug_id, background_tasks)
        comment_preview = format_triage_comment(bug_id, analysis) if analysis else None

        if all(jira_cfg.values()) and analysis and background_tasks is not None:
            background_tasks.add_task(
                post_jira_triage_reply,
                issue_key,
                comment_preview,
                jira_cfg,
            )

        return {
            "status": "ingested",
            "source": "jira",
            "external_id": issue_key,
            "bug_report_id": bug_id,
            "triaged": analysis is not None,
            "predicted_priority": (
                (analysis.priority_prediction or {}).get("predicted_priority")
                if analysis else None
            ),
            "recommended_team": (
                (analysis.team_recommendation or {}).get("recommended_team")
                if analysis else None
            ),
            "triage_comment": comment_preview,
        }
