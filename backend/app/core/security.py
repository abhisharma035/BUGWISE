"""Optional API-key protection for the BugWise API.

Set BUGWISE_API_KEY in the environment to require an ``X-API-Key``
header on every protected route. When it is not set, the API stays
open (convenient for local development).
"""

import hmac

from fastapi import Header, HTTPException, status

from app.core.config import get_api_key


async def require_api_key(x_api_key: str | None = Header(default=None)):
    expected = get_api_key()

    if expected is None:
        return

    if x_api_key is None or not hmac.compare_digest(
        x_api_key.encode("utf-8"), expected.encode("utf-8")
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid or missing API key.",
        )
