
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from pymongo import AsyncMongoClient

from app.db.local_store import LocalMongoDatabase
from app.core.config import is_production

try:
    import certifi
except ImportError:  # pragma: no cover
    certifi = None


# Locate the project root and load its .env file.
PROJECT_ROOT = Path(__file__).resolve().parents[3]
ENV_FILE = PROJECT_ROOT / ".env"
LOCAL_DB_FILE = PROJECT_ROOT / "backend" / ".local_db.json"

load_dotenv(ENV_FILE)


# Read MongoDB settings from environment variables.
MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "bugwise_db")


# Shared database connection objects.
mongo_client: AsyncMongoClient | None = None
mongo_database: Any = None


def _flag(name: str, default: bool = False) -> bool:
    raw = os.getenv(name)
    if raw is None:
        return default
    return raw.strip().lower() in {"1", "true", "yes", "on"}


async def connect_to_mongodb() -> Any:
    """Connect to MongoDB Atlas, falling back to local persistent JSON DB if unreachable."""
    global mongo_client, mongo_database

    use_local_only = _flag("USE_LOCAL_DB", default=False)
    # In production the silent local fallback is disabled by default.
    require_atlas = _flag("REQUIRE_ATLAS", default=is_production())

    if use_local_only or not MONGODB_URI:
        if require_atlas and not MONGODB_URI:
            raise RuntimeError(
                f"MONGODB_URI is missing. Check your .env file at: {ENV_FILE}"
            )
        print(f"Using local persistent database: {LOCAL_DB_FILE}")
        mongo_database = LocalMongoDatabase(LOCAL_DB_FILE)
        return mongo_database

    if mongo_client is None:
        client_kwargs: dict[str, Any] = {
            "serverSelectionTimeoutMS": 8000,
            "appname": "BugWise",
        }
        if certifi is not None and (
            MONGODB_URI.startswith("mongodb+srv://") or "tls=true" in MONGODB_URI.lower()
        ):
            client_kwargs["tlsCAFile"] = certifi.where()

        mongo_client = AsyncMongoClient(
            MONGODB_URI,
            **client_kwargs,
        )

    try:
        # Ping Atlas to verify that the connection works.
        await mongo_client.admin.command("ping")

        # Select the BugWise database.
        mongo_database = mongo_client[MONGODB_DATABASE]

        print(f"Connected to MongoDB database: {MONGODB_DATABASE}")

        return mongo_database

    except Exception as exc:
        await mongo_client.close()
        mongo_client = None
        mongo_database = None

        if require_atlas:
            raise

        print(
            "\nWARNING: MongoDB Atlas connection failed "
            f"({type(exc).__name__})."
        )
        print(
            "Tip: Whitelist your IP (0.0.0.0/0) in MongoDB Atlas -> Network Access "
            "and ensure the cluster is not paused."
        )
        print(f"Falling back to local persistent database: {LOCAL_DB_FILE}\n")

        mongo_database = LocalMongoDatabase(LOCAL_DB_FILE)
        return mongo_database


async def close_mongodb() -> None:
    """Close the MongoDB connection safely."""
    global mongo_client, mongo_database

    if mongo_client is not None:
        await mongo_client.close()

    mongo_client = None
    mongo_database = None

    print("MongoDB connection closed.")


def get_database() -> Any:
    """Return the active MongoDB database."""
    if mongo_database is None:
        raise RuntimeError("MongoDB is not connected.")

    return mongo_database
