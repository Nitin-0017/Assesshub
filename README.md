# AssessHub Intelligence

AI Lead Intelligence & Management Engine — **Phase 4: Evidence-Grounded AI Intent Classification & Benchmark Evaluation**.

---

## Architecture

```text
Tavily Discovery
      ↓
Public Source Retrieval (robots.txt + SafePageFetcher)
      ↓
Evidence Extraction (verbatim quote + verified date only)
      ↓
Evidence Eligibility (ELIGIBLE / NEEDS_REVIEW / EXCLUDED reason codes)
      ↓
Deterministic Signal Rules (workbook Signal Rules sheet)
      ↓
Groq Reasoning (openai/gpt-oss-20b, cannot override mandatory rules)
      ↓
Signal Classification (Hot / Warm / Low / Needs Review / Excluded)
      ↓
Account-Level Aggregation (history preserved, conflicts flagged)
      ↓
PostgreSQL Persistence (Alembic 0001 → 0004)
      ↓
Frontend Intelligence Dashboard (React + Vite + Tailwind v4)
```

---

## Folder Structure

```text
apps/
  web/                    React + Vite + TypeScript + Tailwind CSS v4 frontend
  api/                    FastAPI + SQLAlchemy 2 + Alembic + pytest backend
    app/
      core/               Config & database session setup
      models/             ORM models (accounts, products, leads, discovery_runs, test_signals,
                          signal_classifications, account_classifications, benchmark_runs, benchmark_case_results)
      routers/            REST API routes (/api/*, /api/classification/*, /api/evaluation/*)
      services/
        dedupe.py         Canonical URL + SHA-256 event fingerprinting
        research/         Tavily search, source policy, page fetcher, evidence extractor, discovery engine
        classification/   Eligibility, deterministic rules, Groq classifier, aggregation, benchmark evaluator
      scripts/seed.py     Idempotent Excel starter-pack seeder
    alembic/versions/     0001 → 0002 → 0003 → 0004
    tests/                22 automated pytest tests
docs/                     AssessHub_Project_1_Starter_Data_Pack.xlsx
docker-compose.yml        Local PostgreSQL 16 service
.env.example              Environment template (no secrets)
```

---

## Classification Rules (Workbook-Grounded)

- **Recency configuration**: `HOT_RECENCY_DAYS=30`, `INTENT_RECENCY_DAYS=90` (defaults matching workbook `Signal Rules` sheet).
- **Eligibility reason codes**: `ELIGIBLE`, `MISSING_PUBLICATION_DATE`, `STALE_EVIDENCE`, `FUTURE_DATE`, `LOW_SOURCE_CREDIBILITY`, `GENERIC_CAREER_PAGE`, `HISTORICAL_ACTIVITY`, `DUPLICATE_EVIDENCE`, `UNVERIFIED_COMPANY_IDENTITY`.
- **Operational labels**: `Hot`, `Warm`, `Low`, `Needs Review`, `Excluded`.
- **AI guardrail**: Groq reasoning cannot override mandatory `Excluded` / `Needs Review` checks, stale rules, or promote non-Hot evidence to `Hot`.
- **Benchmark separation**: `T01`–`T12` live in `test_signals` / `benchmark_runs` / `benchmark_case_results` and are never mixed into live `leads`.

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

```env
DATABASE_URL=postgresql+psycopg://assesshub:assesshub_dev_password@localhost:5432/assesshub
TAVILY_API_KEY=
GROQ_API_KEY=
GROQ_MODEL=openai/gpt-oss-20b
SEARCH_PROVIDER=tavily
LLM_PROVIDER=groq
MAX_RESULTS_PER_QUERY=5
RESEARCH_TIMEOUT_SECONDS=15
RESEARCH_MAX_RETRIES=2
RESEARCH_MAX_CONCURRENCY=3
INTENT_RECENCY_DAYS=90
HOT_RECENCY_DAYS=30
VITE_API_BASE_URL=http://localhost:8000
```

---

## Local Setup & Commands

```bash
# Start PostgreSQL (Homebrew or Docker Compose)
brew services start postgresql@16
# or: docker compose up -d postgres

# Apply all migrations (0001 -> 0004)
cd apps/api && .venv/bin/alembic upgrade head

# Seed workbook data (idempotent)
PYTHONPATH=apps/api apps/api/.venv/bin/python -m app.scripts.seed

# Run FastAPI backend
cd apps/api && .venv/bin/uvicorn app.main:app --reload --port 8000

# Run React frontend
npm --prefix apps/web run dev

# Run backend pytest suite
apps/api/.venv/bin/pytest -c apps/api/pytest.ini apps/api/tests -v

# Build & lint frontend
npm --prefix apps/web run build && npm --prefix apps/web run lint
```

---

## Key Phase 4 Endpoints

- `GET  /api/classification/eligibility/{lead_id}`
- `GET  /api/classification/leads/{lead_id}/latest`
- `POST /api/classification/leads/{lead_id}?use_llm=true|false`
- `POST /api/classification/accounts/{account_id}?product_id=P01&use_llm=true|false`
- `POST /api/classification/discovery-runs/{run_id}?use_llm=true|false`
- `GET  /api/classification/accounts/{account_id}/history`
- `POST /api/evaluation/benchmark-runs`
- `GET  /api/evaluation/benchmark-runs`
- `GET  /api/evaluation/benchmark-runs/{run_id}`
- `GET  /api/evaluation/benchmark-runs/{run_id}/cases`

---

## Known Limitations

- Synthetic `T01`–`T12` benchmark accuracy (`12/12` deterministic rules) does **not** prove real-world classification accuracy.
- Undated official company pages/annual reports stay `Needs Review` until an explicit publication date is confirmed.
- No automated outreach generation, paid contact enrichment, or email sending is implemented.
- Browser-based visual QA remains pending when Chrome remote debugging is unavailable.
