from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routers import router
from app.routers.agent import router as agent_router
from app.routers.classification import router as classification_router
from app.routers.phase6 import router as phase6_router


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Phase 4 backend for AssessHub Intelligence. "
        "Provides PostgreSQL persistence, public-source discovery, strict evidence eligibility, "
        "deterministic workbook rules, Groq intent reasoning, and T01-T12 benchmark evaluation."
    ),
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(router)
app.include_router(classification_router)
app.include_router(agent_router)
app.include_router(phase6_router)
