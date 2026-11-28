"""Unified request authentication: supports JWT Bearer tokens and optional X-API-Key.

Behavior:
- If an ``Authorization: Bearer <token>`` header is sent, it is validated and
  attached to ``request.state.user`` (enabling RBAC and per-user settings).
- If ``BUGWISE_API_KEY`` is set, a matching ``X-API-Key`` header is also accepted
  (or required if no valid Bearer JWT was supplied).
- If ``BUGWISE_AUTH_REQUIRED=true``, every protected route requires a valid JWT
  (or valid ``X-API-Key`` when configured).
- When neither ``BUGWISE_API_KEY`` nor ``BUGWISE_AUTH_REQUIRED`` is enabled,
  unauthenticated local development remains open.
"""

import hmac

from fastapi import Header, HTTPException, Request, status

from app.core.auth import extract_bearer_user
from app.core.config import get_api_key, is_auth_required


async def require_api_key(
    request: Request,
    x_api_key: str | None = Header(default=None),
):
    user = extract_bearer_user(request)
    if user is not None:
        request.state.user = user
        return

    expected_key = get_api_key()
    if expected_key is not None:
        if x_api_key is not None and hmac.compare_digest(
            x_api_key.encode("utf-8"), expected_key.encode("utf-8")
        ):
            return
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key.",
        )

    if is_auth_required():
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required.",
        )
