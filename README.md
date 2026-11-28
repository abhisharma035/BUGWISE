# BugWise – AI-Powered Intelligent Bug Triage Platform

FastAPI + MongoDB Atlas backend, React 19 (Vite, Tailwind v4) frontend, and an end-to-end
five-module AI triage pipeline: priority prediction, team routing, personalized resolution-time
& SLA-bucket estimation, duplicate detection, and FAISS + Ollama RAG with dynamic knowledge-base
ingestion, live drift monitoring, GitHub/Jira webhooks, JWT/RBAC auth, and Prometheus metrics.

## Quick Start (Local)

```powershell
# 1. Configure environment (never commit .env)
copy .env.example .env      # fill in MONGODB_URI

# 2. Backend (from Project1_BUG/)
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

# 3. Frontend
cd ..\frontend
npm install
npm run dev
```

## Quick Start (Docker Compose)

```powershell
docker compose up --build
```
* Frontend: `http://localhost:8080`
* Backend API: `http://localhost:8000` (Swagger docs at `/docs`, Prometheus metrics at `/metrics`)
* Ollama: `http://localhost:11434` (pull model once: `docker compose exec ollama ollama pull llama3.2:3b`)

## Tests & Verification

```powershell
# Backend unit & API integration tests (no live DB or network needed)
cd backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -t .

# Frontend lint, unit tests, and production build
cd frontend
npm run lint ; npm test ; npm run build
```

## ML Model Retraining

```powershell
# Retrain priority + personalized resolution-time/SLA models on chronological splits
.\.venv\Scripts\python.exe backend\scripts\retrain_models.py

# Include human-verified priority corrections from MongoDB feedback collection
.\.venv\Scripts\python.exe backend\scripts\retrain_models.py --include-feedback
```

## API Overview

| Method | Path | Purpose |
| --- | --- | --- |
| POST/GET | `/api/v1/bugs/` | Submit or list bugs (`skip`, `limit`, `status`, `priority`, `search`, `project_name`; total in `X-Total-Count`) |
| PATCH | `/api/v1/bugs/{id}` | Update `status` / `assigned_team` (marking `Resolved` auto-indexes into live RAG + duplicate KB) |
| POST | `/api/v1/bugs/{id}/analyze` | Run all 5 AI modules (`?async_rag=true` returns fast ML immediately and queues Ollama RAG) |
| GET | `/api/v1/bugs/{id}/analysis-jobs` | Poll background RAG job status |
| GET | `/api/v1/bugs/{id}/explanation` | Linear term contributions explaining the priority prediction |
| POST/GET | `/api/v1/bugs/{id}/feedback` | Human review workflow (reviewed items leave queue; corrections feed retraining) |
| POST | `/api/v1/rag/ingest/{id}` | Manually ingest a bug into the live FAISS + duplicate knowledge base |
| GET | `/api/v1/monitoring/drift` | Live priority PSI, human override rates, OOV rate & retraining recommendation |
| POST | `/api/v1/integrations/github/webhook` | GitHub Issues webhook (HMAC-SHA256 verified) with auto-triage & optional comment/labels |
| POST | `/api/v1/integrations/jira/webhook` | Jira webhook with auto-triage & optional Jira comment |
| GET | `/api/v1/integrations/status` | Webhook configuration status and ingested counts |
| POST/GET | `/api/v1/auth/register`, `/login`, `/me` | JWT authentication & RBAC (`admin`, `reviewer`, `developer`) |
| GET/PUT | `/api/v1/settings/` | Workspace / per-user settings (scoped to JWT user when signed in) |
| GET | `/metrics`, `/api/v1/metrics/summary` | Prometheus exposition metrics & JSON telemetry |

## Security Notes
* Set `BUGWISE_AUTH_REQUIRED=true` + a strong `JWT_SECRET_KEY` in production.
* Optionally set `BUGWISE_API_KEY` for machine-to-machine `X-API-Key` access.
* Configure `RATE_LIMIT_PER_MINUTE` (default `120`) and `CORS_ORIGINS`.
* **Rotate your MongoDB Atlas password** if `.env` was committed earlier.
