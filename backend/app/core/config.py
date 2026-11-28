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
    """Optional shared API key. When unset, authentication is disabled."""
    key = os.getenv("BUGWISE_API_KEY", "").strip()
    return key or None


def get_ollama_model() -> str:
    return os.getenv("OLLAMA_MODEL", "llama3.2:3b")
