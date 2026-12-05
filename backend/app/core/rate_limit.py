"""
In-memory sliding-window rate limiter and trusted client-IP extraction.

LIMITATION (Demo):
- Counters are stored in process memory and will reset when the server
  restarts or across multiple worker processes. For multi-instance
  production scale, back this with Redis.
"""

from collections import deque
import os
import threading
import time
from typing import Deque, Dict
from fastapi import Request
from app.core.config import settings


def extract_client_ip(request: Request) -> str:
    """
    Determine client IP safely without trusting client-spoofed X-Forwarded-For.

    - In local/non-production environments, always ignore X-Forwarded-For and
      use the direct socket peer (`request.client.host`).
    - In production (e.g. behind Render's edge proxy), Render appends the real
      connecting peer IP at the RIGHTMOST position of X-Forwarded-For. Using
      the rightmost entry prevents clients from spoofing the leftmost value.
      (Note: requests proxied through Vercel rewrites will resolve to Vercel's
      egress IP; pair IP limiting with per-order_code limiting.)
    """
    is_prod = (
        (settings.ENV or "").strip().lower() == "production"
        or bool(os.getenv("RENDER"))
    )
    if is_prod:
        xff = request.headers.get("x-forwarded-for")
        if xff:
            parts = [p.strip() for p in xff.split(",") if p.strip()]
            if parts:
                return parts[-1]

    if request.client and request.client.host:
        return request.client.host
    return "unknown"


class SlidingWindowRateLimiter:
    """
    Thread-safe in-memory sliding-window rate limiter with automatic cleanup
    of expired timestamps and stale keys.
    """

    def __init__(self, max_attempts: int, window_seconds: int) -> None:
        self.max_attempts = max_attempts
        self.window_seconds = window_seconds
        self._buckets: Dict[str, Deque[float]] = {}
        self._lock = threading.Lock()
        self._ops_since_sweep = 0

    def _prune_key(self, key: str, cutoff: float) -> Deque[float] | None:
        q = self._buckets.get(key)
        if not q:
            return None
        while q and q[0] <= cutoff:
            q.popleft()
        if not q:
            self._buckets.pop(key, None)
            return None
        return q

    def _sweep_expired(self, cutoff: float) -> None:
        stale_keys = []
        for k, q in self._buckets.items():
            while q and q[0] <= cutoff:
                q.popleft()
            if not q:
                stale_keys.append(k)
        for k in stale_keys:
            self._buckets.pop(k, None)

    def is_limited(self, key: str, now: float | None = None) -> bool:
        ts = now if now is not None else time.monotonic()
        cutoff = ts - self.window_seconds
        with self._lock:
            q = self._prune_key(key, cutoff)
            return bool(q and len(q) >= self.max_attempts)

    def hit(self, key: str, now: float | None = None) -> bool:
        """
        Record an attempt. Returns True if allowed, False if rate-limited.
        """
        ts = now if now is not None else time.monotonic()
        cutoff = ts - self.window_seconds
        with self._lock:
            self._ops_since_sweep += 1
            if self._ops_since_sweep >= 100 or len(self._buckets) > 1000:
                self._sweep_expired(cutoff)
                self._ops_since_sweep = 0

            q = self._prune_key(key, cutoff)
            if q is not None and len(q) >= self.max_attempts:
                return False

            if q is None:
                q = deque()
                self._buckets[key] = q
            q.append(ts)
            return True

    def clear(self) -> None:
        with self._lock:
            self._buckets.clear()


# Shared limiters for guest order lookup (configured via Settings)
lookup_ip_limiter = SlidingWindowRateLimiter(
    max_attempts=settings.ORDER_LOOKUP_IP_MAX_ATTEMPTS,
    window_seconds=settings.ORDER_LOOKUP_IP_WINDOW_SECONDS,
)
lookup_order_fail_limiter = SlidingWindowRateLimiter(
    max_attempts=settings.ORDER_LOOKUP_ORDER_FAIL_MAX_ATTEMPTS,
    window_seconds=settings.ORDER_LOOKUP_ORDER_FAIL_WINDOW_SECONDS,
)
