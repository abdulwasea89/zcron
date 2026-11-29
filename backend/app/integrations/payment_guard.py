"""Stop stand-in payment code from ever running on a live system.

Without a real Stripe key the integrations pretend every charge succeeds, which
is useful locally. In production that would give memberships and workspaces away.
"""

from __future__ import annotations

from fastapi import HTTPException

from app.core.config import settings


def require_stub_allowed() -> None:
    if not settings.payment_stubs_allowed:
        raise HTTPException(status_code=503, detail="This payment method is not available. Choose another way to pay.")
