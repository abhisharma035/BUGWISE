
"""
BugWise - Main FastAPI Application

Initializes the backend and loads trained ML models
during application startup.
"""
from app.api.routes.priority import router as priority_router

from app.rag.rag_service import BugWiseRAGService

from app.api.routes.rag import router as rag_router

from app.api.routes.settings import router as settings_router

from app.api.routes.explanation import router as explanation_router

from app.api.routes.comments import router as comments_router

from app.api.routes.monitoring import router as monitoring_router

from app.api.routes.integrations import (
    router as integrations_router,
    webhook_router as integrations_webhook_router,
)

from app.api.routes.auth import router as auth_router

from app.api.routes.metrics import router as metrics_router

from app.core.config import (
    get_cors_origins,
    get_ollama_model,
    validate_production_config,
)

from app.core.middleware import ObservabilityAndRateLimitMiddleware

from app.core.security import require_api_key

from starlette.concurrency import run_in_threadpool

from contextlib import asynccontextmanager

from app.api.routes.bug_analyses import router as bug_analyses_router

from app.db.database import connect_to_mongodb, close_mongodb

from fastapi import Depends, FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.ml.model_loader import model_loader

from app.api.routes.team_recommendation import (
    router as team_router
)

from app.api.routes.resolution_time import (
    router as resolution_router
)

from app.services.duplicate_detection_service import (
    DuplicateDetectionService
)

from app.api.routes.duplicate_detection import (
    router as duplicate_router
)

from app.rag.rag_generation_service import (
    BugWiseRAGGenerationService
)

from app.db.collections import initialize_database

from app.db.local_store import LocalMongoDatabase

from app.api.routes.bug_reports import router as bug_reports_router

from app.api.routes.feedback import router as feedback_router

from app.api.routes.unified_analysis import router as unified_analysis_router

# ============================================================
# APPLICATION LIFESPAN
# ============================================================


@asynccontextmanager
async def lifespan(app: FastAPI):

    # --------------------------------------------------------
    # STARTUP
    # --------------------------------------------------------

    print("\n========================================")
    print("STARTING BUGWISE BACKEND")
    print("========================================")

    config_problems = validate_production_config()
    if config_problems:
        raise RuntimeError(
            "Unsafe production configuration: " + " ".join(config_problems)
        )

    # Load all trained models into memory.
    await run_in_threadpool(model_loader.load_all)

    # Make the model loader accessible to API routes.
    app.state.model_loader = model_loader

    # Build the verified historical duplicate-search index once.
    app.state.duplicate_service = await run_in_threadpool(
        DuplicateDetectionService,
        model_loader.duplicate_model
    )

    # Initialize the historical RAG retrieval service.
    print("\nInitializing BugWise RAG retrieval...")
    app.state.rag_service = await run_in_threadpool(BugWiseRAGService)

    # Initialize the local LLM generation service.
    print("\nInitializing BugWise RAG generation...")

    app.state.rag_generation_service = await run_in_threadpool(
        lambda: BugWiseRAGGenerationService(
            rag_service=app.state.rag_service,
            model_name=get_ollama_model()
        )
    )

    # --------------------------------------------------------
    # CONNECT TO MONGODB ATLAS
    # --------------------------------------------------------

    print("\nConnecting to MongoDB Atlas...")

    app.state.db = await connect_to_mongodb()

    print("BugWise database connected successfully!")

    # Initialize database collections and indexes.
    print("\nInitializing BugWise database collections...")

    await initialize_database(app.state.db)

    print("BugWise database initialization completed!")

    print("\nBugWise backend is ready!")

    # Application runs here.
    try:
        yield

    finally:
        # ----------------------------------------------------
        # SHUTDOWN
        # ----------------------------------------------------

        print("\nShutting down BugWise backend...")

        await close_mongodb()

        print("BugWise backend shutdown complete.")


# ============================================================
# FASTAPI APPLICATION
# ============================================================

app = FastAPI(
    title="BugWise API",
    description=(
        "AI-Powered Intelligent Software "
        "Bug Triage Platform"
    ),
    version="1.0.0",
    lifespan=lifespan
)


# ============================================================
# CORS CONFIGURATION
# ============================================================

app.add_middleware(ObservabilityAndRateLimitMiddleware)

app.add_middleware(
    CORSMiddleware,
    allow_origins=get_cors_origins(),
    allow_credentials=False,
    allow_methods=["GET", "POST", "PUT", "PATCH", "OPTIONS"],
    allow_headers=["Content-Type", "X-API-Key", "Authorization"],
    expose_headers=["X-Total-Count", "X-Request-ID", "X-RateLimit-Limit", "X-RateLimit-Remaining"],
)

# ============================================================
# REGISTER API ROUTES
# ============================================================

# Public / self-authenticated endpoints (auth, webhooks with HMAC, metrics)
app.include_router(auth_router)
app.include_router(integrations_webhook_router)
app.include_router(metrics_router)

protected = [Depends(require_api_key)]

for _router in (
    priority_router,
    team_router,
    resolution_router,
    duplicate_router,
    rag_router,
    bug_reports_router,
    bug_analyses_router,
    feedback_router,
    unified_analysis_router,
    explanation_router,
    comments_router,
    monitoring_router,
    integrations_router,
    settings_router,
):
    app.include_router(_router, dependencies=protected)

# ============================================================
# ROOT ENDPOINT
# ============================================================

@app.get("/")
async def root():

    return {
        "message": "Welcome to BugWise API",
        "description": (
            "AI-Powered Intelligent Software "
            "Bug Triage Platform"
        ),
        "version": "1.0.0",
        "status": "running"
    }


# ============================================================
# HEALTH CHECK ENDPOINT
# ============================================================

@app.get("/health")
async def health_check(request: Request):

    loader = request.app.state.model_loader

    db = getattr(request.app.state, "db", None)
    if db is None:
        db_mode = "unavailable"
    elif isinstance(db, LocalMongoDatabase):
        db_mode = "local-json-fallback"
    else:
        db_mode = "mongodb-atlas"

    healthy = loader.loaded and db is not None

    return {
        "status": "healthy" if healthy else "unhealthy",
        "application": "BugWise API",
        "database": db_mode,
        "models": loader.get_status()
    }


# ============================================================
# MODEL STATUS ENDPOINT
# ============================================================

@app.get("/api/v1/models/status")
async def get_model_status(request: Request):

    loader = request.app.state.model_loader

    return {
        "message": "BugWise model status",
        "models": loader.get_status()
    }
