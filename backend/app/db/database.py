
import os
from pathlib import Path
from typing import Any

from dotenv import load_dotenv
from pymongo import AsyncMongoClient


# Locate the project root and load its .env file.
PROJECT_ROOT = Path(__file__).resolve().parents[3]
ENV_FILE = PROJECT_ROOT / ".env"

load_dotenv(ENV_FILE)


# Read MongoDB settings from environment variables.
MONGODB_URI = os.getenv("MONGODB_URI")
MONGODB_DATABASE = os.getenv("MONGODB_DATABASE", "bugwise_db")


# Shared database connection objects.
mongo_client: AsyncMongoClient | None = None
mongo_database: Any = None


async def connect_to_mongodb() -> Any:
    """Connect to MongoDB Atlas and verify the connection."""
    global mongo_client, mongo_database

    if not MONGODB_URI:
        raise RuntimeError(
            f"MONGODB_URI is missing. Check your .env file at: {ENV_FILE}"
        )

    if mongo_client is None:
        mongo_client = AsyncMongoClient(
            MONGODB_URI,
            serverSelectionTimeoutMS=10000,
            appname="BugWise",
        )

    try:
        # Ping Atlas to verify that the connection works.
        await mongo_client.admin.command("ping")

        # Select the BugWise database.
        mongo_database = mongo_client[MONGODB_DATABASE]

        print(f"Connected to MongoDB database: {MONGODB_DATABASE}")

        return mongo_database

    except Exception:
        await mongo_client.close()
        mongo_client = None
        mongo_database = None
        raise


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
