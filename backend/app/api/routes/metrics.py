"""Prometheus metrics and JSON telemetry endpoints."""

from fastapi import APIRouter
from fastapi.responses import PlainTextResponse

from app.core.middleware import metrics_registry


router = APIRouter(tags=["Observability & Metrics"])


@router.get("/metrics", response_class=PlainTextResponse)
async def prometheus_metrics():
    """Prometheus-compatible text exposition metrics."""
    return PlainTextResponse(
        content=metrics_registry.render_prometheus(),
        media_type="text/plain; version=0.0.4; charset=utf-8",
    )


@router.get("/api/v1/metrics/summary")
async def metrics_summary():
    """JSON telemetry summary for UI dashboards."""
    return metrics_registry.snapshot()
