# AssessHub Production Deployment Guide

Target stack:
- **Database**: Neon PostgreSQL 16 (serverless Postgres with built-in pooler)
- **Backend**: Render Web Service (Python, single instance)
- **Frontend**: Vercel (Vite + React SPA)

> **Security notice:** Rotate `TAVILY_API_KEY`, `GROQ_API_KEY`, and your Neon database password before public deployment if they were previously shared in chat. Never place backend secrets in Vercel `VITE_*` variables.

---

## 1. Neon PostgreSQL 16

1. In the Neon Console, use your existing project (`PostgreSQL 16`, region closest to Render e.g. `ap-southeast-1` / `Singapore`).
2. Copy **two** connection strings (keep `sslmode=require&channel_binding=require` intact):
   - **Pooled connection string** (host contains `-pooler.`) → set as `DATABASE_URL` in Render.
   - **Direct connection string** (host without `-pooler.`) → set as `DATABASE_DIRECT_URL` in Render (used by Alembic migrations).
3. AssessHub automatically normalizes `postgresql://` and `postgres://` to `postgresql+psycopg://` inside `apps/api/app/core/config.py`, keeping all SSL query parameters.
4. When `DATABASE_URL` uses Neon's `-pooler.` host, `apps/api/app/core/database.py` automatically selects SQLAlchemy `NullPool` to avoid double pooling with Neon's PgBouncer.

---

## 2. Render Backend Web Service

Option A — **Blueprint (`render.yaml`)**:
- Click **New → Blueprint** in Render, connect the GitHub repository, and supply the `sync: false` secrets.

Option B — **Manual Web Service**:
- **Root Directory**: `apps/api`
- **Runtime**: `Python 3`
- **Region**: `Singapore` (matches Neon `ap-southeast-1`)
- **Instances**: `1` (required for FastAPI `BackgroundTasks`)
- **Build Command**: `pip install -r requirements.txt`
- **Pre-Deploy Command**: `alembic upgrade head`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/health`

### Required Backend Environment Variables (names only)
- `ENVIRONMENT` = `production`
- `DATABASE_URL` = `<NEON_POOLED_CONNECTION_URL>` (with `sslmode=require&channel_binding=require`)
- `DATABASE_DIRECT_URL` = `<NEON_DIRECT_CONNECTION_URL>` (with `sslmode=require&channel_binding=require`)
- `CORS_ORIGINS` = `https://<your-vercel-app>.vercel.app`
- `TAVILY_API_KEY` = `<ROTATED_TAVILY_API_KEY>`
- `GROQ_API_KEY` = `<ROTATED_GROQ_API_KEY>`
- `GROQ_MODEL` = `openai/gpt-oss-20b`
- `SEARCH_PROVIDER` = `tavily`
- `LLM_PROVIDER` = `groq`
- `DEMO_ACCESS_TOKEN` = `<OPTIONAL_DEMO_TOKEN>`

### One-Time Idempotent Seed (Render Shell)
After `alembic upgrade head` completes during deploy, open Render Shell and run once:
```bash
python -m app.scripts.seed
```
This seeds `6` products (`P01`–`P06`), `10` target bank accounts (`A01`–`A10`), and `12` clearly separated **synthetic** benchmark fixtures (`T01`–`T12`) in `test_signals`. Live leads are never fabricated.

---

## 3. Vercel Frontend

1. Import the same GitHub repository in Vercel.
2. Configure:
   - **Root Directory**: `apps/web`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Set environment variable:
   - `VITE_API_BASE_URL` = `https://<your-render-backend>.onrender.com` (no trailing slash)
4. Deploy. `apps/web/vercel.json` handles SPA rewrites across all routes (`/`, `/agent`, `/discovery`, `/leads`, `/decision-makers`, `/outreach`, `/evaluation`).
5. Add the final Vercel URL to Render's `CORS_ORIGINS`.

---

## 4. Verification Checklist

1. `GET https://<your-render-backend>.onrender.com/health` returns `{"status":"ok","database":"connected",...}`.
2. `GET https://<your-render-backend>.onrender.com/docs` loads Swagger UI.
3. Directly visit and refresh all frontend routes (no 404s).
4. Run one bounded Master Agent workflow (`P01`, 1–2 accounts) and verify persistence across refresh.
5. Verify Decision Makers and Outreach Studio show strict verification labels, zero guessed emails, and **no Send button**.
