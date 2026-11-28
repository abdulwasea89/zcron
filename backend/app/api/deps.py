"""FastAPI dependencies: DB session, auth, tenant isolation, capabilities.

This module enforces Security Rule #1 (tenant isolation): the JWT is scoped to
one ``organization_id`` and the ``X-Organization-Id`` header must match it.
"""

from __future__ import annotations


from fastapi import Depends, Header, HTTPException, Request, status
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.constants import MemberStatus, Role, SaasStatus
from app.core.permissions import Capability, role_has
from app.core.security import ACCESS, safe_decode
from app.core.tenancy import ORG_HEADER, TenantContext
from app.db.session import get_session
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.session import AuthSession
from app.models.user import User

# Re-export so routers can `from app.api.deps import get_session`.
__all__ = [
    "get_session",
    "get_current_user",
    "get_tenant",
    "require_capability",
    "require_role",
    "require_writable_org",
    "get_client_ip",
]


def get_client_ip(request: Request) -> str:
    """The caller's IP, for rate limits and audit logs.

    X-Forwarded-For is a list each proxy appends to, and its first entries come
    from the client, who can write anything there to dodge per-IP limits or
    forge audit records. Only the entries added by our own proxies are trusted:
    read the one ``trusted_proxy_hops`` from the right.
    """

    from app.core.config import settings

    fwd = request.headers.get("x-forwarded-for")
    hops = max(1, settings.trusted_proxy_hops)
    if fwd:
        parts = [p.strip() for p in fwd.split(",") if p.strip()]
        if parts:
            return parts[-hops] if len(parts) >= hops else parts[0]
    return request.client.host if request.client else "unknown"


def _bearer_token(authorization: str | None) -> str:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Not authenticated",
            headers={"WWW-Authenticate": "Bearer"},
        )
    return authorization.split(" ", 1)[1].strip()


async def get_current_user(
    authorization: str | None = Header(default=None),
    session: AsyncSession = Depends(get_session),
) -> User:
    """Resolve the User from a valid access token. Does NOT scope to an org."""

    token = _bearer_token(authorization)
    payload = safe_decode(token)
    if not payload or payload.get("type") != ACCESS:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user_id = payload.get("sub")
    user = await session.get(User, user_id) if user_id else None
    if not user or not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    session_id = payload.get("session_id")
    if session_id:
        auth_session = await session.get(AuthSession, session_id)
        if auth_session is None or auth_session.revoked:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session revoked")
    return user


_ALLOWED_DURING_SETUP = {
    "/api/v1/organizations/me",
    "/api/v1/auth/me/profile",
    "/api/v1/organizations/onboarding/checkout",
    "/api/v1/organizations/onboarding/confirm",
}

_ALLOWED_FOR_MFA_SETUP = {
    "/api/v1/auth/me",
    "/api/v1/auth/me/profile",
    "/api/v1/auth/mfa",
    "/api/v1/organizations/me",
}


def _check_path_rules(request: Request, org: Organization, mfa_enabled: bool) -> None:
    """Check onboarding and MFA requirements for the current path."""
    if org is not None and not org.onboarding_complete:
        if request.url.path not in _ALLOWED_DURING_SETUP:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Complete workspace setup before using this workspace.",
            )

    if org is not None and org.mfa_required and not mfa_enabled:
        if request.url.path not in _ALLOWED_FOR_MFA_SETUP:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Enable multi-factor authentication to access this organization.",
            )


async def get_tenant(
    request: Request,
    authorization: str | None = Header(default=None),
    x_organization_id: str | None = Header(default=None, alias=ORG_HEADER),
    session: AsyncSession = Depends(get_session),
) -> TenantContext:
    """Resolve and enforce tenant scope: JWT org == header org, live membership."""

    token = _bearer_token(authorization)
    payload = safe_decode(token)
    if not payload or payload.get("type") != ACCESS:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")

    user_id = payload.get("sub")
    org_id = payload.get("org_id")
    role = payload.get("role")
    if not user_id or not org_id or not role:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Token missing scope")

    # Header must match JWT org. Missing header is allowed only if it equals JWT.
    if x_organization_id is not None and x_organization_id != org_id:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Organization mismatch",
        )

    # One round trip loads everything the check needs: the user, their
    # membership in this org, the org and (when the token has one) the login
    # session. It is never cached, so a revoked session, a ban, a deactivated
    # account or a role change applies on the very next request.
    session_id = payload.get("session_id")
    stmt = (
        select(User, OrganizationMember, Organization)
        .join(
            OrganizationMember,
            (OrganizationMember.user_id == User.id) & (OrganizationMember.organization_id == org_id),
        )
        .join(Organization, Organization.id == OrganizationMember.organization_id)
        .where(User.id == user_id)
    )
    if session_id:
        stmt = stmt.add_columns(AuthSession).outerjoin(AuthSession, AuthSession.id == session_id)
    row = (await session.execute(stmt)).first()
    if row is None:
        # Either the user is gone or has no membership here; both are a 403
        # once the token itself is valid, but a missing user is a 401.
        if await session.get(User, user_id) is None:
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No access to organization")

    user, membership, org = row[0], row[1], row[2]
    if not user.is_active:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid token")
    if membership.banned or membership.member_status == MemberStatus.BANNED:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="No access to organization")
    if session_id:
        auth_session = row[3]
        if (auth_session is None or auth_session.revoked or auth_session.user_id != user_id
                or auth_session.organization_id != org_id):
            raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Session revoked")

    _check_path_rules(request, org, user.mfa_enabled)

    try:
        Role(role)
        # Role changes must take effect before existing access tokens expire.
        role_enum = Role(membership.role)
    except ValueError:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Invalid role")

    context = TenantContext(user_id=user_id, org_id=org_id, role=role_enum)
    request.state.tenant = context
    return context


def require_role(*roles: Role):
    """Dependency factory: require the tenant's role to be one of ``roles``."""

    async def _dep(ctx: TenantContext = Depends(get_tenant)) -> TenantContext:
        if ctx.role not in roles:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Insufficient role")
        return ctx

    return _dep


def require_capability(capability: Capability):
    """Dependency factory: require the tenant's role to hold ``capability``.

    Industry-aware: the check runs against the org's industry overrides, so
    office/academy verticals unlock their own capabilities while gym behavior
    stays exactly the base matrix.
    """

    async def _dep(
        ctx: TenantContext = Depends(get_tenant),
        org: Organization = Depends(get_org),
    ) -> TenantContext:
        if not role_has(ctx.role, capability, industry=org.industry):
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="This action is not permitted for your role.",
            )
        return ctx

    return _dep


async def get_org(
    ctx: TenantContext = Depends(get_tenant),
    session: AsyncSession = Depends(get_session),
) -> Organization:
    org = await session.get(Organization, ctx.org_id)
    if org is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Organization not found")
    return org


# States in which the org is read-only or fully locked for SaaS-billing reasons
# (Section 3.5): no plan edits, no new signups, no payroll runs.
_NON_WRITABLE_SAAS = {SaasStatus.READ_ONLY, SaasStatus.SUSPENDED, SaasStatus.CANCELLED, SaasStatus.ARCHIVED}


async def require_writable_org(
    org: Organization = Depends(get_org),
) -> Organization:
    """Block admin writes when the org's SaaS subscription is delinquent.

    On failed SaaS payment the org enters read-only at grace-end and is fully
    suspended later (Section 3.5). In those states the platform must reject
    mutating admin operations (plan edits, payroll runs, cash logging, staff
    changes) while still allowing reads.
    """

    if org.saas_status in _NON_WRITABLE_SAAS:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Your gym's subscription is past due; the account is read-only. "
                   "Update billing to restore write access.",
        )
    return org