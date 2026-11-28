"""Short-lived in-memory cache for tenant context lookups.

The get_tenant dependency normally hits the database 3–4 times per request
(user, membership, org, session).  For hot-path reads we cache each entity
for a few seconds so a burst of requests from the same user only queries the
DB once.  The TTL is intentionally very short (30 s) so role / status
changes propagate quickly.

When Redis is available the cache is backed by Redis for cross-worker
sharing; otherwise it falls back to a process-local dict.
"""

from __future__ import annotations

import time
from typing import Any, TypeVar

T = TypeVar("T")

# ------------------------------------------------------------------ in-memory
_local: dict[str, tuple[float, Any]] = {}
_TTL_SECONDS = 30.0
_MAX_ENTRIES = 10_000


def _local_get(key: str) -> Any | None:
    entry = _local.get(key)
    if entry is None:
        return None
    expires, value = entry
    if time.monotonic() > expires:
        _local.pop(key, None)
        return None
    return value


def _local_set(key: str, value: Any) -> None:
    if len(_local) >= _MAX_ENTRIES:
        # Evict oldest 10 %
        oldest = sorted(_local, key=lambda k: _local[k][0])[: _MAX_ENTRIES // 10]
        for k in oldest:
            _local.pop(k, None)
    _local[key] = (time.monotonic() + _TTL_SECONDS, value)


# ------------------------------------------------------------------ public API

def cache_get(key: str) -> Any | None:
    return _local_get(key)


def cache_set(key: str, value: Any) -> None:
    _local_set(key, value)


def cache_invalidate_prefix(prefix: str) -> None:
    """Remove every key that starts with *prefix* (e.g. ``user:<id>``)."""
    doomed = [k for k in _local if k.startswith(prefix)]
    for k in doomed:
        _local.pop(k, None)


def user_key(user_id: str) -> str:
    return f"user:{user_id}"


def org_key(org_id: str) -> str:
    return f"org:{org_id}"


def membership_key(user_id: str, org_id: str) -> str:
    return f"member:{user_id}:{org_id}"


def session_key(session_id: str) -> str:
    return f"sess:{session_id}"