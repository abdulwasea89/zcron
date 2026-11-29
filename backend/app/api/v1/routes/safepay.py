"""Safepay: owner setup, member checkout and the per-gym webhook."""

from __future__ import annotations

from typing import Literal

from fastapi import APIRouter, Depends, Header, HTTPException, Request
from pydantic import BaseModel, Field
from sqlalchemy.ext.asyncio import AsyncSession

from app.api.deps import get_org, get_session, get_tenant, require_capability, require_role, require_writable_org
from app.core.constants import Role, SaasTier
from app.core.permissions import Capability
from app.core.tenancy import TenantContext
from app.api.deps import get_client_ip
from app.models.organization import Organization
from app.services import memberships_service as members
from app.services import safepay_service

settings_router = APIRouter()
member_router = APIRouter()
webhook_router = APIRouter()
billing_router = APIRouter()
_MAX_WEBHOOK_BYTES = 64 * 1024


class SafepayCredentials(BaseModel):
    environment: Literal["sandbox", "production"]
    public_key: str = Field(min_length=8, max_length=200, pattern=r"^\S+$")
    # Omit either secret to keep the saved one (the secret key is required the first time).
    secret_key: str | None = Field(default=None, min_length=8, max_length=500, pattern=r"^\S+$")
    webhook_secret: str | None = Field(default=None, min_length=8, max_length=500, pattern=r"^\S+$")


class SafepayCheckoutIn(BaseModel):
    plan_id: str
    return_to: Literal["web", "mobile"] = "web"


class SafepaySignupIn(SafepayCheckoutIn):
    promo_code: str | None = Field(default=None, max_length=64)


class SafepayConfirmIn(BaseModel):
    payment_id: str


class SafepayRenewalIn(BaseModel):
    tier: SaasTier


class SafepayRenewalConfirmIn(BaseModel):
    reference: str = Field(min_length=8, max_length=255)


@billing_router.get("")
async def workspace_safepay_billing(
    ctx: TenantContext = Depends(require_role(Role.OWNER)),
    org: Organization = Depends(get_org),
    session: AsyncSession = Depends(get_session),
):
    """Whether this workspace pays monthly through Safepay, whether the next month can be paid now, and the prices."""

    return await safepay_service.workspace_billing(session, org)


# Deliberately not behind require_writable_org: paying is how a read-only workspace recovers.
@billing_router.post("/checkout")
async def start_workspace_renewal(
    data: SafepayRenewalIn,
    ctx: TenantContext = Depends(require_role(Role.OWNER)),
    org: Organization = Depends(get_org),
    session: AsyncSession = Depends(get_session),
):
    """Pay the next month of the workspace subscription. Redirect the owner to `checkout_url`."""

    return await safepay_service.start_saas_renewal(session, org=org, tier=data.tier)


@billing_router.post("/confirm")
async def confirm_workspace_renewal(
    data: SafepayRenewalConfirmIn,
    ctx: TenantContext = Depends(require_role(Role.OWNER)),
    session: AsyncSession = Depends(get_session),
):
    """Ask Safepay whether the renewal was paid; the month is added only then."""

    await safepay_service.confirm_saas_checkout(session, org_id=ctx.org_id, reference=data.reference.split("?")[0])
    return {"status": "paid"}


def _member_only(ctx: TenantContext) -> None:
    if ctx.role != Role.MEMBER:
        raise HTTPException(status_code=403, detail="Member access required.")


@settings_router.get("")
async def safepay_status(
    ctx: TenantContext = Depends(require_capability(Capability.MANAGE_SETTINGS)),
    session: AsyncSession = Depends(get_session),
):
    """Whether the gym's Safepay account is connected, and the webhook URL to register in Safepay. Never returns secrets."""

    return safepay_service.describe(await safepay_service.get_account(session, ctx.org_id))


@settings_router.put("", dependencies=[Depends(require_writable_org)])
async def connect_safepay(
    data: SafepayCredentials,
    ctx: TenantContext = Depends(require_capability(Capability.MANAGE_SETTINGS)),
    session: AsyncSession = Depends(get_session),
):
    """Save the gym's Safepay keys (encrypted) after checking them with Safepay. Owner only.

    The webhook secret can be added later: Safepay only shows it after the
    webhook URL returned here has been registered.
    """

    account = await safepay_service.connect(session, org_id=ctx.org_id, actor_id=ctx.user_id, **data.model_dump())
    return safepay_service.describe(account)


@settings_router.delete("")
async def disable_safepay(
    ctx: TenantContext = Depends(require_capability(Capability.MANAGE_SETTINGS)),
    session: AsyncSession = Depends(get_session),
):
    """Stop offering Safepay to members. Keys are kept so earlier payments can still be refunded."""

    return safepay_service.describe(await safepay_service.disable(session, org_id=ctx.org_id, actor_id=ctx.user_id))


@member_router.post("/me/renewal/safepay-checkout", dependencies=[Depends(require_writable_org)])
async def start_safepay_checkout(
    data: SafepayCheckoutIn,
    ctx: TenantContext = Depends(get_tenant),
    session: AsyncSession = Depends(get_session),
):
    """Start paying for the next membership term on the gym's Safepay account. Redirect the member to `checkout_url`."""

    _member_only(ctx)
    return await safepay_service.start_renewal_checkout(
        session, org_id=ctx.org_id, user_id=ctx.user_id, plan_id=data.plan_id, return_to=data.return_to,
    )


# ------------------------------------------- signup before logging in (mobile)
class SafepayPublicCheckoutIn(BaseModel):
    org_code: str = Field(max_length=64)
    signup_token: str
    plan_id: str
    promo_code: str | None = Field(default=None, max_length=64)


class SafepayPublicConfirmIn(BaseModel):
    org_code: str = Field(max_length=64)
    signup_token: str
    payment_id: str


@member_router.get("/signup/payment-providers")
async def signup_payment_providers(org_code: str, session: AsyncSession = Depends(get_session)):
    """Which online payment providers a gym offers to people joining it."""

    org = await members._org_by_code(session, org_code)
    return {"safepay": await safepay_service.is_available(session, org.id)}


@member_router.post("/signup/safepay-checkout")
async def start_public_signup_checkout(data: SafepayPublicCheckoutIn, session: AsyncSession = Depends(get_session)):
    """First payment for someone who hasn't logged in yet; the signup token says who they are."""

    org = await members._org_by_code(session, data.org_code)
    user_id, _member_id = members.require_signup_token(data.signup_token, org_id=org.id)
    return await safepay_service.start_signup_checkout(
        session, org_id=org.id, user_id=user_id, plan_id=data.plan_id,
        promo_code=data.promo_code, return_to="mobile",
    )


@member_router.post("/signup/safepay-confirm")
async def confirm_public_signup_checkout(
    data: SafepayPublicConfirmIn,
    request: Request,
    session: AsyncSession = Depends(get_session),
):
    """Signs the new member in, but only once Safepay confirms their payment."""

    org = await members._org_by_code(session, data.org_code)
    user_id, _member_id = members.require_signup_token(data.signup_token, org_id=org.id)
    return await safepay_service.confirm_signup_and_sign_in(
        session, org_id=org.id, user_id=user_id, payment_id=data.payment_id, ip=get_client_ip(request),
    )


@member_router.get("/me/payment-providers")
async def payment_providers(
    ctx: TenantContext = Depends(get_tenant),
    session: AsyncSession = Depends(get_session),
):
    """Which online payment providers this gym offers to the signed-in member."""

    _member_only(ctx)
    return {"safepay": await safepay_service.is_available(session, ctx.org_id)}


@member_router.post("/me/signup/safepay-checkout")
async def start_safepay_signup_checkout(
    data: SafepaySignupIn,
    ctx: TenantContext = Depends(get_tenant),
    session: AsyncSession = Depends(get_session),
):
    """A new member's first payment, on the gym's Safepay account. Redirect the member to `checkout_url`."""

    _member_only(ctx)
    return await safepay_service.start_signup_checkout(
        session, org_id=ctx.org_id, user_id=ctx.user_id, plan_id=data.plan_id,
        promo_code=data.promo_code, return_to=data.return_to,
    )


@member_router.post("/me/signup/safepay-confirm")
@member_router.post("/me/renewal/safepay-confirm")
async def confirm_safepay_checkout(
    data: SafepayConfirmIn,
    ctx: TenantContext = Depends(get_tenant),
    session: AsyncSession = Depends(get_session),
):
    """Check with Safepay whether the member's payment went through, and activate the membership if so."""

    _member_only(ctx)
    return await safepay_service.confirm_checkout(
        session, org_id=ctx.org_id, user_id=ctx.user_id, payment_id=data.payment_id,
    )


@webhook_router.post("/safepay-platform")
async def safepay_platform_webhook(
    request: Request,
    signature: str | None = Header(default=None, alias="X-SFPY-SIGNATURE"),
    session: AsyncSession = Depends(get_session),
):
    """Safepay events for the platform's own account (workspace fees)."""

    body = await request.body()
    if len(body) > _MAX_WEBHOOK_BYTES:
        raise HTTPException(status_code=413, detail="Webhook too large.")
    return await safepay_service.handle_platform_webhook(session, body=body, signature=signature)


@webhook_router.post("/safepay/{token}")
async def safepay_webhook(
    token: str,
    request: Request,
    signature: str | None = Header(default=None, alias="X-SFPY-SIGNATURE"),
    session: AsyncSession = Depends(get_session),
):
    """Safepay events for one gym. Verified by HMAC signature, then re-checked with Safepay before anything changes."""

    body = await request.body()
    if len(body) > _MAX_WEBHOOK_BYTES:
        raise HTTPException(status_code=413, detail="Webhook too large.")
    return await safepay_service.handle_webhook(session, token=token, body=body, signature=signature)
