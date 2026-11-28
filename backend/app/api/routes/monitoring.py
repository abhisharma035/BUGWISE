"""Live drift monitoring and model health API routes."""

from fastapi import APIRouter, HTTPException, Request

from app.services.monitoring_service import MonitoringService


router = APIRouter(
    prefix="/api/v1/monitoring",
    tags=["Monitoring & Drift"],
)


@router.get("/drift")
async def get_live_drift_report(request: Request):
    """Return live priority drift (PSI), human override rates, OOV rate, and retraining status."""

    database = getattr(request.app.state, "db", None)
    if database is None:
        raise HTTPException(status_code=503, detail="Database is unavailable.")

    loader = getattr(request.app.state, "model_loader", None)
    service = MonitoringService(database=database, model_loader=loader)
    return await service.get_drift_report()
