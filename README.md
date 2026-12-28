# AssessHub — AI Lead Intelligence & Management Engine

AssessHub uses a custom AI agent to discover public business signals, evaluate buying intent, identify relevant decision-makers, and prepare evidence-grounded outreach drafts.
All outputs are traceable to verified public sources and require human review before any outreach is sent.

## Problem Statement

- Sales teams spend significant time researching target companies manually.
- Public hiring and expansion signals are scattered across career pages, press releases, and news sites.
- Traditional lead lists lack buying-intent context and publication-date verification.
- Outreach is often generic and disconnected from verified evidence.

## Solution

AssessHub turns public business signals into structured, explainable account intelligence using Tavily for public web search, Groq (`openai/gpt-oss-20b`) for structured reasoning, FastAPI for orchestration, and PostgreSQL 16 for persistent memory and audit history.

## Key Features

- Public business signal discovery across official company pages and approved news sources
- Evidence validation with robots.txt compliance, binary-content skipping, and source traceability
- Explainable buying-intent classification combining deterministic rules with structured LLM reasoning
- Adaptive custom AI agent orchestration with bounded rounds and allowlisted tool execution
- Decision-maker discovery and tiered verification (`Verified`, `Partially Verified`, `Unverified`, `Historical Role`)
- Evidence-grounded outreach draft generation (`email`, `linkedin_note`, `linkedin_followup`) with quality validation
- Persistent execution history, canonical URL deduplication, and memory reuse across runs
- Mandatory human approval workflow with zero automated email or LinkedIn sending

## System Architecture

```mermaid
flowchart TD
    UI["React Dashboard (Vite + TypeScript + Tailwind CSS)"] --> API["FastAPI Backend"]
    API --> Agent["Master AI Agent Orchestrator"]
    Agent --> Planner["Planner + Deterministic Fallback"]
    Agent --> Registry["Allowlisted Tool Registry"]
    Registry --> Research["Research & SafePageFetcher"]
    Registry --> Classify["Eligibility & Intent Classification"]
    Registry --> DM["Decision-Maker Verification"]
    Registry --> Outreach["Outreach Generator & Validator"]
    Research --> Tavily["Tavily Search API"]
    Planner --> Groq["Groq (openai/gpt-oss-20b)"]
    Classify --> Groq
    DM --> Groq
    Outreach --> Groq
    API --> DB["PostgreSQL 16 (SQLAlchemy + Alembic)"]
```

## Agent Workflow

AssessHub uses custom Python orchestration rather than an external agent framework:

1. Receives selected target accounts and product context.
2. Checks previously stored evidence in PostgreSQL (`get_existing_evidence`).
3. Plans whether additional research is required (`plan_next_action`, Groq with deterministic fallback).
4. Executes only explicitly allowlisted tools (`search_public_signals`, `validate_evidence`, `classify_evidence`, `aggregate_account_intelligence`, `get_existing_decision_makers`, `discover_decision_makers`, `generate_outreach_draft`).
5. Validates discovered evidence and blocks low-credibility aggregators or binary PDFs.
6. Classifies buying intent (`Hot`, `Warm`, `Low`, `Needs Review`, `Excluded`) without allowing the LLM to override mandatory rules.
7. Identifies and verifies public leadership roles when accounts qualify (`Hot`/`Warm`).
8. Generates validated outreach drafts for eligible leads while skipping duplicates.
9. Persists runs, steps, account statuses, and draft review states to PostgreSQL.

## Technology Stack

| Layer | Technology |
|---|---|
| Frontend | React 19, TypeScript, Vite, Tailwind CSS v4, Motion, React Router, Recharts |
| Backend | Python 3.12, FastAPI, Pydantic, httpx |
| Database | PostgreSQL 16, SQLAlchemy 2, Alembic |
| AI inference | Groq (`openai/gpt-oss-20b`) |
| Research | Tavily Search API |
| Testing | pytest, oxlint, TypeScript (`tsc -b`) |

## Repository Structure

```text
apps/
├── api/
│   ├── alembic/versions/   # Migrations 0001 -> 0007_phase6_dm_outreach
│   ├── app/
│   │   ├── core/           # Config and database session
│   │   ├── models/         # SQLAlchemy ORM models
│   │   ├── routers/        # FastAPI route modules
│   │   └── services/       # research, classification, agent, decision_makers, outreach
│   └── tests/              # 36 automated pytest tests
└── web/
    └── src/
        ├── components/     # Layout, navigation, and UI primitives
        ├── context/        # Shared API state
        ├── lib/            # Typed API client
        └── pages/          # Overview, Discovery, Leads, Contacts, Outreach, Agent, Evaluation
docs/                       # Starter workbook (AssessHub_Project_1_Starter_Data_Pack.xlsx)
```

## Quick Start

Copy `.env.example` to `.env` and populate `DATABASE_URL`, `TAVILY_API_KEY`, `GROQ_API_KEY`, `GROQ_MODEL`, and `VITE_API_BASE_URL` (never commit `.env`).

```bash
# Database & migrations
brew services start postgresql@16
cd apps/api && .venv/bin/alembic upgrade head
PYTHONPATH=apps/api apps/api/.venv/bin/python -m app.scripts.seed

# Backend & frontend
apps/api/.venv/bin/uvicorn app.main:app --app-dir apps/api --host 127.0.0.1 --port 8000 --reload
npm --prefix apps/web run dev -- --port 5173

# Verification
apps/api/.venv/bin/pytest -c apps/api/pytest.ini apps/api/tests -v
npm --prefix apps/web run build && npm --prefix apps/web run lint
```

## Deployment

AssessHub is configured for **Vercel** (frontend SPA), **Render Web Service** (single-instance FastAPI), and **Render PostgreSQL 16**. See [DEPLOYMENT.md](DEPLOYMENT.md), [render.yaml](render.yaml), and [apps/web/vercel.json](apps/web/vercel.json).

## Additional Documentation

- [FINAL_EVALUATION.md](FINAL_EVALUATION.md) — measured 10-company live evaluation (`A01`–`A10`), DM verification counts, outreach validation results, and known limitations.
- [DEMO_GUIDE.md](DEMO_GUIDE.md) — 5–7 minute technical walkthrough.

> Note: Browser screenshots are omitted because Chrome remote debugging was unavailable during visual QA. Rotate any API keys previously shared in chat sessions.
