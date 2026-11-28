# BugWise – AI-Powered Bug Triage

FastAPI + MongoDB backend, React 19 (Vite, Tailwind v4) frontend, and five AI modules:
priority prediction, team routing, resolution-time baseline, duplicate detection and
FAISS + Ollama RAG for historical debugging insights.

## Quick start

```powershell
# 1. Configure secrets (never commit .env)
copy .env.example .env      # then fill in MONGODB_URI

# 2. Backend  (from Project1_BUG/)
.\.venv\Scripts\python.exe -m pip install -r backend\requirements.txt
cd backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload

# 3. Frontend
cd ..\frontend
npm install
npm run dev
```

The RAG answer step needs a local [Ollama](https://ollama.com) with `llama3.2:3b` pulled.

## Tests

```powershell
# Backend (stdlib unittest, in-memory Mongo fake, no network/DB needed)
cd backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -t .

# Frontend
cd frontend
npm run lint ; npm test ; npm run build
```

## API highlights

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/api/v1/bugs/` | Submit a bug |
| GET | `/api/v1/bugs/` | List with `skip`, `limit`, `status`, `priority`, `search`, `project_name`; total in `X-Total-Count` |
| PATCH | `/api/v1/bugs/{id}` | Update `status` / `assigned_team` |
| POST | `/api/v1/bugs/{id}/analyze` | Run all five AI modules and store the result |
| GET | `/api/v1/bugs/{id}/explanation` | Terms driving the priority prediction |
| POST/GET | `/api/v1/bugs/{id}/feedback` | Human review (reviewed items leave the queue) |
| GET/PUT | `/api/v1/settings/` | Workspace settings |

## Security

* Set `BUGWISE_API_KEY` (and `VITE_API_KEY` for the UI) to require an `X-API-Key` header.
  Unset = open, which is fine only for local development.
* CORS origins come from `CORS_ORIGINS`.
* **Rotate your MongoDB Atlas password** — an earlier commit contains the old `.env`.

## Known model limitations (be honest in demos)

* Priority model: macro-F1 ≈ 0.36 on a 93 %-"Normal" test set; minority classes are weak.
* Resolution time: constant median baseline (≈ 297 h) – it is flagged `personalized_estimate: false`.
* Duplicate-detection thresholds have no independent ground-truth validation.
