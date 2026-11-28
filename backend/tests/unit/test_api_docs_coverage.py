"""API documentation may only get better.

Every endpoint should explain what it does: a docstring on the handler, or on
the service function it delegates to (the API reference generator uses either).
BASELINE is the number of endpoints still missing one. A new undocumented
endpoint fails this test; documenting old ones lets you lower BASELINE.
"""

from __future__ import annotations

import inspect

from fastapi.routing import APIRoute

from scripts.generate_api_docs import delegated_doc, mounted_routes

BASELINE = 271


def _undocumented() -> list[str]:
    missing = []
    for route in mounted_routes():
        if not isinstance(route._route, APIRoute) or not route.include_in_schema:
            continue
        if inspect.getdoc(route.endpoint) or delegated_doc(route.endpoint):
            continue
        for method in sorted(route.methods - {"HEAD", "OPTIONS"}):
            missing.append(f"{method} {route.path}")
    return missing


def test_no_new_undocumented_endpoints():
    missing = _undocumented()
    assert len(missing) <= BASELINE, (
        f"{len(missing)} endpoints have no description (allowed: {BASELINE}). "
        "Add a docstring to the new endpoint's handler. Undocumented now:\n  " + "\n  ".join(missing)
    )


def test_baseline_is_kept_tight():
    count = len(_undocumented())
    assert count >= BASELINE - 5, (
        f"Only {count} endpoints are undocumented now; lower BASELINE to {count} "
        "in tests/unit/test_api_docs_coverage.py so the gain can't be lost."
    )
