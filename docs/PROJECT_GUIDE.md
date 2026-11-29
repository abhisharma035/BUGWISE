# BugWise — Complete Beginner-Friendly Project Guide

> **In one sentence:** BugWise is an AI-powered "emergency triage desk" for software bugs. When a bug report comes in, BugWise automatically predicts how urgent it is, recommends which engineering team should fix it, estimates how long it will take, finds similar past bugs, and summarizes lessons from historical tickets—while keeping humans in control.

---

## 1. The Real-World Problem (Why BugWise Exists)

In real software companies, hundreds of bug reports arrive every week from users, QA testers, GitHub Issues, and Jira. Before anyone even starts fixing a bug, senior engineers waste hours manually **triaging** each ticket:

1. **How urgent is this?** (Is production down, or is it just a typo?)
2. **Which team owns this area?** (Storage? Security? Networking? JVM?)
3. **How long will it take to fix?** (Hours, days, or weeks?)
4. **Has someone already reported this exact bug?** (Duplicate detection)
5. **Have we solved a similar bug before?** (Searching years of old tickets)

**BugWise automates all five triage steps in one platform**, then routes uncertain cases to a **Human Review** queue so engineers stay in charge and their corrections help improve the system over time.

---

## 2. How BugWise Works (Big-Picture Flow)

```mermaid
flowchart LR
    A["Bug Enters BugWise<br/>(Web Form / GitHub / Jira Webhook)"] --> B["Saved in MongoDB<br/>(bug_reports)"]
    B --> C["Fast AI Triage (< 200ms)"]
    C --> C1["1. Priority Prediction<br/>(TF-IDF + Logistic Regression)"]
    C --> C2["2. Team Routing<br/>(10-Team Skill Rules)"]
    C --> C3["3. Resolution Time & SLA<br/>(TF-IDF + Ridge & SLA Classifier)"]
    C --> C4["4. Duplicate Detection<br/>(Word+Char TF-IDF Cosine)"]
    B --> D["Background RAG Job<br/>(FAISS + MiniLM + Ollama LLM)"]
    C1 & C2 & C3 & C4 & D --> E["Analysis Results UI<br/>+ 'Why this priority?' Explanation"]
    E --> F["Human Review Queue<br/>(Approve / Revise / Correct)"]
    F --> G["Live Drift Monitoring<br/>(PSI, Override Rate, OOV)"]
    B -- "Status = Resolved" --> H["Auto-Indexed into Live<br/>FAISS & Duplicate KB"]
```

### What happens the moment you submit a bug?
1. **Saved immediately** in MongoDB (`bug_reports`)—or a local JSON fallback database if MongoDB Atlas is offline during development.
2. **Instant ML triage runs first:** The 4 fast modules (Priority, Team Routing, Resolution Time, Duplicate Detection) finish in milliseconds so the user isn't stuck staring at a loading spinner.
3. **RAG runs in the background:** Because local LLMs (`Ollama` / `llama3.2:3b`) take a few seconds to generate text, BugWise creates a background job (`analysis_jobs`). The Analysis Results page automatically polls every 2.5 seconds and fills in the RAG answer as soon as it finishes.
4. **Human-in-the-loop review:** If team routing confidence is low or specialist approval is needed, the bug appears in the **Human Review** queue. Once a reviewer approves or rejects it, it leaves the queue and their feedback is logged for drift tracking and future retraining.
5. **Self-updating knowledge base:** When a bug's status is changed to **`Resolved`**, BugWise automatically embeds it and adds it to the live FAISS vector index and duplicate search pool so future bugs benefit from it.

---

## 3. The 5 AI Modules Explained Simply

| # | Module | What It Does | How It Works Under the Hood |
| :-: | :--- | :--- | :--- |
| **1** | **Priority Prediction** | Classifies a bug as `Urgent`, `High`, `Normal`, or `Low`. | `TfidfVectorizer` (turns text into weighted word/bigram numbers) + class-weighted `LogisticRegression` trained on 4,612 Apache Cassandra bugs. |
| **2** | **Team Recommendation** | Suggests one of 10 engineering teams (e.g., Security, Storage, Distributed Systems, Networking) or flags `Manual Triage`. | Rule-based regex skill matcher (`SKILL_RULES`) that scores technical domain evidence and calculates a transparent heuristic confidence index (0–100). |
| **3** | **Resolution-Time & SLA** | Estimates fix duration (hours/days) and an SLA bucket (`< 24h`, `1-7 days`, `1-4 weeks`, `> 1 month`). | Temporally corrected `TF-IDF + Ridge` log-duration regressor (`expm1` inverse) + 4-class `LogisticRegression` SLA classifier. Training strictly excluded future-resolved bugs to prevent data leakage. |
| **4** | **Duplicate Detection** | Finds the top 5 most textually similar past bugs with similarity bands (`High`, `Moderate`, `Low`, `Weak`). | Combined Word (`1-2` n-grams, 25k features) + Character (`3-5` n-grams, 20k features) TF-IDF sparse matrix (45,000 dimensions) searched via **cosine similarity**. |
| **5** | **RAG Historical Insights** | Answers *"What happened in similar past bugs and where should I look?"* with explicit `[Issue ID: ...]` citations. | Embeds the bug with `sentence-transformers/all-MiniLM-L6-v2` (384-dim vectors), searches 10,389 historical chunks in **FAISS** (`IndexFlatIP`), feeds top evidence into **Ollama (`llama3.2:3b`)**, and validates every cited Issue ID against retrieved sources. |

### Bonus AI Feature: Explainability ("Why this priority?")
On the Analysis Results page, clicking **Explain prediction** calls `GET /api/v1/bugs/{id}/explanation`, which computes exact linear term contributions (`tfidf_weight × model_coefficient`) to show the top words pushing **for** and **against** the predicted priority.

---

## 4. Tech Stack & Project Folder Map

### Tech Stack
* **Backend:** Python 3.13, FastAPI, Pydantic v2, Uvicorn, PyMongo (`AsyncMongoClient`), `httpx`
* **Machine Learning & RAG:** `scikit-learn`, `scipy`, `numpy`, `pandas`, `joblib`, `sentence-transformers`, `faiss-cpu`, `langchain-ollama`, Ollama (`llama3.2:3b`)
* **Database:** MongoDB Atlas (with automatic persistent local JSON fallback for offline dev)
* **Frontend:** React 19, Vite 8, React Router 7, Tailwind CSS v4, Lucide Icons, `oxlint`
* **Security & Ops:** HS256 JWT + PBKDF2-SHA256 password hashing, RBAC (`admin`, `reviewer`, `developer`), HMAC-SHA256 webhook verification, sliding-window rate limiter, structured JSON logs, Prometheus `/metrics`, Docker + `docker-compose.yml`, GitHub Actions CI

### Folder Structure
```text
Project1_BUG/
├── .env.example                 # Template of environment variables (safe to commit)
├── .gitignore                   # Keeps .env, .venv, node_modules, and local DB out of Git
├── docker-compose.yml           # Runs Backend + Frontend (Nginx) + Ollama together
├── README.md                    # Quick-start reference
├── docs/
│   ├── PROJECT_GUIDE.md         # This beginner-friendly guide
│   └── MODEL_CARD.md            # Honest ML metrics & limitations
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── app/
│   │   ├── main.py              # FastAPI app, startup lifespan, middleware, 34 routes
│   │   ├── core/                # config.py, auth.py (JWT/RBAC), security.py, middleware.py
│   │   ├── db/                  # database.py (Atlas + local fallback), collections.py, local_store.py
│   │   ├── ml/                  # model_loader.py (loads & validates .joblib artifacts)
│   │   ├── rag/                 # rag_service.py (FAISS + dynamic ingest), rag_generation_service.py (Ollama)
│   │   ├── schemas/             # Pydantic request/response contracts
│   │   ├── services/            # Business logic (bugs, priority, team, resolution, duplicates, drift, webhooks)
│   │   └── api/routes/          # REST endpoints (bugs, analyze, comments, feedback, auth, settings, monitoring, integrations, metrics)
│   ├── scripts/
│   │   └── retrain_models.py    # Reproducible retraining script (supports --include-feedback)
│   └── tests/                   # 65 automated unit & API integration tests
├── frontend/
│   ├── Dockerfile & nginx.conf
│   ├── package.json
│   └── src/
│       ├── App.jsx              # Routes & dark-mode setup
│       ├── services/            # api.js (fetch + Bearer/API key), auth.js (session + preferences)
│       ├── components/          # AppLayout, Sidebar, Topbar (Ctrl+K search, notifications, auth badge)
│       ├── utils/               # format.js (+ unit tests)
│       └── pages/               # Dashboard, SubmitBug, BugHistory, BugDetails, AnalysisResults,
│                                # HumanReview, AIInsights, Settings, HelpSupport, Login, NotFound
├── dataset/
│   ├── raw/                     # Original GitBugs datasets
│   └── processed/               # Cleaned datasets & packaged Phase 5/6 ML/FAISS artifacts
└── notebook/                    # Data inspection, cleaning, EDA, modeling & packaging notebooks
```

---

## 5. Tour of Every Page in the App

1. **Dashboard (`/`)** — High-level overview of total bugs, submitted/in-progress/resolved counts, status bars, and recent reports.
2. **Submit Bug (`/submit-bug`)** — Form to create a bug report; immediately saves to DB, runs fast ML triage, queues background RAG, and opens the results.
3. **Analysis Results (`/analysis/:id`)** — Shows all 5 AI outputs, SLA bucket probabilities, live-polling RAG insights with citation validation, and the **"Why this priority?"** keyword explainer.
4. **Bug History (`/bugs`)** — Server-side paginated & filterable bug table (by Priority, Status, and Search) + **Export CSV** button (with spreadsheet formula-injection protection).
5. **Bug Details (`/bugs/:id`)** — Full bug info, **Status dropdown** (`Submitted` → `Triaged` → `In Progress` → `Resolved` → `Duplicate`), **Analyze now** button for unanalyzed bugs, and a live **Discussion / Comments** thread.
6. **Human Review (`/review`)** — Queue of bugs needing human verification. Reviewers/Admins can approve, reject, or override priority/team; reviewed bugs leave the queue automatically.
7. **AI Insights (`/ai-insights`)** — Aggregated priority/team analytics + **Model Health & Live Drift Monitoring** (PSI score, human override rate, vocabulary OOV rate, retraining signal) + **GitHub/Jira Webhooks** status.
8. **Settings (`/settings`)** — Per-user (when signed in) workspace & AI preferences (`pageSize`, `compact` layout, confidence score visibility) persisted to MongoDB.
9. **Sign In / Register (`/login`)** — JWT authentication with roles (`admin`, `reviewer`, `developer`). The first account created becomes `admin`; later self-signups default to `developer` to prevent privilege escalation.

---

## 6. How to Run & Test Locally

### Start Backend (Terminal 1)
```powershell
cd C:\ML_Pro\Project1_BUG\backend
..\.venv\Scripts\python.exe -m uvicorn app.main:app --reload
```
* API: `http://127.0.0.1:8000` | Swagger Docs: `http://127.0.0.1:8000/docs` | Health: `/health` | Metrics: `/metrics`

### Start Frontend (Terminal 2)
```powershell
cd C:\ML_Pro\Project1_BUG\frontend
npm run dev
```
* App: `http://localhost:5173`

### Run All Automated Tests
```powershell
# Backend (65 tests — runs in ~4s with no external DB required)
cd C:\ML_Pro\Project1_BUG\backend
..\.venv\Scripts\python.exe -m unittest discover -s tests -t .

# Frontend (22 unit tests + linter + production build)
cd C:\ML_Pro\Project1_BUG\frontend
npm test ; npm run lint ; npm run build
```

---

## 7. Honest Engineering Limitations (Read `docs/MODEL_CARD.md`)

Good engineers never hide model weaknesses—they measure and mitigate them:
* **Domain & Class Imbalance:** The priority model was trained on Apache Cassandra bugs where **~93% are `Normal`**. Its balanced accuracy is `0.410` and Macro F1 is `0.358`. That's why BugWise uses a **Human Review queue** and supports `--include-feedback` retraining as real labeled bugs accumulate.
* **Resolution Time Uncertainty:** Bug fix times are inherently noisy (MedAE `~245h`, 4-class SLA accuracy `~35%` vs `25%` chance)—it is explicitly presented as an advisory estimate, not an SLA promise.
* **Duplicate Thresholds:** Similarity bands (`0.3 / 0.5 / 0.7`) measure textual similarity without independent duplicate ground-truth labels, so candidates are shown for human confirmation rather than auto-closed.

---

## 8. Interview Cheat Sheet (Questions You Will Get Asked)

1. **"Why did you use TF-IDF + Logistic Regression instead of fine-tuning BERT for priority?"**
   * *Answer:* Fast CPU inference (<10ms), tiny artifact size, zero GPU requirement, and exact linear interpretability (`tfidf × coef`) for the "Why this priority?" explainer—while we *do* use dense neural embeddings (`all-MiniLM-L6-v2` + FAISS) where semantic matching matters most (RAG retrieval).
2. **"Why is your Priority Macro F1 0.36 while accuracy was 77%–92%?"**
   * *Answer:* Severe class imbalance (~93% `Normal`). In fact, when a retrained candidate jumped to 92% accuracy, its balanced accuracy *dropped* from `0.410` to `0.349`, so we rejected it and added a promotion gate in `retrain_models.py` requiring both Macro F1 and balanced accuracy to hold.
3. **"How did you prevent data leakage in Resolution-Time prediction?"**
   * *Answer:* We used a chronological split AND excluded 145 training bugs created before the cutoff whose `Resolved` date happened *after* the cutoff (future-label leakage).
4. **"How do you stop an LLM from hallucinating fake bug IDs in RAG?"**
   * *Answer:* Prompt grounding + post-generation regex citation validation (`validate_citations`) that checks every `[Issue ID: ...]` in the LLM answer against the actually retrieved FAISS source IDs and flags any unsupported IDs.
5. **"How do you handle slow LLM latency in a web app?"**
   * *Answer:* `POST /api/v1/bugs/{id}/analyze?async_rag=true` runs the 4 fast ML components immediately, returns the result + a `job_id`, executes Ollama in a background task, and the React UI polls until `status === "completed"`.
6. **"What security measures did you implement?"**
   * *Answer:* PBKDF2-SHA256 password hashing, HS256 JWT with RBAC (`admin`/`reviewer`/`developer`), first-user admin bootstrap preventing self-promotion, strict `BUGWISE_ENV=production` startup validation (rejecting default JWT secret / open auth / open webhooks), HMAC-SHA256 GitHub webhook verification, CSV formula-injection neutralization, and sliding-window rate limiting.
