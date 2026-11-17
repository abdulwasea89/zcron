"""Verification codes & links: issue, verify, consume (Sections 4.3, 5.4, 5.8, 12).

Handles 6-digit email codes and opaque single-use URL tokens with expiry,
single-use, and resend rate limiting. Only hashes are stored.
"""

from __future__ import annotations

from datetime import timedelta

from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.config import settings
from app.core.constants import VerificationPurpose
from app.core.rate_limit import rate_limiter
from app.core.security import (
    generate_numeric_code,
    generate_url_token,
    hash_token,
    now_utc,
)
from app.models.verification import VerificationToken


class VerificationError(Exception):
    """Raised when a code/link is invalid, expired, or already used."""


# Guessing limit for short numeric codes: a 6-digit code has 10^6 values, so
# unlimited attempts make it guessable. After this many attempts in the window
# every outstanding code for that email+purpose is burned.
CODE_MAX_ATTEMPTS = 5
CODE_ATTEMPT_WINDOW_SECONDS = 15 * 60
_INVALID = "Invalid or expired code."


def _is_short_code(secret: str) -> bool:
    return secret.isdigit() and len(secret) <= 8


async def _burn_outstanding(session: AsyncSession, *, email: str, purpose: VerificationPurpose) -> None:
    rows = (await session.execute(select(VerificationToken).where(
        VerificationToken.email == email.lower(),
        VerificationToken.purpose == purpose,
        VerificationToken.consumed == False,  # noqa: E712
    ))).scalars().all()
    for row in rows:
        row.consumed = True
        row.consumed_at = now_utc()
        session.add(row)


async def issue_code(
    session: AsyncSession,
    *,
    email: str,
    purpose: VerificationPurpose,
    organization_id: str | None = None,
    user_id: str | None = None,
    expire_minutes: int | None = None,
) -> str:
    """Create a 6-digit code, store its hash, return the plaintext code."""

    # Resend rate limit (Section 4.3): max N per day per email+purpose.
    allowed, _ = await rate_limiter.hit(
        f"verif:{purpose.value}:{email}", settings.email_resend_max_per_day, 86400
    )
    if not allowed:
        raise VerificationError("Too many requests. Try again later.")

    code = generate_numeric_code(6)
    minutes = expire_minutes or settings.email_code_expire_minutes
    token = VerificationToken(
        purpose=purpose,
        email=email.lower(),
        organization_id=organization_id,
        user_id=user_id,
        code_hash=hash_token(code),
        expires_at=now_utc() + timedelta(minutes=minutes),
    )
    session.add(token)
    return code


async def issue_link_token(
    session: AsyncSession,
    *,
    email: str,
    purpose: VerificationPurpose,
    organization_id: str | None = None,
    user_id: str | None = None,
    expire_minutes: int | None = None,
) -> str:
    """Create an opaque single-use URL token; return the plaintext token."""

    raw = generate_url_token()
    minutes = expire_minutes or settings.magic_link_expire_minutes
    token = VerificationToken(
        purpose=purpose,
        email=email.lower(),
        organization_id=organization_id,
        user_id=user_id,
        code_hash=hash_token(raw),
        expires_at=now_utc() + timedelta(minutes=minutes),
    )
    session.add(token)
    return raw


async def verify_and_consume(
    session: AsyncSession,
    *,
    email: str,
    secret: str,
    purpose: VerificationPurpose,
    organization_id: str | None = None,
    user_id: str | None = None,
    unscoped_only: bool = False,
) -> VerificationToken:
    """Validate a code/token and mark it consumed. Raises on failure.

    ``user_id`` binds the code to the account it was issued for and
    ``unscoped_only`` refuses codes issued by a gym's signup flow, so a code
    from one flow can't be replayed in another.
    """

    secret = secret.strip()
    if _is_short_code(secret):
        allowed, _ = await rate_limiter.hit(
            f"verif-try:{purpose.value}:{email.lower()}", CODE_MAX_ATTEMPTS, CODE_ATTEMPT_WINDOW_SECONDS
        )
        if not allowed:
            await _burn_outstanding(session, email=email, purpose=purpose)
            raise VerificationError("Too many attempts. Request a new code.")

    secret_hash = hash_token(secret)
    stmt = select(VerificationToken).where(
        VerificationToken.email == email.lower(),
        VerificationToken.purpose == purpose,
        VerificationToken.code_hash == secret_hash,
        VerificationToken.consumed == False,  # noqa: E712
    )
    if organization_id is not None:
        stmt = stmt.where(VerificationToken.organization_id == organization_id)
    elif unscoped_only:
        stmt = stmt.where(VerificationToken.organization_id.is_(None))
    if user_id is not None:
        stmt = stmt.where(VerificationToken.user_id == user_id)

    token = (await session.execute(stmt.order_by(VerificationToken.created_at.desc()))).scalars().first()
    # One message for unknown and expired codes, so guesses learn nothing.
    if token is None or token.expires_at < now_utc():
        raise VerificationError(_INVALID)

    token.consumed = True
    token.consumed_at = now_utc()
    session.add(token)
    return token


async def has_recent_consumed(
    session: AsyncSession,
    *,
    email: str,
    purpose: VerificationPurpose,
    organization_id: str,
    within_minutes: int = 30,
) -> bool:
    """True if a code for this email/purpose/org was consumed recently.

    Used by steps that follow a verify-email step, to prove the caller
    actually completed it (Security Rule #6).
    """

    since = now_utc() - timedelta(minutes=within_minutes)
    row = (await session.execute(select(VerificationToken.id).where(
        VerificationToken.email == email.lower(),
        VerificationToken.purpose == purpose,
        VerificationToken.organization_id == organization_id,
        VerificationToken.consumed == True,  # noqa: E712
        VerificationToken.consumed_at >= since,
    ).limit(1))).first()
    return row is not None
