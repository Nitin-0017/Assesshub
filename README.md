# AssessHub Intelligence

AI-powered B2B Lead Intelligence & Management Engine — **Phase 6.5: Hardened Agent Workflow, Verified Decision-Makers & Outreach Studio**.

---

## Problem Statement

B2B sales teams targeting Indian banks spend hours manually checking career portals, press releases, and news sources to spot hiring expansion or assessment-vendor signals—often losing track of evidence dates, low-quality aggregators, or outdated leadership contacts. **AssessHub Intelligence** automates evidence-grounded public-source discovery, deterministic eligibility and intent classification, leadership verification, and human-reviewed outreach drafting with zero fabricated contacts or automatic sending.

---

## Architecture

```text
React + Vite + TypeScript + Tailwind CSS v4 (apps/web)
            ↓ REST API (VITE_API_BASE_URL)
FastAPI Backend (apps/api)
            ↓
Master Agent Orchestrator (allowlisted tool registry)
  ├── get_existing_evidence            (reuses qualified DB evidence)
  ├── search_public_signals            (Tavily public search)
  ├── validate_evidence                (source policy + robots.txt + SafePageFetcher)
  ├── classify_evidence                (deterministic rules + Groq openai/gpt-oss-20b)
  ├── aggregate_account_intelligence   (account status vs intent separation)
  ├── get_existing_decision_makers     (memory reuse & deduplication)
  ├── discover_decision_makers         (public leadership search & verification)
  └── generate_outreach_draft          (eligibility-gated, validated, no-send)
            ↓
PostgreSQL 16 (SQLAlchemy 2 + Alembic 0001 → 0007_phase6_dm_outreach)
```

---

## Technology Stack

- **Frontend**: React 19, Vite, TypeScript, Tailwind CSS v4, Motion for React, React Router, Lucide React, Recharts
- **Backend**: Python 3.12, FastAPI, SQLAlchemy 2, Alembic, Pydantic, httpx, pytest
- **Database**: PostgreSQL 16 (local Homebrew or Docker Compose); isolated SQLite used only for unit tests
- **Providers**: Tavily (public web search), Groq (`openai/gpt-oss-20b`, structured JSON reasoning)

---

## Folder Structure

```text
apps/
  web/                    React + Vite + TypeScript frontend
    src/pages/            Overview, Discovery, Leads, DecisionMakers, Outreach, Agent, Evaluation
  api/                    FastAPI backend
    app/
      core/               Config & database session management
      models/             ORM models (accounts, products, leads, discovery_runs, test_signals,
                          signal_classifications, account_classifications, benchmark_runs,
                          agent_runs, agent_steps, agent_account_runs,
                          decision_makers, decision_maker_evidence,
                          decision_maker_discovery_runs, outreach_drafts)
      routers/            /api/*, /api/classification/*, /api/evaluation/*, /api/agent/*,
                          /api/decision-makers/*, /api/outreach/*
      services/
        dedupe.py         Canonical URL + SHA-256 event fingerprinting
        research/         Tavily search, source policy, page fetcher, evidence extractor
        classification/   Eligibility, deterministic rules, Groq classifier, aggregation, benchmark
        agent/            Master Agent orchestrator, planner, allowlisted tool registry
        decision_makers/  Role targeting, contact policy, identity verifier, deduplication
        outreach/         Eligibility gate, draft validator, outreach generator (no sending)
      scripts/seed.py     Idempotent Excel starter-pack seeder
    alembic/versions/     0001 → 0007_phase6_dm_outreach
    tests/                36 automated pytest tests
docs/                     AssessHub_Project_1_Starter_Data_Pack.xlsx
docker-compose.yml        Local PostgreSQL 16 service
.env.example              Environment variable template (no secrets)
```

---

## Environment Variables

Copy `.env.example` to `.env`. **Never commit `.env` or print secret values.**

- `DATABASE_URL` — PostgreSQL connection string (`postgresql+psycopg://...`)
- `SEARCH_PROVIDER` — `tavily`
- `TAVILY_API_KEY` (or `SEARCH_API_KEY`) — Tavily API key
- `LLM_PROVIDER` — `groq`
- `GROQ_API_KEY` (or `LLM_API_KEY`) — Groq API key
- `GROQ_MODEL` (or `LLM_MODEL`) — `openai/gpt-oss-20b`
- `MAX_RESULTS_PER_QUERY` — default `5`
- `RESEARCH_TIMEOUT_SECONDS` — default `15`
- `RESEARCH_MAX_RETRIES` — default `2`
- `RESEARCH_MAX_CONCURRENCY` — default `3`
- `INTENT_RECENCY_DAYS` — default `90`
- `HOT_RECENCY_DAYS` — default `30`
- `VITE_API_BASE_URL` — frontend API base URL (default `http://localhost:8000`)

---

## Local Setup & Commands

```bash
# 1. Start PostgreSQL 16
brew services start postgresql@16
# or: docker compose up -d postgres

# 2. Apply migrations (head: 0007_phase6_dm_outreach)
cd apps/api && .venv/bin/alembic upgrade head

# 3. Seed workbook data (6 products, 10 accounts, 12 synthetic test fixtures)
PYTHONPATH=apps/api apps/api/.venv/bin/python -m app.scripts.seed

# 4. Run FastAPI backend
apps/api/.venv/bin/uvicorn app.main:app --app-dir apps/api --host 127.0.0.1 --port 8000 --reload

# 5. Run React frontend
npm --prefix apps/web run dev -- --port 5173

# 6. Run backend tests
apps/api/.venv/bin/pytest -c apps/api/pytest.ini apps/api/tests -v

# 7. Build & lint frontend
npm --prefix apps/web run build && npm --prefix apps/web run lint
```

---

## Verification & Safety Policies

### Decision-Maker Verification Policy
- **Tier 1** (`official_company`, `official_publication`, `official_careers`) + verified name/company/title match → **`Verified`**
- **Tier 2** (`reputable_news`, `public_procurement`) + verified name/company/title match → **`Partially Verified`**
- **Tier 3** (`secondary_source`, aggregators, missing evidence) → **`Unverified`**
- Historical wording (`former`, `outgoing`, `previously served`, `stepped down`, `retired`) → **`Historical Role`**
- Disagreement between current and historical evidence → **`Conflicting Evidence`**
- **Contact policy**: Never guesses or pattern-generates emails. Personal domains are rejected. Business emails are saved **only** if found verbatim in the retrieved source (`business_email = null` otherwise).

### Outreach Approval & No-Send Policy
- **Eligibility**: Automatic generation allowed only for `Hot`/`Warm` leads with `classification_eligible=True`. `Low` requires explicit manual override; `Needs Review` and `Excluded` are blocked.
- **No-Send**: No email/LinkedIn delivery, no Gmail/Outlook integration, and no `Sent` draft status. Every draft requires human review (`Generated` / `Needs Review` / `Edited` / `Approved` / `Rejected`).
- **Grounding**: Bracket placeholders (e.g. `[Your Name]`), unverified emails, and missing company/evidence references are flagged by `draft_validator.py`. When a decision-maker is unverified, a polite role greeting is used instead of a name.

---

## Technical Demo Guide

1. **Create a research run**: Open **Discovery**, select product `P01 — High-volume hiring`, and launch discovery across target accounts (`A01`–`A10`).
2. **Watch the Master Agent execute**: Open **Agent**, choose accounts, set bounded rounds/queries, click **Start Agent**, and monitor live polling steps (`get_existing_evidence` → `search_public_signals` → `validate_evidence` → `classify_evidence` → `aggregate_account_intelligence`).
3. **Review evidence & intent classification**: Open **Leads** to filter `Hot`/`Warm`/`Low`/`Needs Review`/`Excluded` records, inspect verbatim evidence excerpts, publication vs retrieval dates, and open **Evaluation** to compare the separate `T01`–`T12` synthetic benchmark against the live evidence audit table.
4. **Inspect decision-maker verification**: Open **Contacts** (`/decision-makers`) to view identity verification tiers (`Verified`, `Partially Verified`, `Unverified`, `Historical Role`), public contact status, and source evidence links.
5. **Generate & review outreach drafts**: Open **Outreach**, select an eligible `Warm`/`Hot` lead, pick a channel (`email`, `linkedin_note`, `linkedin_followup`), generate/edit/save, inspect the quality validation warnings, and click **Approve** or **Reject** (never sends automatically).

---

## Honest Validation Summary & Known Limitations

- **Live PostgreSQL 16**: Head `0007_phase6_dm_outreach`, preserving `6` products, `10` accounts, `12` synthetic `test_signals`, `24` real leads, `3` decision-maker candidates (`1 Partially Verified`, `1 Historical Role`, `1 Unverified`, `0` verified public emails), and `2` outreach drafts.
- **Master Agent E2E (`RUN #4`, `A04`, `A10`, `A06`, `A01`)**: `4/4 completed` in `11.8s` with `3` Tavily searches, `3` Groq calls, `2` new leads (`A10`), `2` duplicates skipped (`A01`), `0` errors; `A04` reused qualified evidence, `3` DMs, and skipped duplicate email draft.
- **Outreach Draft #1 vs #2**: Draft #1 (`openai/gpt-oss-20b`) contained a real `[Your Name]` placeholder caught by the validator; Draft #2 (after prompt hardening) passed validation cleanly via deterministic fallback when Groq fell back.
- **Benchmark Disclaimer**: `12/12` on synthetic `T01`–`T12` fixtures validates rule logic only and does **not** prove general real-world model accuracy.
- **Security Note**: Rotate `TAVILY_API_KEY` and `GROQ_API_KEY` if they were previously shared in chat sessions.
- **Remaining Limitations**: Undated official pages remain `Needs Review`; no automated email/LinkedIn sending; browser visual QA status is tracked in the audit report.
