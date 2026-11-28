"""Error tracking (Sentry) for the API and the Celery worker/scheduler.

Off unless SENTRY_DSN is set, so local development and tests send nothing.

Privacy: reports carry the exception, stack trace, route and release only.
Request bodies (passwords, member data), headers (bearer tokens), cookies,
query strings (reset / magic-link tokens), client IPs, local variables and
task arguments are never sent. ``_scrub`` enforces this on every event even if
an integration adds such data, so a future SDK default can't quietly leak it.
"""

from __future__ import annotations

import os
from typing import Any
from urllib.parse import urlsplit, urlunsplit

from app.core.config import settings

_ALLOWED_REQUEST_KEYS = {"method", "url"}


def _strip_query(url: Any) -> Any:
    if not isinstance(url, str):
        return url
    parts = urlsplit(url)
    return urlunsplit((parts.scheme, parts.netloc, parts.path, "", ""))


def _scrub(event: dict[str, Any], _hint: dict[str, Any] | None = None) -> dict[str, Any]:
    request = event.get("request")
    if isinstance(request, dict):
        kept = {k: v for k, v in request.items() if k in _ALLOWED_REQUEST_KEYS}
        if "url" in kept:
            kept["url"] = _strip_query(kept["url"])
        event["request"] = kept
    # Keep the user id (an opaque UUID) for "how many people hit this", nothing else.
    user = event.get("user")
    if isinstance(user, dict):
        event["user"] = {"id": user["id"]} if user.get("id") else {}
    # Celery task arguments can contain member data.
    for key in ("args", "kwargs"):
        event.get("extra", {}).pop(key, None)
    for crumb in (event.get("breadcrumbs") or {}).get("values", []) or []:
        _scrub_breadcrumb(crumb)
    return event


def _scrub_breadcrumb(crumb: dict[str, Any], _hint: dict[str, Any] | None = None) -> dict[str, Any]:
    data = crumb.get("data")
    if isinstance(data, dict):
        if "url" in data:
            data["url"] = _strip_query(data["url"])
        for key in ("http.query", "http.fragment", "db.params", "body", "headers"):
            data.pop(key, None)
    return crumb


def init_error_tracking(component: str, **overrides: Any) -> bool:
    """Start Sentry for ``component`` ("api", "celery"). Returns True if enabled.

    ``overrides`` go straight to ``sentry_sdk.init`` (tests pass a capturing transport).
    """

    dsn = (overrides.pop("dsn", None) or os.getenv("SENTRY_DSN", "")).strip()
    if not dsn:
        return False

    import sentry_sdk

    options: dict[str, Any] = {
        "dsn": dsn,
        "environment": os.getenv("SENTRY_ENVIRONMENT") or settings.app_env,
        "release": os.getenv("SENTRY_RELEASE") or None,
        "server_name": component,
        "traces_sample_rate": float(os.getenv("SENTRY_TRACES_SAMPLE_RATE", "0.1")),
        # Collect nothing about the request or user beyond what the stack trace needs.
        "data_collection": {
            "user_info": False,
            "cookies": {"mode": "off"},
            "http_headers": {"request": {"mode": "off"}},
            "http_bodies": [],
            "url_query_params": {"mode": "off"},
            "graphql": {"document": False, "variables": False},
            "gen_ai": {"inputs": False, "outputs": False},
            "database_query_data": False,
            "queues": False,
            "stack_frame_variables": False,
        },
        "max_request_body_size": "never",
        "before_send": _scrub,
        "before_send_transaction": _scrub,
        "before_breadcrumb": _scrub_breadcrumb,
    }
    sentry_sdk.init(**{**options, **overrides})
    sentry_sdk.set_tag("component", component)
    return True
