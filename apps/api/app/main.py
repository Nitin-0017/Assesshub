from contextlib import asynccontextmanager
from datetime import datetime, timezone
from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text
from app.core.config import settings
from app.core.database import SessionLocal
from app.models.agent import AgentRun
from app.routers import router
from app.routers.agent import router as agent_router
from app.routers.classification import router as classification_router
from app.routers.phase6 import router as phase6_router


_ACTIVE_AGENT_STATUSES = (
    "pending",
    "planning",
    "researching",
    "validating",
    "classifying",
    "aggregating",
)


def _recover_stale_agent_runs() -> None:
    """Mark agent runs interrupted by a previous server restart as failed."""
    try:
        with SessionLocal() as db:
            stale = (
                db.query(AgentRun)
                .filter(AgentRun.status.in_(_ACTIVE_AGENT_STATUSES))
                .all()
            )
            now = datetime.now(timezone.utc)
            for run in stale:
                run.status = "failed"
                run.completed_at = now
                run.current_account_id = None
                run.current_action = None
                run.stop_reason = "Interrupted by server restart."
            if stale:
                db.commit()
    except Exception:
        # Never block startup if schema is not migrated yet.
        pass


@asynccontextmanager
async def lifespan(_app: FastAPI):
    _recover_stale_agent_runs()
    yield


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    debug=not settings.is_production,
    lifespan=lifespan,
    description=(
        "Production-ready backend for AssessHub Intelligence. "
        "Provides PostgreSQL persistence, public-source discovery, strict evidence eligibility, "
        "deterministic workbook rules, Groq intent reasoning, decision-maker verification, "
        "and human-reviewed outreach drafts."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(Exception)
async def _unhandled_exception_handler(_request: Request, _exc: Exception):
    return JSONResponse(
        status_code=500,
        content={"detail": "Internal server error."},
    )


@app.get("/health", tags=["health"])
def root_health():
    db_status = "disconnected"
    try:
        with SessionLocal() as db:
            db.execute(text("SELECT 1"))
            db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return {
        "status": "ok" if db_status == "connected" else "degraded",
        "database": db_status,
        "service": settings.app_name,
        "version": settings.app_version,
    }


app.include_router(router)
app.include_router(classification_router)
app.include_router(agent_router)
app.include_router(phase6_router)
