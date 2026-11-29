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


DEFAULT_JWT_SECRET = "bugwise-dev-secret-change-in-production"


def get_environment() -> str:
    return os.getenv("BUGWISE_ENV", "development").strip().lower()


def is_production() -> bool:
    return get_environment() in {"production", "prod"}


def get_jwt_secret() -> str:
    return os.getenv("JWT_SECRET_KEY", DEFAULT_JWT_SECRET)


def validate_production_config() -> list[str]:
    """Return a list of problems that make the current config unsafe for production."""
    if not is_production():
        return []

    problems: list[str] = []
    secret = get_jwt_secret()
    if secret == DEFAULT_JWT_SECRET or len(secret) < 32:
        problems.append("JWT_SECRET_KEY must be set to a random value of at least 32 characters.")
    if not is_auth_required():
        problems.append("BUGWISE_AUTH_REQUIRED must be true.")
    if not os.getenv("MONGODB_URI", "").strip():
        problems.append("MONGODB_URI must be set (the local JSON fallback is disabled in production).")
    if not get_github_webhook_secret() and not get_jira_webhook_secret():
        # Webhooks are rejected without secrets in production, which is safe; no problem to report.
        pass
    return problems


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
