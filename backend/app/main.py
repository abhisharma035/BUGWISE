
"""
BugWise - Main FastAPI Application

Initializes the backend and loads trained ML models
during application startup.
"""
from app.api.routes.priority import router as priority_router

from app.rag.rag_service import BugWiseRAGService

from app.api.routes.rag import router as rag_router

from contextlib import asynccontextmanager

from fastapi import FastAPI, Request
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

    # Load all trained models into memory.
    model_status = model_loader.load_all()

    # Make the model loader accessible to API routes.
    app.state.model_loader = model_loader

    app.state.model_status = model_status

    # Build the verified historical duplicate-search index once.
    app.state.duplicate_service = DuplicateDetectionService(
        model_loader.duplicate_model
    )

    # Initialize the historical RAG retrieval service.
    print("\nInitializing BugWise RAG retrieval...")

    app.state.rag_service = BugWiseRAGService()

    # Initialize the local LLM generation service.
    print("\nInitializing BugWise RAG generation...")

    app.state.rag_generation_service = (
        BugWiseRAGGenerationService(
            rag_service=app.state.rag_service,
            model_name="llama3.2:3b"
        )
    )

    print("\nBugWise backend is ready!")

    # Application runs here.
    yield

    # --------------------------------------------------------
    # SHUTDOWN
    # --------------------------------------------------------

    print("\nShutting down BugWise backend...")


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

app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:3000",
        "http://127.0.0.1:3000"
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"]
)

# ============================================================
# REGISTER API ROUTES
# ============================================================

app.include_router(priority_router)
app.include_router(team_router)
app.include_router(resolution_router)
app.include_router(duplicate_router)
app.include_router(rag_router)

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

    return {
        "status": "healthy" if loader.loaded else "unhealthy",
        "application": "BugWise API",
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
