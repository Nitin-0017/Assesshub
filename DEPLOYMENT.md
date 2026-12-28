# AssessHub Production Deployment Guide

Target stack:
- **Database**: Render PostgreSQL 16
- **Backend**: Render Web Service (Python, single instance)
- **Frontend**: Vercel (Vite + React SPA)

> **Security notice:** Rotate `TAVILY_API_KEY` and `GROQ_API_KEY` before entering them in Render because development keys were previously shared in chat. Never place backend secrets in Vercel `VITE_*` variables.

---

## 1. Render PostgreSQL

1. In the Render Dashboard, create a **PostgreSQL** database:
   - **Name**: `assesshub-db`
   - **PostgreSQL Version**: `16`
   - **Region**: Choose the same region as the backend (e.g., `Singapore` or `Oregon`)
   - **Plan**: `Free` (demo) or `Starter` (persistent always-on)
2. Copy the **Internal Database URL** (Render automatically supplies `postgres://...`; AssessHub normalizes it to `postgresql+psycopg://...` inside `app/core/config.py`).
3. After migrations run (Step 2), seed the starter workbook **once** (idempotent — safe to re-run, never deletes data):
   ```bash
   cd apps/api
   python -m app.scripts.seed
   ```
   This seeds:
   - `6` products (`P01`–`P06`)
   - `10` target bank accounts (`A01`–`A10`)
   - `12` clearly separated **synthetic** benchmark fixtures (`T01`–`T12`) in `test_signals` (never inserted into live `leads`).
   - Live evidence leads are **not** seeded synthetically; run the Master Agent or Discovery pipeline to populate real public-source evidence.

---

## 2. Render Backend Web Service

Option A — **Blueprint (`render.yaml`)**:
- Click **New → Blueprint** in Render, connect the GitHub repository, and review `render.yaml`.

Option B — **Manual Web Service**:
- **Root Directory**: `apps/api`
- **Runtime**: `Python 3`
- **Instances**: `1` (required for FastAPI `BackgroundTasks`)
- **Build Command**: `pip install -r requirements.txt`
- **Pre-Deploy Command**: `alembic upgrade head`
- **Start Command**: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
- **Health Check Path**: `/health`

### Required Backend Environment Variables (names only)
- `ENVIRONMENT=production`
- `DATABASE_URL` (Render Internal Database URL)
- `CORS_ORIGINS` (`https://<your-vercel-app>.vercel.app`, comma-separated if multiple)
- `TAVILY_API_KEY` (rotated key)
- `GROQ_API_KEY` (rotated key)
- `GROQ_MODEL=openai/gpt-oss-20b`
- `SEARCH_PROVIDER=tavily`
- `LLM_PROVIDER=groq`
- `DEMO_ACCESS_TOKEN` (optional shared token for demo protection)

> **Background-task limitation**: Agent runs execute in FastAPI `BackgroundTasks` inside a single instance. On restart, `app/main.py` automatically marks any previously active runs as `failed` (`"Interrupted by server restart."`) so they never stay stuck. This is suitable for a demo deployment, not a durable distributed queue.

---

## 3. Vercel Frontend

1. In Vercel, click **Add New → Project** and import the same GitHub repository.
2. Configure:
   - **Root Directory**: `apps/web`
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
3. Add environment variable:
   - `VITE_API_BASE_URL=https://<your-render-backend>.onrender.com` (no trailing slash)
4. Deploy. `apps/web/vercel.json` handles SPA rewrites so direct navigation and refresh work on:
   `/`, `/agent`, `/discovery`, `/leads`, `/decision-makers`, `/outreach`, `/evaluation`.
5. Copy the deployed Vercel URL back into Render's `CORS_ORIGINS` and redeploy the backend if needed.

---

## 4. Post-Deployment Verification Checklist

1. `GET https://<your-render-backend>.onrender.com/health` returns `{"status":"ok","database":"connected",...}`.
2. `GET https://<your-render-backend>.onrender.com/docs` loads Swagger UI.
3. Open every frontend route directly and refresh the browser (no 404s).
4. Start one bounded Master Agent run (`P01`, 1–2 accounts) and confirm timeline polling and PostgreSQL persistence.
5. Verify Decision Makers (`/decision-makers`) and Outreach Studio (`/outreach`) show strict verification labels, zero guessed emails, and **no Send button**.
