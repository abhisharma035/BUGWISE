"""Structured JSON request logging, sliding-window rate limiting, and metrics."""

import json
import logging
import threading
import time
import uuid
from collections import defaultdict, deque

from fastapi import Request
from fastapi.responses import JSONResponse
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import get_rate_limit_per_minute


access_logger = logging.getLogger("bugwise.access")


class MetricsRegistry:
    """Thread-safe in-memory Prometheus metrics collector."""

    def __init__(self):
        self._lock = threading.Lock()
        self.reset()

    def reset(self):
        with self._lock:
            self.start_time = time.time()
            self.requests_total = 0
            self.errors_total = 0
            self.rate_limited_total = 0
            self.by_method_status: dict[tuple[str, int], int] = defaultdict(int)
            self.duration_sum_seconds = 0.0
            self.duration_count = 0

    def record(self, method: str, status_code: int, duration_seconds: float):
        with self._lock:
            self.requests_total += 1
            if status_code >= 500:
                self.errors_total += 1
            if status_code == 429:
                self.rate_limited_total += 1
            self.by_method_status[(method, status_code)] += 1
            self.duration_sum_seconds += duration_seconds
            self.duration_count += 1

    def snapshot(self) -> dict:
        with self._lock:
            avg_ms = (
                round((self.duration_sum_seconds / self.duration_count) * 1000.0, 2)
                if self.duration_count
                else 0.0
            )
            return {
                "uptime_seconds": round(time.time() - self.start_time, 1),
                "requests_total": self.requests_total,
                "errors_total": self.errors_total,
                "rate_limited_total": self.rate_limited_total,
                "average_latency_ms": avg_ms,
                "status_breakdown": {
                    f"{method}_{code}": count
                    for (method, code), count in sorted(self.by_method_status.items())
                },
            }

    def render_prometheus(self) -> str:
        with self._lock:
            uptime = time.time() - self.start_time
            lines = [
                "# HELP bugwise_uptime_seconds Process uptime in seconds.",
                "# TYPE bugwise_uptime_seconds gauge",
                f"bugwise_uptime_seconds {uptime:.2f}",
                "# HELP bugwise_http_requests_total Total HTTP requests handled.",
                "# TYPE bugwise_http_requests_total counter",
                f"bugwise_http_requests_total {self.requests_total}",
                "# HELP bugwise_http_errors_total Total 5xx HTTP responses.",
                "# TYPE bugwise_http_errors_total counter",
                f"bugwise_http_errors_total {self.errors_total}",
                "# HELP bugwise_rate_limited_total Total 429 rate-limited responses.",
                "# TYPE bugwise_rate_limited_total counter",
                f"bugwise_rate_limited_total {self.rate_limited_total}",
                "# HELP bugwise_http_request_duration_seconds_sum Total request duration in seconds.",
                "# TYPE bugwise_http_request_duration_seconds_sum counter",
                f"bugwise_http_request_duration_seconds_sum {self.duration_sum_seconds:.6f}",
                "# HELP bugwise_http_request_duration_seconds_count Total timed requests.",
                "# TYPE bugwise_http_request_duration_seconds_count counter",
                f"bugwise_http_request_duration_seconds_count {self.duration_count}",
            ]
            for (method, code), count in sorted(self.by_method_status.items()):
                lines.append(
                    f'bugwise_http_requests_by_status_total{{method="{method}",status="{code}"}} {count}'
                )
            return "\n".join(lines) + "\n"


metrics_registry = MetricsRegistry()


class SlidingWindowRateLimiter:
    """In-memory per-IP sliding window (60 seconds) rate limiter."""

    def __init__(self):
        self._lock = threading.Lock()
        self._buckets: dict[str, deque[float]] = defaultdict(deque)

    def reset(self):
        with self._lock:
            self._buckets.clear()

    def check(self, client_key: str, limit: int, window_seconds: float = 60.0) -> tuple[bool, int]:
        if limit <= 0:
            return True, limit
        now = time.monotonic()
        cutoff = now - window_seconds
        with self._lock:
            bucket = self._buckets[client_key]
            while bucket and bucket[0] <= cutoff:
                bucket.popleft()
            if len(bucket) >= limit:
                return False, 0
            bucket.append(now)
            return True, max(0, limit - len(bucket))


rate_limiter = SlidingWindowRateLimiter()

RATE_LIMIT_EXEMPT_PATHS = {"/", "/health", "/metrics"}


class ObservabilityAndRateLimitMiddleware(BaseHTTPMiddleware):
    """Adds X-Request-ID, sliding-window rate limiting, metrics, and JSON logs."""

    async def dispatch(self, request: Request, call_next):
        request_id = request.headers.get("x-request-id") or str(uuid.uuid4())
        start = time.perf_counter()
        path = request.url.path
        method = request.method

        limit = get_rate_limit_per_minute()
        remaining = limit

        if limit > 0 and path not in RATE_LIMIT_EXEMPT_PATHS and method != "OPTIONS":
            client_ip = request.client.host if request.client else "unknown"
            allowed, remaining = rate_limiter.check(client_ip, limit)
            if not allowed:
                duration = time.perf_counter() - start
                metrics_registry.record(method, 429, duration)
                return JSONResponse(
                    status_code=429,
                    content={"detail": "Rate limit exceeded. Please try again shortly."},
                    headers={
                        "X-Request-ID": request_id,
                        "X-RateLimit-Limit": str(limit),
                        "X-RateLimit-Remaining": "0",
                        "Retry-After": "60",
                    },
                )

        response = await call_next(request)
        duration = time.perf_counter() - start
        metrics_registry.record(method, response.status_code, duration)

        response.headers["X-Request-ID"] = request_id
        if limit > 0:
            response.headers["X-RateLimit-Limit"] = str(limit)
            response.headers["X-RateLimit-Remaining"] = str(remaining)

        access_logger.info(
            json.dumps({
                "event": "http_request",
                "request_id": request_id,
                "method": method,
                "path": path,
                "status_code": response.status_code,
                "duration_ms": round(duration * 1000.0, 2),
            })
        )
        return response
