# AssessHub Intelligence

AI Lead Intelligence & Management Engine — **Phase 2: Backend & Persistent Database Foundation**.

> **Scope notice:** Phase 2 connects the React frontend to a real FastAPI + PostgreSQL + SQLAlchemy 2 backend with Alembic migrations, starter-workbook seeding, deterministic deduplication, and automated tests. **Live AI research, source verification, paid contact enrichment, and AI-generated outreach are not yet implemented** (deferred to Phase 3).

---

## Architecture

```text
apps/
  web/                React + Vite + TypeScript + Tailwind CSS v4 frontend
  api/                FastAPI + SQLAlchemy 2 + Alembic + pytest backend
    app/
      core/           Config & database session setup
      models/         SQLAlchemy ORM tables
      schemas/        Pydantic v2 request/response schemas
      repositories/   Data access & deduplication persistence
      routers/        REST API routes (/api/*)
      services/       Deterministic SHA-256 event fingerprinting
      scripts/        Idempotent Excel starter-pack seeder
    alembic/          Database migrations (0001_initial_schema)
    tests/            Automated pytest suite
docs/                 Starter workbook & project documentation
docker-compose.yml    Local PostgreSQL 16 service
.env.example          Environment variable template (no real secrets)
```

---

## Database Tables

| Table | Purpose |
|---|---|
| `accounts` | 10 seeded India banking research seeds (`A01`–`A10`) from `Targets` |
| `products` | 6 seeded AssessHub offerings (`P01`–`P06`) from `Products` |
| `leads` | Live evidence-backed leads with unique `event_fingerprint` constraint (starts **empty**) |
| `discovery_runs` | Persisted discovery run history (`pending_ai_backend` in Phase 2) |
| `test_signals` | 12 isolated synthetic fixtures (`T01`–`T12`) from `Test Signals` — never mixed into `leads` |

---

## Local Setup

### 1. Environment variables
```bash
cp .env.example .env
cp apps/web/.env.example apps/web/.env
```

### 2. Start PostgreSQL (Docker Compose)
```bash
docker compose up -d postgres
```

### 3. Install backend dependencies
```bash
uv venv apps/api/.venv
uv pip install --python apps/api/.venv/bin/python -r apps/api/requirements.txt
```

### 4. Run Alembic migrations
```bash
cd apps/api
.venv/bin/alembic upgrade head
```

### 5. Seed starter workbook data (idempotent)
```bash
cd apps/api
PYTHONPATH=. .venv/bin/python -m app.scripts.seed
```
Seeds **6 products**, **10 accounts**, and **12 synthetic test fixtures** (`leads` stays empty).

### 6. Start FastAPI backend
```bash
cd apps/api
.venv/bin/uvicorn app.main:app --reload --port 8000
```
Interactive OpenAPI docs: `http://localhost:8000/docs`

### 7. Start React frontend
```bash
cd apps/web
npm install
npm run dev
```
Frontend runs at `http://localhost:5173`.

---

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| `GET` | `/api/health` | API + database connectivity check |
| `GET` | `/api/accounts` | Seeded target accounts (`A01`–`A10`) |
| `GET` | `/api/products` | Seeded AssessHub products (`P01`–`P06`) |
| `GET` | `/api/dashboard/summary` | Live counts, intent breakdown, recent runs |
| `GET` | `/api/leads` | Paginated leads with `search`, `intent`, `status`, `sort_by`, `sort_dir` |
| `POST` | `/api/leads` | Create lead with deterministic dedupe (`409 Conflict` on duplicate) |
| `GET` | `/api/leads/{lead_id}` | Single lead detail |
| `PATCH` | `/api/leads/{lead_id}/status` | Persist lead status change |
| `GET` | `/api/discovery/runs` | Persisted discovery run history |
| `POST` | `/api/discovery/runs` | Record new run (`pending_ai_backend`) |
| `GET` | `/api/evaluation/fixtures` | All 12 synthetic fixtures with expected labels (benchmark UI) |
| `GET` | `/api/evaluation/fixtures/inputs` | Classifier-only inputs (`expected_label` & `expected_reason` stripped) |

---

## Testing & Verification

```bash
# Backend pytest suite (uses isolated in-memory SQLite)
apps/api/.venv/bin/pytest -c apps/api/pytest.ini apps/api/tests -v

# Frontend production build & lint
cd apps/web && npm run build && npm run lint
```

---

## Phase 2 Limitations

- No live web crawling or public source fetching
- No LLM signal classification or source verification
- No semantic duplicate detection beyond normalized SHA-256 fingerprinting
- No paid contact enrichment or verified decision-maker lookup
- No AI-generated outreach or external email sending
- If PostgreSQL/FastAPI are offline, the frontend displays an honest offline error state with retry (no silent fallback to mock data)
