"""Member payments through each gym's own Safepay account.

Rules that keep money and memberships consistent:

* a membership is activated only after Safepay itself, asked with the gym's
  secret key, reports the tracker as paid for the expected amount and currency —
  never from a redirect or a webhook body alone;
* one open checkout per member and price, so retrying doesn't create a second
  charge; and if a superseded checkout is paid anyway, the money is still applied;
* settlement is idempotent, so the member's return and the webhook may race.
"""

from __future__ import annotations

import json
import logging
import secrets
from datetime import timedelta
from decimal import Decimal
from types import SimpleNamespace
from urllib.parse import urlencode

from cryptography.fernet import Fernet, InvalidToken
from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.config import settings
from app.core.constants import (
    TIER_MEMBER_CAP, TIER_PRICE_USD, ConnectStatus, MemberStatus, PaymentKind, PaymentMethod, PaymentStatus,
    PlanBillingType, PlanStatus, PlanVisibility, Role, SaasStatus, SaasTier,
)
from app.core.security import now_utc
from app.db.rls import set_rls_context
from app.integrations import safepay
from app.models.gym_payment_account import GymPaymentAccount
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.plan import MembershipPlan
from app.models.user import User
from app.services.audit_service import record_audit

logger = logging.getLogger(__name__)

PROVIDER = "safepay"
PAID = "TRACKER_ENDED"
REFUND_STATES = {"TRACKER_REFUNDED", "TRACKER_PARTIAL_REFUND"}
UNDONE_STATES = {"TRACKER_VOIDED", "TRACKER_REVERSED"}
_REFUNDED = {PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED}
SIGNUP_NOTE = "web_member_signup"
SAAS_NOTE = "saas_onboarding:"  # followed by the tier that was paid for
SAAS_RENEWAL_NOTE = "saas_renewal:"  # followed by the tier that was paid for
RENEWAL_WINDOW = timedelta(days=7)  # how early the next month can be paid


# ------------------------------------------------------------------ account
def _fernet() -> Fernet:
    if not settings.payment_encryption_key:
        raise HTTPException(status_code=503, detail="Payment credential encryption is not configured.")
    try:
        return Fernet(settings.payment_encryption_key.encode())
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=503, detail="Payment credential encryption is misconfigured.") from exc


def _decrypt(value: str) -> str:
    try:
        return _fernet().decrypt(value.encode()).decode()
    except InvalidToken as exc:
        raise HTTPException(status_code=503, detail="Saved payment credentials cannot be read. Connect Safepay again.") from exc


def _environment_allowed(environment: str) -> bool:
    """Sandbox payments are free test money: never accept them on a live system."""

    if environment == "production":
        return True
    production = settings.app_env.strip().lower() in {"prod", "production"}
    return not production or settings.safepay_allow_sandbox


def client_for(account: GymPaymentAccount) -> safepay.SafepayClient:
    return safepay.SafepayClient(
        environment=account.environment, public_key=account.public_key,
        secret_key=_decrypt(account.secret_key_ciphertext),
    )


async def get_account(session: AsyncSession, org_id: str) -> GymPaymentAccount | None:
    return (await session.execute(select(GymPaymentAccount).where(
        GymPaymentAccount.organization_id == org_id, GymPaymentAccount.provider == PROVIDER,
    ))).scalar_one_or_none()


async def is_available(session: AsyncSession, org_id: str) -> bool:
    account = await get_account(session, org_id)
    return bool(account and account.enabled and _environment_allowed(account.environment)
                and settings.payment_encryption_key)


def describe(account: GymPaymentAccount | None) -> dict:
    """Safe to return to the owner: never includes secrets."""

    if account is None:
        return {"connected": False}
    base = (settings.inbox_public_webhook_base_url or settings.frontend_url).rstrip("/")
    return {
        "connected": True, "enabled": account.enabled, "environment": account.environment,
        "public_key": account.public_key,
        "webhook_secret_saved": bool(account.webhook_secret_ciphertext),
        "webhook_url": f"{base}{settings.api_v1_prefix}/webhooks/safepay/{account.webhook_token}",
    }


async def _mark_payout_step(session: AsyncSession, org_id: str, *, done: bool) -> None:
    """Safepay counts for the "Connect your payout account" setup step too."""

    org = await session.get(Organization, org_id)
    if org is not None:
        org.checklist_stripe_connected = done or org.stripe_connect_status == ConnectStatus.ACTIVE
        session.add(org)


async def connect(session: AsyncSession, *, org_id: str, actor_id: str, environment: str,
                  public_key: str, secret_key: str | None = None,
                  webhook_secret: str | None = None) -> GymPaymentAccount:
    if not _environment_allowed(environment):
        raise HTTPException(status_code=422, detail="Sandbox keys can't take payments here. Enter your live Safepay keys.")
    fernet = _fernet()
    account = await get_account(session, org_id)
    if secret_key is None:
        if account is None:
            raise HTTPException(status_code=422, detail="Enter your Safepay secret key.")
        saved_key = _decrypt(account.secret_key_ciphertext)
    probe = safepay.SafepayClient(environment=environment, public_key=public_key, secret_key=secret_key or saved_key)
    try:
        await probe.auth_token()  # proves the secret key works in this environment
    except safepay.SafepayError as exc:
        if exc.rejected:
            raise HTTPException(status_code=422, detail="Safepay rejected these keys. Check the environment and secret key.") from exc
        raise HTTPException(status_code=502, detail="Could not reach Safepay to check the keys. Try again.") from exc
    if account is None:
        account = GymPaymentAccount(
            organization_id=org_id, public_key=public_key, secret_key_ciphertext="",
            webhook_secret_ciphertext="", webhook_token=secrets.token_urlsafe(32),
        )
    account.environment = environment
    account.public_key = public_key
    if secret_key:
        account.secret_key_ciphertext = fernet.encrypt(secret_key.encode()).decode()
    if webhook_secret:
        account.webhook_secret_ciphertext = fernet.encrypt(webhook_secret.encode()).decode()
    account.enabled = True
    account.updated_at = now_utc()
    session.add(account)
    await _mark_payout_step(session, org_id, done=True)
    await session.flush()
    await record_audit(session, action="payments.safepay_connected", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="gym_payment_account", entity_id=account.id,
                       metadata={"environment": environment})
    return account


async def disable(session: AsyncSession, *, org_id: str, actor_id: str) -> GymPaymentAccount:
    account = await get_account(session, org_id)
    if account is None:
        raise HTTPException(status_code=404, detail="Safepay is not connected.")
    # Keys are kept so webhooks and refunds for earlier payments keep working.
    account.enabled = False
    account.updated_at = now_utc()
    session.add(account)
    await _mark_payout_step(session, org_id, done=False)
    await record_audit(session, action="payments.safepay_disabled", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="gym_payment_account", entity_id=account.id)
    return account


# ----------------------------------------------------------------- platform
def platform_enabled() -> bool:
    return bool(settings.safepay_platform_public_key and settings.safepay_platform_secret_key)


def platform_account() -> SimpleNamespace:
    if not platform_enabled():
        raise HTTPException(status_code=503, detail="Online workspace billing is not configured.")
    return SimpleNamespace(environment=settings.safepay_platform_environment,
                           public_key=settings.safepay_platform_public_key)


def platform_client() -> safepay.SafepayClient:
    account = platform_account()
    return safepay.SafepayClient(environment=account.environment, public_key=account.public_key,
                                 secret_key=settings.safepay_platform_secret_key)


async def _provider_for(session: AsyncSession, payment: Payment):
    """(account, client) that took this payment: the platform for workspace fees,
    otherwise the gym's own account. None when the gym has disconnected entirely."""

    if payment.kind == PaymentKind.SAAS_SUBSCRIPTION:
        return platform_account(), platform_client()
    account = await get_account(session, payment.organization_id)
    return (account, client_for(account)) if account else None


def saas_price(tier: SaasTier) -> tuple[float, str]:
    if TIER_PRICE_USD.get(tier) is None:
        raise HTTPException(status_code=422, detail="This plan requires a custom contract.")
    if settings.safepay_saas_currency == "PKR":
        price = {SaasTier.STARTER: settings.safepay_saas_price_starter_pkr,
                 SaasTier.PRO: settings.safepay_saas_price_pro_pkr}.get(tier, 0)
        if price <= 0:
            raise HTTPException(status_code=503, detail="The price for this plan isn't configured yet.")
        return float(price), "PKR"
    return float(TIER_PRICE_USD[tier]), "USD"


# ----------------------------------------------------------------- checkout
def _return_urls(payment_id: str, return_to: str) -> tuple[str, str]:
    base = settings.frontend_url.rstrip("/")
    path = "/checkout/return" if return_to == "mobile" else "/app"
    return tuple(
        f"{base}{path}?{urlencode({'provider': PROVIDER, 'result': result, 'payment_id': payment_id})}"
        for result in ("success", "cancelled")
    )


async def start_renewal_checkout(session: AsyncSession, *, org_id: str, user_id: str,
                                 plan_id: str, return_to: str = "web") -> dict:
    from app.services.memberships_service import _RENEWABLE, MANUAL_RENEWAL_NOTE
    from app.services.pricing_service import quote_member_payment

    # Locking the member row serialises double-taps on "Pay".
    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id,
    ).with_for_update())).scalar_one_or_none()
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    if member.banned or member.member_status not in _RENEWABLE:
        raise HTTPException(status_code=409, detail="This account cannot renew a membership here. Contact your gym.")
    org = await session.get(Organization, org_id)
    plan = await session.get(MembershipPlan, plan_id)
    if (org is None or plan is None or plan.organization_id != org_id or plan.status != PlanStatus.PUBLISHED
            or plan.visibility not in {PlanVisibility.PUBLIC, PlanVisibility.MEMBERS_ONLY}
            or plan.billing_type == PlanBillingType.DROP_IN):
        raise HTTPException(status_code=404, detail="This plan is not available for renewal.")
    account = await get_account(session, org_id)
    if account is None or not account.enabled or not _environment_allowed(account.environment):
        raise HTTPException(status_code=409, detail="This gym does not take online payments yet. Pay at the front desk or upload a receipt.")
    currency = plan.currency.upper()
    if currency not in safepay.CURRENCIES:
        raise HTTPException(status_code=409, detail=f"Online payment isn't available in {currency}.")
    quote = await quote_member_payment(session, org_id=org_id, member_id=member.id, plan=plan)
    if quote.total <= 0:
        raise HTTPException(status_code=422, detail="This plan has nothing to pay. Ask your gym to renew it for you.")
    return await _open_checkout(
        session, account, client_for(account),
        match=[Payment.organization_id == org_id, Payment.member_id == member.id, Payment.note == MANUAL_RENEWAL_NOTE],
        fields=dict(
            organization_id=org_id, member_id=member.id, plan_id=plan.id,
            kind=PaymentKind.MEMBER_FEE, method=PaymentMethod.CARD, status=PaymentStatus.PENDING,
            amount=quote.total, tax_amount=quote.tax_amount, tax_included=quote.tax_included,
            plan_price_amount=quote.plan_price, joining_fee_amount=quote.joining_fee,
            discount_amount=quote.discount_amount, currency=currency, note=MANUAL_RENEWAL_NOTE,
        ),
        urls=lambda payment: _return_urls(payment.id, return_to),
        return_to=return_to, merchant_name=org.name,
    )


async def _open_checkout(session: AsyncSession, account, client: safepay.SafepayClient, *,
                         match: list, fields: dict, urls, return_to: str, merchant_name: str) -> dict:
    """Reuse the open checkout for the same purchase, or start a new one.

    A superseded checkout is marked failed here, but still honoured by
    settlement if the customer pays it after all.
    """

    pending = (await session.execute(select(Payment).where(
        *match, Payment.provider == PROVIDER, Payment.status == PaymentStatus.PENDING,
    ).order_by(Payment.created_at.desc()).with_for_update())).scalars().first()
    try:
        if pending is not None:
            tracker = await client.fetch_tracker(pending.provider_reference)
            if tracker.get("state") == PAID:
                await _apply_paid(session, account, pending, tracker)
                return {"status": "paid", "payment_id": pending.id, "checkout_url": None,
                        "session_id": pending.provider_reference}
            same = (pending.plan_id == fields.get("plan_id") and pending.note == fields["note"]
                    and pending.currency == fields["currency"]
                    and safepay.minor_units(pending.amount) == safepay.minor_units(fields["amount"]))
            if (not same or tracker.get("state") != "TRACKER_STARTED"
                    or tracker.get("environment") not in {None, account.environment}):
                pending.status = PaymentStatus.FAILED
                session.add(pending)
                pending = None
        if pending is None:
            payment = Payment(**fields, provider=PROVIDER)
            payment.provider_reference = await client.create_tracker(
                amount_minor=safepay.minor_units(payment.amount), currency=payment.currency, order_id=payment.id,
            )
            session.add(payment)
            await session.flush()
        else:
            payment = pending
        token = await client.auth_token()
    except safepay.SafepayError as exc:
        logger.warning("Safepay checkout failed for org %s: %s", fields.get("organization_id"), exc)
        raise HTTPException(status_code=502, detail="Could not start the secure payment. Try again.") from exc
    success, cancel = urls(payment)
    return {
        "status": "pending", "payment_id": payment.id, "session_id": payment.provider_reference,
        "checkout_url": client.checkout_url(
            tracker=payment.provider_reference, auth_token=token, redirect_url=success,
            cancel_url=cancel, source="mobile" if return_to == "mobile" else "hosted",
        ),
        "amount": payment.amount, "currency": payment.currency, "merchant_name": merchant_name,
    }


async def start_signup_checkout(session: AsyncSession, *, org_id: str, user_id: str, plan_id: str,
                                promo_code: str | None = None, return_to: str = "web") -> dict:
    """A new member's first payment, into the gym's Safepay account."""

    from app.services.pricing_service import quote_member_payment

    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id,
    ).with_for_update())).scalar_one_or_none()
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    if member.member_status == MemberStatus.PENDING_APPROVAL:
        raise HTTPException(status_code=403, detail="Your application is waiting for gym approval.")
    if member.member_status != MemberStatus.PENDING_PAYMENT:
        raise HTTPException(status_code=409, detail="This account is not waiting for a signup payment.")
    org = await session.get(Organization, org_id)
    plan = await session.get(MembershipPlan, plan_id)
    if not org or not plan or plan.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Membership plan not found.")
    if plan.status != PlanStatus.PUBLISHED or plan.visibility != PlanVisibility.PUBLIC:
        raise HTTPException(status_code=409, detail="This plan is not available for public signup.")
    if member.banned:
        raise HTTPException(status_code=409, detail="This account can't join online. Contact the gym.")
    account = await get_account(session, org_id)
    if account is None or not account.enabled or not _environment_allowed(account.environment):
        raise HTTPException(status_code=409, detail="This gym does not take online payments yet. Pay at the front desk.")
    if org.member_cap is not None:
        from app.services.memberships_service import _active_member_count

        if await _active_member_count(session, org.id) >= org.member_cap:
            raise HTTPException(status_code=402, detail="This gym has reached its member capacity. Please contact the gym.")
    currency = plan.currency.upper()
    if currency not in safepay.CURRENCIES:
        raise HTTPException(status_code=409, detail=f"Online payment isn't available in {currency}.")
    quote = await quote_member_payment(session, org_id=org_id, member_id=member.id, plan=plan, promo_code=promo_code)
    if quote.total <= 0:
        raise HTTPException(status_code=422, detail="This plan has nothing to pay online.")

    def urls(payment):
        base = settings.frontend_url.rstrip("/")
        path = "/checkout/return" if return_to == "mobile" else f"/join/{org.org_code}"
        extra = {} if return_to == "mobile" else {"step": "plan"}
        return tuple(f"{base}{path}?{urlencode({**extra, 'provider': PROVIDER, 'result': result, 'payment_id': payment.id})}"
                     for result in ("success", "cancelled"))

    return await _open_checkout(
        session, account, client_for(account),
        match=[Payment.organization_id == org_id, Payment.member_id == member.id, Payment.note == SIGNUP_NOTE],
        fields=dict(
            organization_id=org_id, member_id=member.id, plan_id=plan.id,
            kind=PaymentKind.MEMBER_FEE, method=PaymentMethod.CARD, status=PaymentStatus.PENDING,
            amount=quote.total, tax_amount=quote.tax_amount, tax_included=quote.tax_included,
            plan_price_amount=quote.plan_price, joining_fee_amount=quote.joining_fee,
            discount_amount=quote.discount_amount, promo_code=quote.promo_code,
            currency=currency, note=SIGNUP_NOTE,
        ),
        urls=urls, return_to=return_to, merchant_name=org.name,
    )


async def start_saas_checkout(session: AsyncSession, *, org: Organization, tier: SaasTier,
                              return_to: str = "web") -> dict:
    """The owner's first month for a new workspace, into the platform's account."""

    account = platform_account()
    if not _environment_allowed(account.environment):
        raise HTTPException(status_code=503, detail="Workspace billing is not available right now.")
    amount, currency = saas_price(tier)

    def urls(payment):
        base = settings.frontend_url.rstrip("/")
        if return_to == "mobile":
            return tuple(f"{base}/checkout/return?{urlencode({'result': r, 'session_id': payment.provider_reference})}"
                         for r in ("success", "cancelled"))
        return (f"{base}/app?{urlencode({'onboarding': 'success', 'session_id': payment.provider_reference})}",
                f"{base}/app?{urlencode({'onboarding': 'payment-cancelled'})}")

    return await _open_checkout(
        session, account, platform_client(),
        match=[Payment.organization_id == org.id, Payment.kind == PaymentKind.SAAS_SUBSCRIPTION],
        fields=dict(organization_id=org.id, kind=PaymentKind.SAAS_SUBSCRIPTION, method=PaymentMethod.CARD,
                    status=PaymentStatus.PENDING, amount=amount, currency=currency,
                    note=f"{SAAS_NOTE}{tier.value}"),
        urls=urls, return_to=return_to, merchant_name="Acron",
    )


async def confirm_saas_checkout(session: AsyncSession, *, org_id: str, reference: str) -> None:
    payment = await _locked_payment(session, Payment.provider_reference == reference,
                                    Payment.organization_id == org_id,
                                    Payment.kind == PaymentKind.SAAS_SUBSCRIPTION)
    if payment is None:
        raise HTTPException(status_code=400, detail="Checkout session does not match this workspace.")
    if payment.status != PaymentStatus.SUCCEEDED:
        try:
            tracker = await platform_client().fetch_tracker(reference)
        except safepay.SafepayError as exc:
            raise HTTPException(status_code=502, detail="Could not check the payment yet. Try again shortly.") from exc
        if tracker.get("state") != PAID:
            raise HTTPException(status_code=402, detail="Safepay has not confirmed the payment yet.")
        await _apply_paid(session, platform_account(), payment, tracker)


# --------------------------------------------------- monthly workspace renewal
async def is_billed_by_safepay(session: AsyncSession, org: Organization) -> bool:
    """This workspace pays the platform month by month through Safepay (nothing
    renews it automatically). Stripe subscriptions are never included."""

    if not org.onboarding_complete or org.stripe_subscription_id:
        return False
    paid = (await session.execute(select(Payment.id).where(
        Payment.organization_id == org.id, Payment.kind == PaymentKind.SAAS_SUBSCRIPTION,
        Payment.provider == PROVIDER,
        Payment.status.in_([PaymentStatus.SUCCEEDED, *_REFUNDED]),
    ).limit(1))).first()
    return paid is not None


def _renewal_opens(org: Organization):
    end = org.saas_current_period_end
    return end - RENEWAL_WINDOW if end and org.saas_status == SaasStatus.ACTIVE else None


async def workspace_billing(session: AsyncSession, org: Organization) -> dict:
    if not await is_billed_by_safepay(session, org):
        return {"billed_by_safepay": False, "can_pay": False, "opens_at": None, "plans": []}
    opens = _renewal_opens(org)
    can_pay = (platform_enabled() and org.saas_status != SaasStatus.ARCHIVED
               and (opens is None or opens <= now_utc()))
    plans = []
    for tier in (SaasTier.STARTER, SaasTier.PRO):
        try:
            amount, currency = saas_price(tier)
        except HTTPException:
            continue
        plans.append({"tier": tier.value, "amount": amount, "currency": currency,
                      "member_cap": TIER_MEMBER_CAP[tier]})
    return {"billed_by_safepay": True, "can_pay": can_pay, "opens_at": opens, "plans": plans}


async def start_saas_renewal(session: AsyncSession, *, org: Organization, tier: SaasTier) -> dict:
    """The owner's next month, on the plan they choose now."""

    account = platform_account()
    if not _environment_allowed(account.environment):
        raise HTTPException(status_code=503, detail="Workspace billing is not available right now.")
    if not await is_billed_by_safepay(session, org):
        raise HTTPException(status_code=409, detail="This workspace is not billed through Safepay.")
    if org.saas_status == SaasStatus.ARCHIVED:
        raise HTTPException(status_code=409, detail="This workspace is archived. Contact support to restore it.")
    opens = _renewal_opens(org)
    if opens and opens > now_utc():
        raise HTTPException(status_code=409, detail=f"Renewal opens on {opens:%d %b %Y}.")
    amount, currency = saas_price(tier)
    cap = TIER_MEMBER_CAP[tier]
    if cap is not None:
        members = (await session.execute(select(func.count()).select_from(OrganizationMember).where(
            OrganizationMember.organization_id == org.id, OrganizationMember.role == Role.MEMBER,
            OrganizationMember.member_status.in_([MemberStatus.ACTIVE, MemberStatus.GRACE, MemberStatus.FROZEN]),
        ))).scalar_one()
        if members > cap:
            raise HTTPException(status_code=409, detail=f"This plan allows {cap} members; you have {members}.")

    def urls(payment):
        base = f"{settings.frontend_url.rstrip('/')}/app/billing"
        return (f"{base}?{urlencode({'safepay': 'success', 'reference': payment.provider_reference})}",
                f"{base}?{urlencode({'safepay': 'cancelled'})}")

    return await _open_checkout(
        session, account, platform_client(),
        match=[Payment.organization_id == org.id, Payment.kind == PaymentKind.SAAS_SUBSCRIPTION,
               Payment.note.startswith(SAAS_RENEWAL_NOTE)],
        fields=dict(organization_id=org.id, kind=PaymentKind.SAAS_SUBSCRIPTION, method=PaymentMethod.CARD,
                    status=PaymentStatus.PENDING, amount=amount, currency=currency,
                    note=f"{SAAS_RENEWAL_NOTE}{tier.value}"),
        urls=urls, return_to="web", merchant_name="Acron",
    )


async def _extend_workspace(session: AsyncSession, payment: Payment) -> None:
    """Add 30 days. Called once, when the payment first becomes paid."""

    org = await session.get(Organization, payment.organization_id, with_for_update=True, populate_existing=True)
    if org is None:
        return
    tier = SaasTier(payment.note.removeprefix(SAAS_RENEWAL_NOTE))
    now = now_utc()
    # Paying early keeps the remaining days; paying late starts from today.
    org.saas_current_period_end = max(org.saas_current_period_end or now, now) + timedelta(days=30)
    org.saas_tier = tier
    org.member_cap = TIER_MEMBER_CAP[tier]
    org.saas_status = SaasStatus.ACTIVE
    org.saas_state_changed_at = now
    org.saas_grace_until = None
    org.saas_retry_count = 0
    session.add(org)
    await record_audit(session, action="saas.renewed", organization_id=org.id, entity_type="organization",
                       entity_id=org.id, new_values={"tier": tier.value,
                                                     "period_end": org.saas_current_period_end.isoformat()})


async def _activate_workspace(session: AsyncSession, payment: Payment) -> None:
    org = await session.get(Organization, payment.organization_id)
    if org is None or org.onboarding_complete:
        return  # a second payment for the same setup is recorded, nothing more to unlock
    tier = SaasTier(payment.note.removeprefix(SAAS_NOTE))  # what was paid for, not what was picked later
    org.saas_tier = tier
    org.member_cap = TIER_MEMBER_CAP[tier]
    org.saas_status = SaasStatus.ACTIVE
    org.saas_state_changed_at = now_utc()
    org.saas_current_period_end = now_utc() + timedelta(days=30)
    org.onboarding_complete = True
    owner = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org.id, OrganizationMember.role == Role.OWNER,
    ))).scalars().first()
    if owner is not None:
        owner.member_status = MemberStatus.ACTIVE
        owner.profile_complete = True
        session.add(owner)
    session.add(org)


async def _fulfil(session: AsyncSession, payment: Payment) -> None:
    """Give the customer what this paid payment was for. Idempotent."""

    from app.services.memberships_service import (
        MANUAL_RENEWAL_NOTE, finalize_manual_renewal, finalize_web_signup_payment,
    )

    if payment.kind == PaymentKind.SAAS_SUBSCRIPTION:
        if not payment.note.startswith(SAAS_RENEWAL_NOTE):
            await _activate_workspace(session, payment)
        return
    if payment.note == SIGNUP_NOTE:
        if payment.subscription_id:
            return
        member = await session.get(OrganizationMember, payment.member_id)
        if member is not None and member.member_status == MemberStatus.PENDING_PAYMENT:
            await finalize_web_signup_payment(session, payment)
            return
        # Activated some other way meanwhile (e.g. cash at the desk): the money
        # still buys time, so apply it as the next term.
        payment.note = MANUAL_RENEWAL_NOTE
        session.add(payment)
        await session.flush()
    await finalize_manual_renewal(session, payment)


# --------------------------------------------------------------- settlement
async def _locked_payment(session: AsyncSession, *clauses) -> Payment | None:
    return (await session.execute(
        select(Payment).where(Payment.provider == PROVIDER, *clauses)
        .with_for_update().execution_options(populate_existing=True)
    )).scalar_one_or_none()


def _matches(payment: Payment, account: GymPaymentAccount, tracker: dict) -> bool:
    total = (tracker.get("purchase_totals") or {}).get("quote_amount") or {}
    owner = tracker.get("client")
    owner_key = owner.get("api_key") if isinstance(owner, dict) else owner
    return (
        tracker.get("token") == payment.provider_reference
        and total.get("amount") == safepay.minor_units(payment.amount)
        and str(total.get("currency", "")).upper() == payment.currency.upper()
        and tracker.get("environment") in {None, account.environment}
        and (not owner_key or not str(owner_key).startswith("sec_") or owner_key == account.public_key)
    )


async def _apply_paid(session: AsyncSession, account, payment: Payment, tracker: dict) -> None:
    """Mark a verified payment paid and deliver what it bought. Idempotent."""

    if payment.status in _REFUNDED:
        return
    if payment.status == PaymentStatus.SUCCEEDED:
        await _fulfil(session, payment)
        return
    if not _environment_allowed(account.environment) or not _matches(payment, account, tracker):
        logger.error("Safepay payment %s does not match the recorded amount, currency or account", payment.id)
        raise HTTPException(status_code=409, detail="The payment doesn't match what was expected. Contact your gym.")
    payment.status = PaymentStatus.SUCCEEDED
    payment.paid_at = now_utc()
    payment.provider_error = None
    session.add(payment)
    await session.flush()
    # A renewal adds time, so it runs only on this first change to paid.
    if payment.note and payment.note.startswith(SAAS_RENEWAL_NOTE):
        await _extend_workspace(session, payment)
    else:
        await _fulfil(session, payment)
    await record_audit(session, action="payment.safepay_succeeded", organization_id=payment.organization_id,
                       entity_type="payment", entity_id=payment.id)


async def confirm_checkout(session: AsyncSession, *, org_id: str, user_id: str, payment_id: str) -> dict:
    """Called when the member returns from Safepay: ask Safepay what happened."""

    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id,
    ))).scalar_one_or_none()
    payment = member and await _locked_payment(
        session, Payment.id == payment_id, Payment.organization_id == org_id, Payment.member_id == member.id,
    )
    account = await get_account(session, org_id)
    if not payment or account is None:
        raise HTTPException(status_code=404, detail="Payment not found.")
    if payment.status == PaymentStatus.PENDING or payment.status == PaymentStatus.FAILED:
        try:
            tracker = await client_for(account).fetch_tracker(payment.provider_reference)
        except safepay.SafepayError as exc:
            raise HTTPException(status_code=502, detail="Could not check the payment yet. Try again shortly.") from exc
        if tracker.get("state") == PAID:
            await _apply_paid(session, account, payment, tracker)
    paid = payment.status == PaymentStatus.SUCCEEDED
    return {"status": "active" if paid else payment.status.value, "payment_id": payment.id}


async def confirm_signup_and_sign_in(session: AsyncSession, *, org_id: str, user_id: str,
                                     payment_id: str, ip: str | None) -> dict:
    from app.services import auth_service

    result = await confirm_checkout(session, org_id=org_id, user_id=user_id, payment_id=payment_id)
    if result["status"] != "active":
        return {"status": result["status"], "session": None}
    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id,
    ))).scalar_one()
    user = await session.get(User, user_id)
    if (user is None or member.role != Role.MEMBER or member.banned
            or member.member_status != MemberStatus.ACTIVE):
        raise HTTPException(status_code=409, detail="Please log in to manage this membership.")
    access, refresh = await auth_service.create_session(
        session, user=user, org_id=org_id, role=Role.MEMBER, ip=ip,
    )
    return {"status": "active", "session": {
        "access_token": access, "refresh_token": refresh, "organization_id": org_id,
        "role": Role.MEMBER.value, "member_status": member.member_status.value,
        "user": auth_service.login_user_payload(user, org_id, Role.MEMBER, member),
    }}


async def verify_pending(session: AsyncSession, *, org_id: str, payment_id: str) -> str:
    """Background recheck of one open checkout (a missed webhook, a closed tab).
    Returns the payment's status afterwards; unpaid checkouts stay pending."""

    payment = await _locked_payment(session, Payment.id == payment_id, Payment.organization_id == org_id,
                                    Payment.status == PaymentStatus.PENDING)
    if payment is None:
        return "skipped"
    provider = await _provider_for(session, payment)
    if provider is None:
        return PaymentStatus.PENDING.value
    account, client = provider
    tracker = await client.fetch_tracker(payment.provider_reference)
    if tracker.get("state") == PAID:
        await _apply_paid(session, account, payment, tracker)
    return payment.status.value


# ------------------------------------------------------------------ refunds
def _remaining_minor(tracker: dict) -> int | None:
    balance = (tracker.get("charge") or {}).get("balance") or {}
    return balance.get("amount") if isinstance(balance.get("amount"), int) else None


async def refund_at_provider(session: AsyncSession, *, payment: Payment, amount: float) -> None:
    """Send a refund to Safepay. Raises HTTPException unless Safepay accepted it.

    Safepay offers no idempotency key, so first check that it doesn't already
    show a refund we haven't recorded (e.g. an earlier attempt that timed out).
    """

    account = await get_account(session, payment.organization_id)
    if account is None or not payment.provider_reference:
        raise HTTPException(status_code=409, detail="Cannot refund this payment: Safepay is not connected.")
    client = client_for(account)
    try:
        before = await client.fetch_tracker(payment.provider_reference)
        remaining = _remaining_minor(before)
        expected = safepay.minor_units(payment.amount) - safepay.minor_units(payment.refunded_amount)
        unrecorded = (remaining < expected if remaining is not None
                      else before.get("state") == "TRACKER_PARTIAL_REFUND" and not payment.refunded_amount)
        if before.get("state") in UNDONE_STATES | {"TRACKER_REFUNDED"} or unrecorded:
            raise HTTPException(status_code=409, detail="Safepay already shows a refund on this payment. Check the Safepay dashboard before trying again.")
        result = await client.refund(payment.provider_reference,
                                     amount_minor=safepay.minor_units(amount), currency=payment.currency.upper())
    except safepay.SafepayError as exc:
        if exc.rejected:
            raise HTTPException(status_code=402, detail="Safepay refused the refund.") from exc
        raise HTTPException(status_code=502, detail="The refund result is unknown. Check the Safepay dashboard before trying again.") from exc
    if result.get("state") not in REFUND_STATES:
        raise HTTPException(status_code=402, detail="Safepay did not confirm the refund.")


async def _record_provider_refund(session: AsyncSession, payment: Payment, total_refunded: Decimal) -> None:
    """Mirror a refund made at Safepay (dashboard, or our own call) exactly once."""

    from app.services.refund_ledger_service import record_refund

    amount = Decimal(str(payment.amount))
    credited = Decimal(payment.vault_credited_minor) / 100
    total_refunded = min(total_refunded, amount - credited)
    delta = total_refunded - Decimal(str(payment.refunded_amount))
    if delta <= 0:
        return
    await record_refund(session, payment=payment, amount=delta, source="safepay_webhook")
    payment.refunded_amount = float(total_refunded)
    payment.refunded_at = now_utc()
    payment.status = (PaymentStatus.REFUNDED if total_refunded + credited >= amount - Decimal("0.009")
                      else PaymentStatus.PARTIALLY_REFUNDED)
    session.add(payment)
    if payment.subscription_id:
        from app.models.subscription import Subscription

        sub = await session.get(Subscription, payment.subscription_id)
        if sub is not None and sub.prepaid_value_minor is not None:
            sub.prepaid_value_minor = max(0, sub.prepaid_value_minor - int(delta * 100))
            sub.prepaid_value_at = now_utc()
            session.add(sub)
    if payment.gym_invoice_id:
        from app.services import gym_invoices_service

        await gym_invoices_service.refresh_after_refund(session, payment=payment, actor_id=None)
    await record_audit(session, action="payment.safepay_refunded", organization_id=payment.organization_id,
                       entity_type="payment", entity_id=payment.id,
                       new_values={"refunded_amount": payment.refunded_amount})


# ----------------------------------------------------------------- webhooks
async def handle_webhook(session: AsyncSession, *, token: str, body: bytes, signature: str | None) -> dict:
    await set_rls_context(session, bypass=True)
    account = (await session.execute(select(GymPaymentAccount).where(
        GymPaymentAccount.webhook_token == token, GymPaymentAccount.provider == PROVIDER,
    ))).scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=404, detail="Unknown webhook.")
    secret = _decrypt(account.webhook_secret_ciphertext) if account.webhook_secret_ciphertext else ""
    return await _process_event(
        session, body=body, signature=signature, secret=secret, account=account,
        client=lambda: client_for(account),
        scope=[Payment.organization_id == account.organization_id, Payment.kind == PaymentKind.MEMBER_FEE],
        organization_id=account.organization_id,
    )


async def handle_platform_webhook(session: AsyncSession, *, body: bytes, signature: str | None) -> dict:
    """Events for the platform's own account: workspace fees only."""

    if not platform_enabled():
        raise HTTPException(status_code=404, detail="Unknown webhook.")
    await set_rls_context(session, bypass=True)
    return await _process_event(
        session, body=body, signature=signature, secret=settings.safepay_platform_webhook_secret,
        account=platform_account(), client=platform_client,
        scope=[Payment.kind == PaymentKind.SAAS_SUBSCRIPTION], organization_id=None,
    )


async def _process_event(session: AsyncSession, *, body: bytes, signature: str | None, secret: str,
                         account, client, scope: list, organization_id: str | None) -> dict:
    if not safepay.verify_signature(body, signature, secret):
        raise HTTPException(status_code=400, detail="Invalid webhook signature.")
    try:
        event = json.loads(body)
        kind = str(event["type"])
        data = event.get("data") or {}
        reference = data.get("tracker")
    except (ValueError, KeyError, TypeError, AttributeError) as exc:
        raise HTTPException(status_code=400, detail="Malformed webhook.") from exc
    # A gym's events are limited to that gym's rows from here on.
    if organization_id:
        await set_rls_context(session, organization_id=organization_id)
    if not isinstance(reference, str):
        return {"ignored": kind}
    payment = await _locked_payment(session, Payment.provider_reference == reference, *scope)
    if payment is None:
        return {"ignored": kind, "reason": "unknown payment"}
    if not organization_id:
        await set_rls_context(session, organization_id=payment.organization_id)

    if kind == "payment.failed":
        # The member can retry inside the same checkout, so this isn't final.
        if payment.status == PaymentStatus.PENDING:
            payment.provider_error = str(data.get("category") or data.get("code") or "declined")[:100]
            session.add(payment)
        return {"handled": kind}
    if kind not in {"payment.succeeded", "payment.refunded", "void.succeeded", "authorization.reversed"}:
        return {"ignored": kind}

    try:
        tracker = await client().fetch_tracker(reference)
    except safepay.SafepayError as exc:
        # Not 2xx, so Safepay queues the event and tries again.
        raise HTTPException(status_code=502, detail="Could not verify the payment yet.") from exc
    state = tracker.get("state")
    if kind == "payment.succeeded":
        if state != PAID:
            return {"ignored": kind, "reason": "not paid at Safepay"}
        await _apply_paid(session, account, payment, tracker)
        return {"handled": kind, "payment_id": payment.id}
    if payment.status != PaymentStatus.SUCCEEDED and payment.status != PaymentStatus.PARTIALLY_REFUNDED:
        return {"ignored": kind, "reason": "payment not settled"}
    if kind == "payment.refunded" and state in REFUND_STATES:
        remaining = _remaining_minor(tracker)
        if remaining is None and isinstance(data.get("balance"), int):
            remaining = data["balance"]
        if state == "TRACKER_REFUNDED":
            remaining = 0
        if remaining is None:
            raise HTTPException(status_code=502, detail="Safepay did not report the refunded amount.")
        refunded = Decimal(safepay.minor_units(payment.amount) - remaining) / 100
        await _record_provider_refund(session, payment, refunded)
        return {"handled": kind, "payment_id": payment.id}
    if state in UNDONE_STATES:
        await _record_provider_refund(session, payment, Decimal(str(payment.amount)))
        return {"handled": kind, "payment_id": payment.id}
    return {"ignored": kind, "reason": "state does not confirm the event"}
