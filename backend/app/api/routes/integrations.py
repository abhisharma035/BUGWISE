"""GitHub Issues and Jira webhook endpoints."""

import json

from fastapi import APIRouter, BackgroundTasks, Header, HTTPException, Request, status

from app.core.config import get_github_webhook_secret, get_jira_webhook_secret
from app.services.integration_service import (
    IntegrationService,
    verify_github_signature,
    verify_jira_secret,
)


router = APIRouter(
    prefix="/api/v1/integrations",
    tags=["Issue-Tracker Integrations"],
)

webhook_router = APIRouter(
    prefix="/api/v1/integrations",
    tags=["Issue-Tracker Integrations"],
)


def _get_service(request: Request) -> IntegrationService:
    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")
    return IntegrationService(database=database, app_state=request.app.state)


@router.get("/status")
async def get_integrations_status(request: Request):
    """Report which issue-tracker integrations are configured and ingestion counts."""
    return await _get_service(request).get_status()


@webhook_router.post("/github/webhook", status_code=status.HTTP_202_ACCEPTED)
async def github_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_github_event: str | None = Header(default=None),
    x_hub_signature_256: str | None = Header(default=None),
):
    """Receive GitHub Issues webhooks, verify HMAC signature, and auto-triage."""
    raw_body = await request.body()

    if not verify_github_signature(
        raw_body, x_hub_signature_256, get_github_webhook_secret()
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid GitHub webhook signature.",
        )

    if x_github_event == "ping":
        return {"status": "pong"}

    if x_github_event and x_github_event != "issues":
        return {"status": "ignored", "reason": f"Event '{x_github_event}' ignored."}

    try:
        payload = json.loads(raw_body.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError):
        raise HTTPException(status_code=400, detail="Invalid JSON payload.")

    return await _get_service(request).ingest_github_issue(payload, background_tasks)


@webhook_router.post("/jira/webhook", status_code=status.HTTP_202_ACCEPTED)
async def jira_webhook(
    request: Request,
    background_tasks: BackgroundTasks,
    x_jira_webhook_secret: str | None = Header(default=None),
):
    """Receive Jira issue webhooks, verify shared secret, and auto-triage."""
    if not verify_jira_secret(x_jira_webhook_secret, get_jira_webhook_secret()):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid Jira webhook secret.",
        )

    try:
        payload = await request.json()
    except Exception:
        raise HTTPException(status_code=400, detail="Invalid JSON payload.")

    try:
        return await _get_service(request).ingest_jira_issue(payload, background_tasks)
    except ValueError as exc:
        raise HTTPException(status_code=422, detail=str(exc))
