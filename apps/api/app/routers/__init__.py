from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import text
from sqlalchemy.orm import Session
from app.core.config import settings
from app.core.database import get_db
from app.repositories import (
    create_discovery_run,
    create_lead_with_dedupe,
    get_dashboard_summary,
    get_lead_by_identifier,
    list_accounts,
    list_discovery_runs,
    list_evaluation_fixtures,
    list_leads,
    list_products,
    update_lead_status,
)
from app.schemas import (
    AccountOut,
    DashboardSummaryOut,
    DiscoveryRunCreate,
    DiscoveryRunOut,
    HealthResponse,
    LeadCreate,
    LeadOut,
    LeadStatusUpdate,
    PaginatedLeadsResponse,
    ProductOut,
    TestSignalClassifierInput,
    TestSignalFixtureOut,
)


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
        phase="phase-2-backend-foundation",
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
        items=items,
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
    return lead


@router.get("/leads/{lead_id}", response_model=LeadOut, tags=["Leads"])
def get_lead(lead_id: str, db: Session = Depends(get_db)):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    return lead


@router.patch("/leads/{lead_id}/status", response_model=LeadOut, tags=["Leads"])
def patch_lead_status(lead_id: str, payload: LeadStatusUpdate, db: Session = Depends(get_db)):
    lead = get_lead_by_identifier(db, lead_id)
    if lead is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Lead not found")
    return update_lead_status(db, lead, payload.status)


@router.get("/discovery/runs", response_model=list[DiscoveryRunOut], tags=["Discovery"])
def get_discovery_runs(limit: int = Query(default=20, ge=1, le=100), db: Session = Depends(get_db)):
    return list_discovery_runs(db, limit=limit)


@router.post(
    "/discovery/runs",
    response_model=DiscoveryRunOut,
    status_code=status.HTTP_201_CREATED,
    tags=["Discovery"],
)
def post_discovery_run(payload: DiscoveryRunCreate, db: Session = Depends(get_db)):
    return create_discovery_run(db, product_id=payload.product_id, note=payload.note)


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
