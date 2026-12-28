from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.core.config import settings
from app.routers import router


app = FastAPI(
    title=settings.app_name,
    version=settings.app_version,
    description=(
        "Phase 2 backend foundation for AssessHub Intelligence. "
        "Provides persistent PostgreSQL models, workbook seeding, deterministic deduplication, "
        "and REST endpoints. Live AI research and enrichment are deferred to Phase 3."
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
