# AssessHub Intelligence

AI Lead Intelligence & Management Engine — **Phase 3: AI-Powered Public-Source Research Engine**.

> **Scope notice:** Phase 3 implements the modular research provider architecture, safe `robots.txt`-respecting page fetcher, verbatim evidence extractor, Pydantic-validated AI relevance filter, bounded-concurrency discovery engine, Alembic migration `0002_phase3_research_engine`, and upgraded Discovery/Lead Detail UI. **Final Hot/Warm/Low intent classification, paid contact enrichment, and AI outreach generation are deferred to Phase 4.**

---

## Architecture

```text
apps/
  web/                    React + Vite + TypeScript + Tailwind CSS v4 frontend
  api/                    FastAPI + SQLAlchemy 2 + Alembic + pytest backend
    app/
      core/               Config & database session setup
      models/             SQLAlchemy ORM tables (accounts, products, leads, discovery_runs, test_signals)
      schemas/            Pydantic v2 request/response schemas
      repositories/       Data access, serialization, & deduplication persistence
      routers/            REST API routes (/api/*)
      services/
        dedupe.py         Deterministic SHA-256 event fingerprinting
        research/
          base_provider.py      Abstract search/LLM contracts & ProviderConfigError
          query_builder.py      Company/product/role-specific query generation
          source_policy.py      Approved source tiers & restricted-domain blocking
          page_fetcher.py       Safe HTTP fetcher (robots.txt, timeouts, retries, no bypasses)
          evidence_extractor.py Verbatim quote & HTML publication-date extraction
          search_provider.py    Tavily search provider
          relevance_filter.py   OpenAI structured JSON relevance filter
          discovery_engine.py   Bounded-concurrency orchestration service
      scripts/seed.py     Idempotent Excel starter-pack seeder
    alembic/              Migrations 0001_initial_schema → 0002_phase3_research_engine
    tests/                Deterministic mocked pytest suite (15 tests)
docs/                     Starter workbook (AssessHub_Project_1_Starter_Data_Pack.xlsx)
docker-compose.yml        Local PostgreSQL 16 service
.env.example              Environment template (no real secrets)
```

---

## Environment Variables

Copy `.env.example` to `.env` (never commit `.env`):

```env
DATABASE_URL=postgresql+psycopg://assesshub:assesshub_dev_password@localhost:5432/assesshub
SEARCH_PROVIDER=tavily
SEARCH_API_KEY=
LLM_PROVIDER=openai
LLM_API_KEY=
LLM_MODEL=gpt-4o-mini
MAX_RESULTS_PER_QUERY=5
RESEARCH_TIMEOUT_SECONDS=15
RESEARCH_MAX_RETRIES=2
RESEARCH_MAX_CONCURRENCY=3
VITE_API_BASE_URL=http://localhost:8000
```

If `SEARCH_API_KEY` or `LLM_API_KEY` is missing:
- `GET /api/discovery/providers/status` reports `ready_for_live_research: false` without exposing secrets.
- `POST /api/discovery/runs` records an honest `failed` run and returns **HTTP 503** — it never simulates successful research.

---

## Local Setup & Migrations

```bash
# 1. Start PostgreSQL
docker compose up -d postgres

# 2. Install backend deps
uv venv apps/api/.venv
uv pip install --python apps/api/.venv/bin/python -r apps/api/requirements.txt

# 3. Apply Alembic migrations (0001 + 0002)
cd apps/api && .venv/bin/alembic upgrade head

# 4. Seed starter workbook (6 products, 10 accounts, 12 synthetic fixtures; 0 live leads)
cd apps/api && PYTHONPATH=. .venv/bin/python -m app.scripts.seed

# 5. Start FastAPI backend
cd apps/api && .venv/bin/uvicorn app.main:app --reload --port 8000

# 6. Start React frontend
cd apps/web && npm install && npm run dev
```

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | API + database connectivity check |
| `GET` | `/api/accounts` / `/api/products` | Seeded workbook accounts & products |
| `GET` | `/api/dashboard/summary` | Live DB counts, intent breakdown, recent runs |
| `GET` | `/api/leads` | Paginated leads (`search`, `intent`, `status`, `sort_by`, `sort_dir`) |
| `POST` | `/api/leads` | Create lead with deterministic dedupe (`409` on duplicate) |
| `GET` | `/api/leads/{lead_id}` | Single lead detail with evidence & missing flags |
| `PATCH` | `/api/leads/{lead_id}/status` | Persist lead status change |
| `GET` | `/api/discovery/providers/status` | Provider readiness (never exposes secrets) |
| `POST` | `/api/discovery/runs` | Trigger real research run (HTTP 503 if keys missing) |
| `GET` | `/api/discovery/runs` | List discovery runs with telemetry |
| `GET` | `/api/discovery/runs/{run_id}` | Run detail & metrics |
| `GET` | `/api/discovery/runs/{run_id}/results` | Evidence-backed leads from a run |
| `GET` | `/api/discovery/runs/{run_id}/logs` | Safe structured execution logs |
| `GET` | `/api/evaluation/fixtures` | 12 synthetic fixtures (`T01`–`T12`) |
| `GET` | `/api/evaluation/fixtures/inputs` | Classifier-safe inputs (no expected labels) |

---

## Testing

```bash
# Backend deterministic pytest suite (mocked providers + isolated SQLite)
apps/api/.venv/bin/pytest -c apps/api/pytest.ini apps/api/tests -v

# Frontend build & lint
npm --prefix apps/web run build && npm --prefix apps/web run lint
```

---

## Estimated Cost per Controlled Run (10 accounts, P01)

- **Search (Tavily basic)**: ~3–4 queries/account × 10 accounts = ~35 queries/run (within Tavily free tier / ~\$0.03–\$0.15 depending on plan).
- **LLM (`gpt-4o-mini`)**: ~20–40 short evidence checks/run (~1k tokens each) ≈ **\$0.01–\$0.03/run**.
- Total estimated cost: **under \$0.20 per 10-account run** (actual usage depends on provider pricing and number of accessible pages).

---

## Known Limitations

- **Final Hot/Warm/Low classification** is deferred to Phase 4 — Phase 3 assigns provisional `Needs review`.
- **Semantic deduplication** across differently worded reposts is deferred; Phase 3 uses deterministic SHA-256 fingerprinting.
- **Live validation & PostgreSQL runtime testing**: Require a running Docker/PostgreSQL daemon plus valid `SEARCH_API_KEY` and `LLM_API_KEY`.
- No paid contact enrichment or external email sending.
