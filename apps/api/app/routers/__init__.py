from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.repositories import (
    create_discovery_run,
    create_lead_with_dedupe,
    get_dashboard_summary,
    get_discovery_run,
    get_lead_by_identifier,
    list_accounts,
    list_discovery_runs,
    list_evaluation_fixtures,
    list_leads,
    list_leads_by_run,
    list_products,
    serialize_lead,
    serialize_run,
    serialize_run_logs,
    update_lead_status,
)
from app.schemas import (
    AccountOut,
    DashboardSummaryOut,
    DiscoveryLogEntry,
    DiscoveryRunCreate,
    DiscoveryRunOut,
    HealthResponse,
    LeadCreate,
    LeadOut,
    LeadStatusUpdate,
    PaginatedLeadsResponse,
    ProductOut,
    ProviderStatusOut,
    TestSignalClassifierInput,
    TestSignalFixtureOut,
)
from app.services.research.base_provider import ProviderConfigError
from app.services.research.discovery_engine import execute_discovery_run


router = APIRouter(prefix="/api")


@router.get("/health", response_model=HealthResponse, tags=["System"])
def health_check(db: Session = Depends(get_db)):
    try:
        db.execute(text("SELECT 1"))
        db_status = "connected"
    except Exception:
        db_status = "disconnected"
    return HealthResponse(
        status="ok" if db_status == "connected" else "degraded",
        database=db_status,
        service=settings.app_name,
        version=settings.app_version,
        phase="phase-3-ai-research-engine",
    )


@router.get("/accounts", response_model=list[AccountOut], tags=["Workspace"])
def get_accounts(db: Session = Depends(get_db)):
    return list_accounts(db)


@router.get("/products", response_model=list[ProductOut], tags=["Workspace"])
def get_products(db: Session = Depends(get_db)):
    return list_products(db)


@router.get("/dashboard/summary", response_model=DashboardSummaryOut, tags=["Dashboard"])
def get_summary(db: Session = Depends(get_db)):
    return get_dashboard_summary(db)


@router.get("/leads", response_model=PaginatedLeadsResponse, tags=["Leads"])
def get_leads(
    search: str | None = Query(default=None, max_length=200),
    intent: str | None = Query(default=None, max_length=40),
    lead_status: str | None = Query(default=None, alias="status", max_length=40),
    sort_by: str = Query(
        default="created_at",
        pattern="^(company_name|intent_label|status|published_date|updated_at|created_at)$",
    ),
    sort_dir: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    items, total, total_pages = list_leads(
        db,
        search=search,
        intent=intent,
        status=lead_status,
        sort_by=sort_by,
        sort_dir=sort_dir,
        page=page,
        page_size=page_size,
    )
    return PaginatedLeadsResponse(
        items=[serialize_lead(i) for i in items],
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post(
    "/leads",
    response_model=LeadOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Leads"],
)
def create_lead(payload: LeadCreate, db: Session = Depends(get_db)):
    lead, created = create_lead_with_dedupe(db, payload)
    if not created:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail={
                "message": "Duplicate lead skipped by deterministic event fingerprint.",
                "existing_lead_id": lead.lead_id,
                "event_fingerprint": lead.event_fingerprint,
            },
        )
    return serialize_lead(lead)


@router.get("/leads/{lead_id}", response_model=LeadOut, tags=["Leads"])
def get_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    return serialize_lead(lead)


@router.patch("/leads/{lead_id}/status", response_model=LeadOut, tags=["Leads"])
def patch_lead_status(lead_id: str, payload: LeadStatusUpdate, db: Session = Depends(get_db)):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    updated = update_lead_status(db, lead, payload.status)
    return serialize_lead(updated)


@router.get("/discovery/providers/status", response_model=ProviderStatusOut, tags=["Discovery"])
def get_providers_status():
    ready = settings.search_configured and settings.llm_configured
    if ready:
        msg = "Search and LLM providers are configured for live discovery."
    else:
        missing = []
        if not settings.search_configured:
            missing.append("SEARCH_API_KEY")
        if not settings.llm_configured:
            missing.append("LLM_API_KEY")
        msg = f"Missing required credentials: {', '.join(missing)}. Live discovery is unavailable."

    return ProviderStatusOut(
        search_provider=settings.search_provider,
        search_configured=settings.search_configured,
        llm_provider=settings.llm_provider,
        llm_model=settings.llm_model,
        llm_configured=settings.llm_configured,
        max_results_per_query=settings.max_results_per_query,
        ready_for_live_research=ready,
        message=msg,
    )


@router.get("/discovery/runs", response_model=list[DiscoveryRunOut], tags=["Discovery"])
def get_discovery_runs(limit: int = Query(default=20, ge=1, le=100), db: Session = Depends(get_db)):
    return [serialize_run(r) for r in list_discovery_runs(db, limit=limit)]


@router.post(
    "/discovery/runs",
    response_model=DiscoveryRunOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Discovery"],
)
def post_discovery_run(payload: DiscoveryRunCreate, db: Session = Depends(get_db)):
    run = create_discovery_run(db, product_id=payload.product_id, note=payload.note)
    try:
        completed = execute_discovery_run(db, run, account_ids=payload.account_ids)
    except ProviderConfigError as exc:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail={
                "message": str(exc),
                "run_id": run.id,
                "status": "failed",
            },
        ) from exc
    return serialize_run(completed)


@router.get("/discovery/runs/{run_id}", response_model=DiscoveryRunOut, tags=["Discovery"])
def get_discovery_run_detail(run_id: int, db: Session = Depends(get_db)):
    run = get_discovery_run(db, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discovery run not found")
    return serialize_run(run)


@router.get("/discovery/runs/{run_id}/results", response_model=list[LeadOut], tags=["Discovery"])
def get_discovery_run_results(run_id: int, db: Session = Depends(get_db)):
    run = get_discovery_run(db, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discovery run not found")
    return [serialize_lead(l) for l in list_leads_by_run(db, run_id)]


@router.get(
    "/discovery/runs/{run_id}/logs",
    response_model=list[DiscoveryLogEntry],
    tags=["Discovery"],
)
def get_discovery_run_logs(run_id: int, db: Session = Depends(get_db)):
    run = get_discovery_run(db, run_id)
    if run is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Discovery run not found")
    return serialize_run_logs(run)


@router.get("/evaluation/fixtures", response_model=list[TestSignalFixtureOut], tags=["Evaluation"])
def get_evaluation_fixtures(db: Session = Depends(get_db)):
    return list_evaluation_fixtures(db)


@router.get(
    "/evaluation/fixtures/inputs",
    response_model=list[TestSignalClassifierInput],
    tags=["Evaluation"],
)
def get_evaluation_fixture_inputs(db: Session = Depends(get_db)):
    """Classifier-safe endpoint omitting expected_label and expected_reason."""
    return list_evaluation_fixtures(db)
