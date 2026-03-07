"""
Cache service — L1 in-process TTLCache (production-ready, no external dependencies).
Redis L2 is optional: if available locally it will be used, otherwise L1-only mode.
All Redis failures are silent — the app never crashes due to cache issues.
"""
import json
import logging
import threading
import hashlib

from cachetools import TTLCache

logger = logging.getLogger(__name__)
_lock = threading.Lock()

# ── L1: in-process memory (always available) ─────────────────────────────────
_L1 = {
    "home_feed":         TTLCache(maxsize=150, ttl=600),
    "deals":             TTLCache(maxsize=300, ttl=600),
    "events":            TTLCache(maxsize=300, ttl=600),
    "foodie_feed":       TTLCache(maxsize=150, ttl=600),
    "restaurant_detail": TTLCache(maxsize=200, ttl=1800),
    "recommendations":   TTLCache(maxsize=500, ttl=600),
    "smart_search":      TTLCache(maxsize=200, ttl=1800),
    "surprise_me":       TTLCache(maxsize=100, ttl=3600),
}

# ── L2: Redis (optional, falls back gracefully if unavailable) ───────────────
_redis = None  # None = not yet attempted; False = unavailable
_REDIS_TTL = {
    "home_feed": 1800, "deals": 1800, "events": 1800, "foodie_feed": 1800,
    "restaurant_detail": 3600, "recommendations": 900,
    "smart_search": 1800, "surprise_me": 3600,
}


def _get_redis():
    """Lazy Redis connection — returns False if unavailable (never raises)."""
    global _redis
    if _redis is not None:
        return _redis
    try:
        import redis as redis_lib
        r = redis_lib.Redis(
            host="127.0.0.1", port=6379, db=0,
            decode_responses=True,
            socket_connect_timeout=1,
            socket_timeout=1,
        )
        r.ping()
        _redis = r
        logger.info("Redis L2 cache connected (optional enhancement)")
    except Exception:
        _redis = False  # mark as unavailable — don't retry on every call
        logger.info("Redis not available — using L1-only cache (this is fine for deployment)")
    return _redis


# ── Key helpers ───────────────────────────────────────────────────────────────
def _city_slug(location: str) -> str:
    return location.lower().strip().replace(" ", "_").replace(",", "").replace(".", "")[:40]


def cache_key(store: str, location: str, extra: dict = None) -> str:
    slug = _city_slug(location)
    if extra:
        h = hashlib.md5(json.dumps(extra, sort_keys=True).encode()).hexdigest()[:8]
        return f"{store}:{slug}:{h}"
    return f"{store}:{slug}"


def _rk(store: str, key: str) -> str:
    return f"fq:{store}:{key}"


# ── Public API ────────────────────────────────────────────────────────────────
def get(store: str, key: str):
    # L1 hit
    with _lock:
        s = _L1.get(store)
        if s and key in s:
            return s[key]

    # L2 (Redis) — completely optional
    r = _get_redis()
    if r:
        try:
            raw = r.get(_rk(store, key))
            if raw:
                value = json.loads(raw)
                with _lock:
                    s = _L1.get(store)
                    if s is not None:
                        s[key] = value
                return value
        except Exception:
            pass  # Redis error — treat as miss

    return None


def set(store: str, key: str, value):
    # Always write to L1
    with _lock:
        s = _L1.get(store)
        if s is not None:
            s[key] = value

    # Optionally write to Redis L2
    r = _get_redis()
    if r:
        try:
            r.setex(_rk(store, key), _REDIS_TTL.get(store, 600), json.dumps(value))
        except Exception:
            pass  # Redis write failure is silent


def invalidate(store: str, key: str):
    with _lock:
        s = _L1.get(store)
        if s and key in s:
            del s[key]
    r = _get_redis()
    if r:
        try:
            r.delete(_rk(store, key))
        except Exception:
            pass


def stats() -> dict:
    redis_status = "connected" if _get_redis() else "unavailable (L1-only mode)"
    return {
        "l1": {name: {"size": len(s), "maxsize": s.maxsize, "ttl": s.ttl} for name, s in _L1.items()},
        "l2_redis": redis_status,
        "mode": "L1+L2" if _get_redis() else "L1-only",
    }
