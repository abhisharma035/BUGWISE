"""Central runtime configuration read from environment variables."""

import os


def _split_csv(value: str) -> list[str]:
    return [item.strip() for item in value.split(",") if item.strip()]


DEFAULT_CORS_ORIGINS = (
    "http://localhost:3000,http://127.0.0.1:3000,"
    "http://localhost:5173,http://127.0.0.1:5173"
)


def get_cors_origins() -> list[str]:
    return _split_csv(os.getenv("CORS_ORIGINS", DEFAULT_CORS_ORIGINS))


def get_api_key() -> str | None:
    """Optional shared API key. When unset, API-key check is skipped."""
    key = os.getenv("BUGWISE_API_KEY", "").strip()
    return key or None


def is_auth_required() -> bool:
    """When true, protected routes require a valid JWT Bearer token (or X-API-Key)."""
    return os.getenv("BUGWISE_AUTH_REQUIRED", "false").strip().lower() in {
        "1", "true", "yes", "on"
    }


def get_jwt_secret() -> str:
    return os.getenv("JWT_SECRET_KEY", "bugwise-dev-secret-change-in-production")


def get_jwt_expire_minutes() -> int:
    try:
        return max(5, int(os.getenv("JWT_EXPIRE_MINUTES", "1440")))
    except ValueError:
        return 1440


def get_rate_limit_per_minute() -> int:
    """Max requests per minute per client IP (0 disables rate limiting)."""
    try:
        return max(0, int(os.getenv("RATE_LIMIT_PER_MINUTE", "120")))
    except ValueError:
        return 120


def get_ollama_model() -> str:
    return os.getenv("OLLAMA_MODEL", "llama3.2:3b")


def get_github_webhook_secret() -> str | None:
    val = os.getenv("GITHUB_WEBHOOK_SECRET", "").strip()
    return val or None


def get_github_token() -> str | None:
    val = os.getenv("GITHUB_TOKEN", "").strip()
    return val or None


def get_jira_webhook_secret() -> str | None:
    val = os.getenv("JIRA_WEBHOOK_SECRET", "").strip()
    return val or None


def get_jira_config() -> dict[str, str | None]:
    return {
        "base_url": os.getenv("JIRA_BASE_URL", "").strip().rstrip("/") or None,
        "email": os.getenv("JIRA_EMAIL", "").strip() or None,
        "api_token": os.getenv("JIRA_API_TOKEN", "").strip() or None,
    }
