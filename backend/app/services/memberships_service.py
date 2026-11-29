"""Member signup & membership lifecycle service (Sections 8, 9).

Implements the open-enrollment signup sequence with all gates from the plan:
  * Org-code validation + enrollment-mode check (Section 8.2, 7.1).
  * Layered rate limits: per-IP, per-email, per-org-code (Section 7.2); the
    org-code is auto-frozen when its daily cap is exceeded.
  * CAPTCHA verification (stubbed; Section 7.3).
  * Email verification before payment (Security Rule #6).
  * Idempotent payment via the gym's Stripe Connect account (Section 13, 8.6).
  * Status transitions: pending_payment -> active (or pending_approval).

Approved- and invite-only variants are handled by branching on enrollment mode.
"""

from __future__ import annotations

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.emails import templates as emails
from app.core.config import settings
from app.core.constants import (
    ConnectStatus,
    EnrollmentMode,
    MemberStatus,
    PaymentKind,
    PaymentMethod,
    PlanBillingType,
    PlanStatus,
    PlanVisibility,
    PaymentStatus,
    Role,
    SaasStatus,
    SubscriptionStatus,
    VerificationPurpose,
)
from app.core.rate_limit import rate_limiter
from app.core.security import SIGNUP, create_signup_token, hash_password, now_utc, safe_decode, verify_password
from app.core.industry import MoneyMode, get_industry
from app.integrations.email import send_email_safe as send_email
from app.integrations.push import send_push
from app.integrations.stripe_connect import connect_stripe
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.plan import MembershipPlan
from app.models.signup_attempt import SignupAttempt
from app.models.subscription import Subscription
from app.models.user import User
from app.realtime import events
from app.schemas.auth import LoginResponse
from app.services import auth_service, idempotency_service
from app.services import verification_service as verif
from app.services.audit_service import record_audit
from app.services.pricing_service import quote_member_payment


# ----------------------------------------------------------------- helpers
def _is_b2b_office(org: Organization) -> bool:
    """True when the org is an office vertical (money settles by B2B invoice).

    Office onboarding is invite-only — there is no public join-with-code + pay,
    so every self-serve signup entry point must refuse office orgs."""
    try:
        return get_industry(org.industry or "gym").money == MoneyMode.B2B_INVOICE
    except (KeyError, ValueError):
        return False


def _reject_office_self_signup(org: Organization) -> None:
    if _is_b2b_office(org):
        raise HTTPException(
            status_code=403,
            detail="This office only accepts invited seat-holders. "
                   "Ask your office manager for an invitation.",
        )


async def _org_by_code(session: AsyncSession, org_code: str) -> Organization:
    org = (
        await session.execute(
            select(Organization).where(Organization.org_code == org_code.upper())
        )
    ).scalar_one_or_none()
    if org is None:
        raise HTTPException(status_code=404, detail="Invalid org code.")
    return org


def _verify_captcha(token: str | None) -> None:
    """Stub CAPTCHA check (Section 7.3). In production: verify with hCaptcha /
    Turnstile. Here any non-empty token passes; absence is allowed in dev."""

    # Intentionally permissive in dev/stub mode.
    return None


async def _member_for(session: AsyncSession, org_id: str, user_id: str) -> OrganizationMember | None:
    return (
        await session.execute(
            select(OrganizationMember).where(
                OrganizationMember.organization_id == org_id,
                OrganizationMember.user_id == user_id,
            )
        )
    ).scalar_one_or_none()


def issue_signup_token(member: OrganizationMember) -> str:
    return create_signup_token(user_id=member.user_id, org_id=member.organization_id, member_id=member.id)


def require_signup_token(token: str | None, *, org_id: str) -> tuple[str, str]:
    """Return (user_id, member_id) from a valid signup token for this gym.

    The quote and pay steps are unauthenticated, so the account they act on
    comes from this token, never from the email in the request body.
    """

    payload = safe_decode(token or "")
    if (not payload or payload.get("type") != SIGNUP or payload.get("org_id") != org_id
            or not payload.get("sub") or not payload.get("member_id")):
        raise HTTPException(status_code=401, detail="Your signup session expired. Please start again.")
    return payload["sub"], payload["member_id"]


async def _active_member_count(session: AsyncSession, org_id: str) -> int:
    """Count members that occupy a SaaS-tier seat (Section 3.1 member cap).

    Mirrors the billing service's definition: active, grace, and frozen members
    all consume a seat; pending/expired/cancelled/banned do not.
    """

    return int(
        (
            await session.execute(
                select(func.count()).select_from(OrganizationMember).where(
                    OrganizationMember.organization_id == org_id,
                    OrganizationMember.role == "member",
                    OrganizationMember.member_status.in_(
                        [MemberStatus.ACTIVE, MemberStatus.GRACE, MemberStatus.FROZEN]
                    ),
                )
            )
        ).scalar_one()
        or 0
    )


async def _enforce_signup_rate_limits(
    session: AsyncSession, *, org: Organization, email: str, ip: str | None
) -> None:
    """Layered limits (Section 7.2). Org-code cap auto-freezes the code."""

    if org.signup_frozen:
        raise HTTPException(status_code=429, detail="Signups are temporarily frozen for this gym.")

    ip_key = f"signup:ip:{ip or 'unknown'}"
    ok_ip, _ = await rate_limiter.hit(ip_key, settings.signup_max_per_ip_per_hour, 3600)
    if not ok_ip:
        raise HTTPException(status_code=429, detail="Too many signup attempts. Try again later.")

    email_key = f"signup:email:{email.lower()}"
    ok_email, _ = await rate_limiter.hit(email_key, settings.signup_max_per_email_per_day, 86400)
    if not ok_email:
        raise HTTPException(status_code=429, detail="Too many signup attempts for this email today.")

    code_key = f"signup:org:{org.id}"
    ok_org, _ = await rate_limiter.hit(code_key, settings.signup_max_per_org_code_per_day, 86400)
    if not ok_org:
        org.signup_frozen = True
        session.add(org)
        await record_audit(session, action="org.signup_auto_frozen", organization_id=org.id,
                           entity_type="organization", entity_id=org.id)
        raise HTTPException(status_code=429, detail="This gym has reached its daily signup limit.")


# ------------------------------------------------------------- step 1: code
async def start_signup(
    session: AsyncSession, *, org_code: str, captcha_token: str | None, ip: str | None,
    referral_code: str | None = None,
) -> Organization:
    org = await _org_by_code(session, org_code)
    _verify_captcha(captcha_token)
    _reject_office_self_signup(org)
    if referral_code:
        from app.services.referrals_service import validate_code

        await validate_code(session, org_id=org.id, code=referral_code)

    if org.enrollment_mode == EnrollmentMode.INVITE_ONLY:
        raise HTTPException(status_code=403, detail="This gym is invite-only.")
    if not org.checklist_plan_published:
        raise HTTPException(status_code=409, detail="This gym is not accepting signups yet.")
    if org.saas_status in {SaasStatus.SUSPENDED, SaasStatus.READ_ONLY, SaasStatus.CANCELLED}:
        raise HTTPException(status_code=403, detail="This gym is not accepting signups.")

    session.add(SignupAttempt(organization_id=org.id, org_code=org.org_code, ip_address=ip,
                              status="started"))
    return org


# ---------------------------------------------------- step 3: email + verify
async def request_email_verification(
    session: AsyncSession, *, org_code: str, email: str, captcha_token: str | None, ip: str | None
) -> None:
    org = await _org_by_code(session, org_code)
    _verify_captcha(captcha_token)
    _reject_office_self_signup(org)
    await _enforce_signup_rate_limits(session, org=org, email=email, ip=ip)

    # If email already a member of THIS org -> redirect to login (Section 8.3).
    existing_user = (
        await session.execute(select(User).where(User.email == email.lower()))
    ).scalar_one_or_none()
    if existing_user is not None:
        member = await _member_for(session, org.id, existing_user.id)
        if member is not None:
            raise HTTPException(status_code=409, detail="This email is already a member. Please log in.")

    code = await verif.issue_code(
        session, email=email, purpose=VerificationPurpose.EMAIL_VERIFY, organization_id=org.id
    )
    message = emails.verification_code(code, gym=org.name)
    await send_email(email, message.subject, message.text, html_body=message.html)


async def verify_signup_email(
    session: AsyncSession, *, org_code: str, email: str, code: str
) -> None:
    org = await _org_by_code(session, org_code)
    try:
        await verif.verify_and_consume(
            session, email=email, secret=code,
            purpose=VerificationPurpose.EMAIL_VERIFY, organization_id=org.id,
        )
    except verif.VerificationError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ------------------------------------------------------- step 4: password
async def set_password(
    session: AsyncSession, *, org_code: str, email: str, password: str,
    referral_code: str | None = None,
) -> OrganizationMember:
    """Create (or reuse) the user and a pending_payment / pending_approval member."""

    org = await _org_by_code(session, org_code)
    referred_by = None
    if referral_code:
        from app.services.referrals_service import validate_code

        referred_by = await validate_code(session, org_id=org.id, code=referral_code)

    user = (
        await session.execute(select(User).where(User.email == email.lower()))
    ).scalar_one_or_none()
    # Creating or claiming an account needs proof of the email: a code for
    # this gym consumed in the verify step just before (Security Rule #6).
    # An existing verified account proves itself with its password below.
    if (user is None or not user.email_verified) and not await verif.has_recent_consumed(
        session, email=email, purpose=VerificationPurpose.EMAIL_VERIFY, organization_id=org.id,
    ):
        raise HTTPException(status_code=403, detail="Verify your email first.")
    if user is None:
        await auth_service.validate_password_or_raise(password)
        user = User(
            email=email.lower(),
            hashed_password=hash_password(password),
            email_verified=True,
        )
        session.add(user)
        await session.flush()
    else:
        # Existing cross-org user joining a new gym (Section 14 / 17.5). Their
        # account and password already exist: confirm it rather than ignore
        # what they typed (the password is never changed here).
        if user.email_verified and (not user.hashed_password or not verify_password(password, user.hashed_password)):
            raise HTTPException(
                status_code=401,
                detail="This email already has an Acron account. Enter that account's password to join.",
            )
        if user.email_verified and user.mfa_enabled:
            # Joining continues with tokens; an MFA account must sign in
            # with its second factor first and join from inside the app.
            raise HTTPException(
                status_code=401,
                detail="This account uses two-step sign-in. Log in first, then join this gym from the app.",
            )
        if not user.email_verified:
            await auth_service.validate_password_or_raise(password)
            user.hashed_password = hash_password(password)
            user.email_verified = True
            session.add(user)

    if await _member_for(session, org.id, user.id) is not None:
        raise HTTPException(status_code=409, detail="Already a member of this gym.")

    initial_status = (
        MemberStatus.PENDING_APPROVAL
        if org.enrollment_mode == EnrollmentMode.APPROVED
        else MemberStatus.PENDING_PAYMENT
    )
    member = OrganizationMember(
        organization_id=org.id,
        user_id=user.id,
        role=Role.MEMBER,
        member_status=initial_status,
    )
    session.add(member)
    try:
        await session.flush()
    except IntegrityError as exc:
        # Concurrent signup/invite created the membership first. Roll back this
        # request's pending work and report the conflict like the guard would.
        await session.rollback()
        raise HTTPException(status_code=409, detail="Already a member of this gym.") from exc
    if referred_by is not None:
        from app.services.referrals_service import attach_referral

        await attach_referral(session, org_id=org.id, member_id=member.id, referral_code=referred_by)
    await record_audit(session, action="member.signup_account_created", organization_id=org.id,
                       actor_user_id=user.id, entity_type="member", entity_id=member.id)
    if initial_status == MemberStatus.PENDING_APPROVAL:
        # Approved-enrollment gym: alert the owners there's a signup to decide
        # on (Section 8.3). Best-effort fan-out.
        from app.core.constants import NotificationKind
        from app.services.notifications_service import notify_org_owners

        await notify_org_owners(
            session, org_id=org.id, category=NotificationKind.APPROVAL,
            title="New signup awaiting approval",
            body=f"{user.full_name or email} applied to join your gym and is waiting for approval.",
            data={"member_id": member.id},
        )
    return member


async def redeem_invite(
    session: AsyncSession, *, org_code: str, email: str, code: str, password: str
) -> OrganizationMember:
    """Invited member claims their invite (Section 8.4).

    Consumes the single-use MEMBER_INVITE token, verifies the email, sets the
    password, and moves the member from pending_activation to pending_payment so
    they can pick a plan and pay. This is the counterpart to
    ``members_service.invite_member`` / ``resend_invite`` — without it, invite
    codes are issued but never redeemable."""

    org = await _org_by_code(session, org_code)
    await auth_service.validate_password_or_raise(password)

    # Imported members receive a MEMBER_ACTIVATION code; invited members a
    # MEMBER_INVITE code. Both claim the same pending account.
    try:
        await verif.verify_and_consume(
            session, email=email, secret=code,
            purpose=VerificationPurpose.MEMBER_INVITE, organization_id=org.id,
        )
    except verif.VerificationError as invite_error:
        try:
            await verif.verify_and_consume(
                session, email=email, secret=code,
                purpose=VerificationPurpose.MEMBER_ACTIVATION, organization_id=org.id,
            )
        except verif.VerificationError:
            raise HTTPException(status_code=400, detail=str(invite_error))

    user = (
        await session.execute(select(User).where(User.email == email.lower()))
    ).scalar_one_or_none()
    if user is None:
        raise HTTPException(status_code=404, detail="Invited account not found.")
    if user.email_verified:
        # A real, already-claimed account (they belong to another gym, or own
        # one). The invite code can be seen by the inviting gym, so it is not
        # proof of owning the account: never overwrite its password here —
        # require the existing one instead. Otherwise any gym could reset a
        # stranger's password and, via /auth/switch-org, reach all their gyms.
        if not user.hashed_password or not verify_password(password, user.hashed_password):
            raise HTTPException(
                status_code=401,
                detail="This email already has an Acron account. Enter that account's password to accept the invite.",
            )
        if user.mfa_enabled:
            # Accepting continues to a session (pay step), so an account with
            # two-step sign-in must log in with its second factor instead.
            raise HTTPException(
                status_code=401,
                detail="This account uses two-step sign-in. Log in first, then accept the invite from the app.",
            )
    else:
        # Shell account created by the invite itself: claiming sets the password.
        user.hashed_password = hash_password(password)
        user.email_verified = True
        session.add(user)

    member = await _member_for(session, org.id, user.id)
    if member is None:
        raise HTTPException(status_code=404, detail="Invite is not linked to this gym.")
    # Only a not-yet-claimed invite advances. An already-active member redeeming
    # again is a no-op guard.
    if member.member_status == MemberStatus.PENDING_ACTIVATION:
        if _is_b2b_office(org):
            # Office seat-holders are invited with no payment step: redeeming the
            # invite activates the seat immediately (B2B invoicing to their
            # company — the individual never pays).
            member.member_status = MemberStatus.ACTIVE
            if member.joined_at is None:
                member.joined_at = now_utc()
        else:
            member.member_status = await _status_after_activation(session, org.id, member)
            if member.member_status == MemberStatus.ACTIVE and member.joined_at is None:
                member.joined_at = now_utc()
        session.add(member)
    await record_audit(session, action="member.invite_redeemed", organization_id=org.id,
                       actor_user_id=user.id, entity_type="member", entity_id=member.id)
    return member


async def _status_after_activation(session: AsyncSession, org_id: str, member: OrganizationMember) -> MemberStatus:
    """A member imported with a current membership activates straight into it.

    Only an imported (unpaid-here) subscription can exist before activation, so
    its status decides: still running -> active, lapsed -> expired (renew),
    none -> pick a plan and pay.
    """

    sub = (await session.execute(select(Subscription).where(
        Subscription.organization_id == org_id, Subscription.member_id == member.id,
    ).order_by(Subscription.started_at.desc()).limit(1))).scalar_one_or_none()
    if sub is None:
        return MemberStatus.PENDING_PAYMENT
    if sub.status == SubscriptionStatus.ACTIVE and (sub.current_period_end is None or sub.current_period_end > now_utc()):
        return MemberStatus.ACTIVE
    return MemberStatus.EXPIRED


# ------------------------------------------------------- step 5: list plans
async def public_plans(session: AsyncSession, *, org: Organization) -> list[MembershipPlan]:
    from app.services.plans_service import list_public_plans

    return await list_public_plans(session, org_id=org.id)


# --------------------------------------------------------- step 6: pay
async def _activate_membership(
    session: AsyncSession, *, org: Organization, member: OrganizationMember, plan: MembershipPlan,
    payment: Payment,
) -> Subscription:
    """Create the subscription (price snapshot) and flip member to active."""

    from app.services.plan_entitlements import subscription_terms

    period_end, classes_remaining = subscription_terms(plan)

    sub = Subscription(
        organization_id=org.id,
        member_id=member.id,
        plan_id=plan.id,
        status=SubscriptionStatus.ACTIVE,
        price_snapshot=plan.price,  # legacy pricing preserved (Section 6.7)
        currency=plan.currency,
        current_period_end=period_end,
        classes_remaining=classes_remaining,
        credits_allowance=classes_remaining,
        auto_renew=bool(payment.recurring_consent and payment.stripe_payment_method_id
                         and plan.billing_type.value == "recurring"),
        prepaid_value_minor=max(0, int(round((payment.amount - payment.joining_fee_amount) * 100))),
        prepaid_value_at=now_utc(),
    )
    session.add(sub)
    await session.flush()

    member.member_status = MemberStatus.ACTIVE
    if member.family_billing_mode == "shared_plan":
        member.family_owner_member_id = None  # A purchase replaces coverage, not an independently billed household link.
    if member.joined_at is None:
        member.joined_at = now_utc()
    session.add(member)

    from app.services.family_service import sync_family_status

    await sync_family_status(session, org.id, member.id, MemberStatus.ACTIVE)

    # Start the 90-day onboarding journey (#32). Idempotent: a renewal returns
    # the member's existing journey rather than restarting it.
    from app.services import onboarding_service

    await onboarding_service.start_journey(session, org_id=org.id, member_id=member.id)

    # A lapsed member coming back resolves any open win-back (#36).
    from app.services import winback_service

    await winback_service.mark_recovered(
        session, org_id=org.id, member_id=member.id, amount=payment.amount
    )

    payment.subscription_id = sub.id
    session.add(payment)
    return sub


async def finalize_web_signup_payment(session: AsyncSession, payment: Payment) -> None:
    """Activate a paid web signup exactly once after Stripe verifies success."""
    # Confirmation requests and Stripe webhooks can arrive together. Serialize
    # fulfillment on the payment row so both paths cannot create subscriptions.
    locked_payment = (await session.execute(
        select(Payment).where(Payment.id == payment.id).with_for_update()
    )).scalar_one_or_none()
    if locked_payment is None:
        raise HTTPException(status_code=404, detail="Signup payment not found.")
    payment = locked_payment
    if payment.note != "web_member_signup" or payment.subscription_id:
        return
    org = await session.get(Organization, payment.organization_id)
    member = await session.get(OrganizationMember, payment.member_id) if payment.member_id else None
    plan = await session.get(MembershipPlan, payment.plan_id) if payment.plan_id else None
    user = await session.get(User, member.user_id) if member else None
    if not org or not member or not plan or not user:
        raise HTTPException(status_code=409, detail="The signup payment is not linked to an active account and plan.")
    if member.member_status != MemberStatus.PENDING_PAYMENT:
        raise HTTPException(status_code=409, detail="This member is not waiting for signup payment.")
    if payment.recurring_consent and payment.stripe_payment_method_id:
        member.stripe_default_payment_method_id = payment.stripe_payment_method_id
        member.stripe_default_payment_method_type = payment.stripe_payment_method_type
        member.recurring_consent_at = payment.paid_at or now_utc()
        session.add(member)
    await _activate_membership(session, org=org, member=member, plan=plan, payment=payment)
    from app.services.referrals_service import qualify_referral_for_member
    await qualify_referral_for_member(session, org_id=org.id, member_id=member.id)
    await record_audit(session, action="member.activated", organization_id=org.id,
                       actor_user_id=user.id, entity_type="member", entity_id=member.id,
                       metadata={"plan_id": plan.id, "amount": payment.amount})
    await events.membership_changed(org.id, member_id=member.id, status=MemberStatus.ACTIVE.value)
    message = emails.membership_welcome(org.name, name=user.full_name)
    await send_email(user.email, message.subject, message.text, html_body=message.html)
    await send_push(None, "Membership active", f"Welcome to {org.name}!")


async def create_web_signup_payment(session: AsyncSession, *, org_id: str, user_id: str,
                                    plan_id: str, promo_code: str | None = None,
                                    auto_renew: bool = False) -> dict:
    """Prepare the member's first purchase for Stripe Payment Element."""
    member = await _member_for(session, org_id, user_id)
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
    if plan.status.value != "published" or plan.visibility.value != "public":
        raise HTTPException(status_code=409, detail="This plan is not available for public signup.")
    recurring_consent = bool(auto_renew and plan.billing_type.value == "recurring" and plan.auto_renew and plan.price > 0)
    if auto_renew and not recurring_consent:
        raise HTTPException(status_code=422, detail="This plan cannot be set up for automatic renewal.")
    quote = await quote_member_payment(session, org_id=org_id, member_id=member.id,
                                       plan=plan, promo_code=promo_code)
    if recurring_consent and quote.total <= 0:
        raise HTTPException(
            status_code=422,
            detail="Automatic renewal requires a paid first membership term. Turn off automatic renewal to use a fully discounted signup.",
        )
    pending = (await session.execute(select(Payment).where(
        Payment.organization_id == org_id, Payment.member_id == member.id,
        Payment.note == "web_member_signup", Payment.status == PaymentStatus.PENDING,
        Payment.provider.is_(None),
    ).order_by(Payment.created_at.desc()))).scalars().first()
    normalized_promo = quote.promo_code
    if pending and (pending.plan_id != plan.id or pending.promo_code != normalized_promo
                    or pending.recurring_consent != recurring_consent):
        raise HTTPException(status_code=409, detail="A signup payment is already in progress. Finish it before changing plans or discount codes.")
    if pending is None:
        payment = Payment(
            organization_id=org_id, member_id=member.id, plan_id=plan.id,
            kind=PaymentKind.MEMBER_FEE, method=PaymentMethod.CARD,
            status=PaymentStatus.PENDING, amount=quote.total,
            tax_amount=quote.tax_amount, tax_included=quote.tax_included, plan_price_amount=quote.plan_price,
            joining_fee_amount=quote.joining_fee, discount_amount=quote.discount_amount,
            promo_code=normalized_promo, currency=plan.currency,
            note="web_member_signup",
            recurring_consent=recurring_consent,
        )
        session.add(payment)
        await session.flush()
        payment.idempotency_key = f"web-member-signup-{payment.id}"
        session.add(payment)
    else:
        payment = pending

    if payment.amount <= 0:
        payment.status = PaymentStatus.SUCCEEDED
        payment.paid_at = now_utc()
        await finalize_web_signup_payment(session, payment)
        return {"payment_required": False, "payment_id": payment.id, "amount": payment.amount,
                "currency": payment.currency, "status": "active"}
    if org.stripe_connect_status != ConnectStatus.ACTIVE or not org.stripe_connect_account_id:
        raise HTTPException(status_code=409, detail="This gym has not enabled online member payments.")
    user = await session.get(User, user_id)
    customer_id = None
    if recurring_consent:
        try:
            if not member.stripe_customer_id:
                member.stripe_customer_id = await connect_stripe.create_member_customer(
                    connected_account_id=org.stripe_connect_account_id,
                    email=user.email if user else "", member_id=member.id, organization_id=org_id,
                )
                session.add(member)
                await session.flush()
            customer_id = member.stripe_customer_id
        except Exception as exc:
            raise HTTPException(status_code=502, detail="Could not set up secure recurring billing.") from exc
    try:
        intent = await connect_stripe.create_member_intent(
            connected_account_id=org.stripe_connect_account_id,
            amount_cents=int(round(payment.amount * 100)), currency=payment.currency.lower(),
            idempotency_key=payment.idempotency_key or payment.id,
            description=f"{org.name} — {plan.name}",
            metadata={"purpose": "member_signup", "payment_id": payment.id,
                      "member_id": member.id, "organization_id": org_id,
                      "plan_id": plan.id, "auto_renew": str(recurring_consent).lower()},
            customer_id=customer_id, save_for_future=recurring_consent,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not start the secure signup payment.") from exc
    if (intent.amount != int(round(payment.amount * 100))
            or intent.currency.lower() != payment.currency.lower()):
        raise HTTPException(status_code=502, detail="Stripe returned an unexpected signup amount.")
    payment.stripe_payment_intent_id = intent.id
    session.add(payment)
    return {"payment_required": True, "payment_id": payment.id,
            "payment_intent_id": intent.id, "client_secret": intent.client_secret,
            "amount": payment.amount, "currency": payment.currency, "status": intent.status}


async def confirm_web_signup_payment(session: AsyncSession, *, org_id: str, user_id: str,
                                     payment_intent_id: str) -> dict:
    member = await _member_for(session, org_id, user_id)
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    payment = (await session.execute(select(Payment).where(
        Payment.organization_id == org_id, Payment.member_id == member.id,
        Payment.stripe_payment_intent_id == payment_intent_id,
        Payment.note == "web_member_signup",
    ).with_for_update().execution_options(populate_existing=True))).scalar_one_or_none()
    if payment is None:
        raise HTTPException(status_code=404, detail="Signup payment not found.")
    if payment.status == PaymentStatus.SUCCEEDED and payment.subscription_id:
        return {"status": "active", "payment_id": payment.id}
    if payment.status in {PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED}:
        raise HTTPException(status_code=409, detail="This payment has been refunded and cannot be confirmed again.")
    org = await session.get(Organization, org_id)
    if org is None or not org.stripe_connect_account_id:
        raise HTTPException(status_code=409, detail="Gym payment account is unavailable.")
    try:
        intent = await connect_stripe.inspect_member_intent(
            connected_account_id=org.stripe_connect_account_id, intent_id=payment_intent_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not verify the Stripe payment.") from exc
    if (intent is None or intent.amount != int(round(payment.amount * 100))
            or intent.currency.lower() != payment.currency.lower()):
        raise HTTPException(status_code=402, detail="Stripe has not confirmed this payment.")
    if intent.status == "processing":
        return {"status": "processing", "payment_id": payment.id}
    if intent.status != "succeeded":
        raise HTTPException(status_code=402, detail="Stripe has not confirmed this payment.")
    payment.status = PaymentStatus.SUCCEEDED
    payment.paid_at = now_utc()
    payment.stripe_charge_id = intent.charge_id
    payment.stripe_payment_method_type = intent.payment_method_type
    payment.stripe_payment_method_id = intent.payment_method_id
    session.add(payment)
    await finalize_web_signup_payment(session, payment)
    return {"status": "active", "payment_id": payment.id}


async def _member_subscription_for_billing(session: AsyncSession, *, org_id: str, user_id: str):
    member = await _member_for(session, org_id, user_id)
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    sub = (await session.execute(select(Subscription).where(
        Subscription.organization_id == org_id,
        Subscription.member_id == member.id,
        Subscription.status.in_([SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE]),
    ).order_by(Subscription.started_at.desc()).with_for_update())).scalars().first()
    if sub is None:
        raise HTTPException(status_code=409, detail="An active recurring membership is required.")
    plan = await session.get(MembershipPlan, sub.plan_id)
    if plan is None or plan.billing_type.value != "recurring" or not plan.auto_renew:
        raise HTTPException(status_code=409, detail="This plan does not support automatic renewal.")
    return member, sub, plan


async def recurring_billing_status(session: AsyncSession, *, org_id: str, user_id: str) -> dict:
    member = await _member_for(session, org_id, user_id)
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    sub = (await session.execute(select(Subscription).where(
        Subscription.organization_id == org_id, Subscription.member_id == member.id,
        Subscription.status.in_([SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE]),
    ).order_by(Subscription.started_at.desc()))).scalars().first()
    plan = await session.get(MembershipPlan, sub.plan_id) if sub else None
    if sub and plan:
        from app.services.recurring_billing_service import _renewal_amount_cents
        renewal_amount = _renewal_amount_cents(sub, plan)[0] / 100
    else:
        renewal_amount = None
    return {
        "eligible": bool(sub and plan and plan.billing_type.value == "recurring" and plan.auto_renew),
        "active": bool(sub and sub.auto_renew and not sub.cancel_at_period_end),
        "cancel_at_period_end": bool(sub and sub.cancel_at_period_end),
        "has_payment_method": bool(member.stripe_customer_id and member.stripe_default_payment_method_id),
        "payment_method_type": member.stripe_default_payment_method_type,
        "status": sub.status.value if sub else None,
        "next_renewal_at": sub.current_period_end if sub and sub.auto_renew else None,
        "next_retry_at": sub.next_renewal_attempt_at if sub and sub.status == SubscriptionStatus.GRACE else None,
        "retry_attempts_remaining": max(0, 3 - sub.renewal_attempt_count) if sub else 0,
        "renewal_amount": renewal_amount,
        "currency": sub.currency if sub else None,
        "cycle_length": plan.cycle_length if plan else None,
        "cycle_unit": plan.cycle_unit if plan else None,
    }


async def create_recurring_setup_intent(session: AsyncSession, *, org_id: str, user_id: str) -> dict:
    member, _, _ = await _member_subscription_for_billing(session, org_id=org_id, user_id=user_id)
    org = await session.get(Organization, org_id)
    user = await session.get(User, user_id)
    if not org or org.stripe_connect_status != ConnectStatus.ACTIVE or not org.stripe_connect_account_id:
        raise HTTPException(status_code=409, detail="This gym has not enabled online member payments.")
    if not user:
        raise HTTPException(status_code=404, detail="Member account not found.")
    try:
        if not member.stripe_customer_id:
            member.stripe_customer_id = await connect_stripe.create_member_customer(
                connected_account_id=org.stripe_connect_account_id,
                email=user.email, member_id=member.id, organization_id=org_id,
            )
            session.add(member)
            await session.flush()
        return await connect_stripe.create_member_setup_intent(
            connected_account_id=org.stripe_connect_account_id,
            customer_id=member.stripe_customer_id,
            member_id=member.id, organization_id=org_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not open secure payment-method setup.") from exc


async def confirm_recurring_setup(
    session: AsyncSession, *, org_id: str, user_id: str, setup_intent_id: str,
) -> dict:
    member, sub, _ = await _member_subscription_for_billing(session, org_id=org_id, user_id=user_id)
    org = await session.get(Organization, org_id)
    if not org or not org.stripe_connect_account_id or not member.stripe_customer_id:
        raise HTTPException(status_code=409, detail="Recurring billing is not configured for this gym.")
    try:
        setup = await connect_stripe.inspect_member_setup_intent(
            connected_account_id=org.stripe_connect_account_id,
            setup_intent_id=setup_intent_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not verify the payment-method setup.") from exc
    if (not setup or setup["status"] != "succeeded"
            or setup["customer_id"] != member.stripe_customer_id
            or setup["member_id"] != member.id
            or setup["organization_id"] != org_id
            or not setup["payment_method_id"]):
        raise HTTPException(status_code=402, detail="Stripe has not confirmed the reusable payment method.")
    member.stripe_default_payment_method_id = setup["payment_method_id"]
    member.stripe_default_payment_method_type = setup["payment_method_type"]
    member.recurring_consent_at = now_utc()
    member.stripe_recurring_setup_intent_id = setup_intent_id
    sub.auto_renew = True
    sub.renewal_attempt_count = 0
    sub.next_renewal_attempt_at = now_utc() if sub.status == SubscriptionStatus.GRACE else None
    session.add(member)
    session.add(sub)
    await record_audit(session, action="member.recurring_billing_enabled",
                       organization_id=org_id, actor_user_id=user_id,
                       entity_type="subscription", entity_id=sub.id,
                       metadata={"setup_intent_id": setup_intent_id})
    return {"active": True, "status": sub.status.value,
            "retry_scheduled": sub.status == SubscriptionStatus.GRACE}


async def pay_and_activate(
    session: AsyncSession,
    *,
    org_code: str,
    email: str,
    plan_id: str,
    idempotency_key: str,
    signup_token: str,
    promo_code: str | None = None,
    ip: str | None = None,
) -> LoginResponse:
    """Step 6 — idempotent member payment -> activation -> logged in.

    Money flows into the gym's Connect account; the platform never touches it
    (Security Rule #3). The same idempotency key is claimed server-side and
    passed to Stripe (Section 13.5).
    """

    org = await _org_by_code(session, org_code)
    user_id, member_id = require_signup_token(signup_token, org_id=org.id)
    user = await session.get(User, user_id)
    member = await session.get(OrganizationMember, member_id)
    if (user is None or member is None or member.user_id != user.id or member.organization_id != org.id
            or user.email != email.lower()):
        raise HTTPException(status_code=401, detail="Your signup session expired. Please start again.")
    if member.member_status == MemberStatus.PENDING_APPROVAL:
        raise HTTPException(status_code=403, detail="Awaiting admin approval before payment.")
    # Only the authenticated, unbanned member may replay a completed signup.
    if member.role != Role.MEMBER or member.banned:
        raise HTTPException(status_code=409, detail="Please log in to manage this membership.")

    claim = await idempotency_service.claim(
        session, key=idempotency_key, endpoint="POST /memberships/pay",
        body={"org_code": org_code, "email": email, "plan_id": plan_id,
              "promo_code": promo_code.strip().upper() if promo_code else None},
        organization_id=org.id, user_id=user.id,
    )
    if not claim.claimed:
        if member.member_status != MemberStatus.ACTIVE:
            raise HTTPException(status_code=409, detail="Please log in to manage this membership.")
        access, refresh = await auth_service.create_session(
            session, user=user, org_id=org.id, role=Role.MEMBER, ip=ip
        )
        return LoginResponse(
            access_token=access, refresh_token=refresh, organization_id=org.id,
            role=Role.MEMBER.value, member_status=member.member_status.value,
            user=auth_service.login_user_payload(user, org.id, Role.MEMBER, member),
        )

    if member.member_status not in {MemberStatus.PENDING_PAYMENT, MemberStatus.EXPIRED}:
        raise HTTPException(status_code=409, detail="Please log in to manage this membership.")

    plan = await session.get(MembershipPlan, plan_id)
    if (plan is None or plan.organization_id != org.id or plan.status != PlanStatus.PUBLISHED
            or plan.visibility != PlanVisibility.PUBLIC):
        raise HTTPException(status_code=404, detail="Plan not found.")

    if org.member_cap is not None and await _active_member_count(session, org.id) >= org.member_cap:
        raise HTTPException(
            status_code=402,
            detail="This gym has reached its member capacity. Please contact the gym.",
        )

    quote = await quote_member_payment(
        session, org_id=org.id, member_id=member.id, plan=plan, promo_code=promo_code,
    )
    if quote.total > 0 and org.stripe_connect_status != ConnectStatus.ACTIVE:
        await idempotency_service.fail(session, claim.record, code=402,
                                       body='{"detail":"Gym cannot accept payments yet."}')
        raise HTTPException(status_code=402, detail="This gym cannot accept payments yet.")

    amount = quote.total
    result = None
    if amount > 0:
        result = await connect_stripe.charge_member(
            connected_account_id=org.stripe_connect_account_id,
            amount_cents=int(round(amount * 100)),
            currency=plan.currency.lower(),
            idempotency_key=idempotency_key,
            description=f"{org.name} — {plan.name}",
        )

    payment = Payment(
        organization_id=org.id,
        member_id=member.id,
        plan_id=plan.id,
        kind=PaymentKind.MEMBER_FEE,
        method=PaymentMethod.CARD,
        status=PaymentStatus.SUCCEEDED if result is None or result.status == "succeeded" else PaymentStatus.FAILED,
        amount=amount,
        tax_amount=quote.tax_amount, tax_included=quote.tax_included,
        plan_price_amount=quote.plan_price,
        joining_fee_amount=quote.joining_fee,
        discount_amount=quote.discount_amount,
        promo_code=quote.promo_code,
        currency=plan.currency,
        stripe_payment_intent_id=result.id if result else None,
        stripe_charge_id=result.charge_id if result else None,
        idempotency_key=idempotency_key,
        paid_at=now_utc() if result is None or result.status == "succeeded" else None,
    )
    session.add(payment)
    await session.flush()

    if result is not None and result.status != "succeeded":
        await idempotency_service.fail(session, claim.record, code=402,
                                       body='{"detail":"Payment failed."}')
        raise HTTPException(status_code=402, detail="Payment failed. Please retry.")

    await _activate_membership(session, org=org, member=member, plan=plan, payment=payment)
    from app.services.referrals_service import qualify_referral_for_member

    await qualify_referral_for_member(session, org_id=org.id, member_id=member.id)
    await record_audit(session, action="member.activated", organization_id=org.id,
                       actor_user_id=user.id, entity_type="member", entity_id=member.id,
                       metadata={"plan_id": plan.id, "amount": amount})
    await events.membership_changed(org.id, member_id=member.id, status=MemberStatus.ACTIVE.value)
    message = emails.membership_welcome(org.name, name=user.full_name)
    await send_email(email, message.subject, message.text, html_body=message.html)
    await send_push(None, "Membership active", f"Welcome to {org.name}!")

    from app.core.constants import NotificationKind
    from app.services.notifications_service import create_notification

    await create_notification(
        session, org_id=org.id, recipient_user_id=user.id, category=NotificationKind.MEMBERSHIP,
        title=f"Welcome to {org.name}!",
        body=f"Your {plan.name} membership is active. Let's get started.",
        data={"plan_id": plan.id, "amount": amount, "currency": plan.currency},
    )

    access, refresh = await auth_service.create_session(
        session, user=user, org_id=org.id, role=Role.MEMBER, ip=ip
    )
    response = LoginResponse(
        access_token=access, refresh_token=refresh, organization_id=org.id,
        role=Role.MEMBER.value, member_status=MemberStatus.ACTIVE.value,
        user=auth_service.login_user_payload(user, org.id, Role.MEMBER, member),
    )
    await idempotency_service.complete(session, claim.record, code=200,
                                       body=response.model_dump_json())
    return response


# ------------------------------------------------------- step 7: profile
async def complete_profile(
    session: AsyncSession, *, org_id: str, user_id: str, full_name: str,
    photo_url: str | None, phone: str | None, emergency_contact: str | None,
) -> OrganizationMember:
    member = await _member_for(session, org_id, user_id)
    if member is None:
        raise HTTPException(status_code=404, detail="Membership not found.")
    user = await session.get(User, user_id)
    if user and full_name:
        user.full_name = full_name
        session.add(user)
    member.photo_url = photo_url
    member.phone = phone
    member.emergency_contact = emergency_contact
    member.profile_complete = True
    session.add(member)
    return member


# ------------------------------------------------- member-initiated renewal
# A member whose membership is running, in grace, expired, or cancelled pays
# the gym again from the app. Unlike signup it never creates a second running
# membership: paying while a term on the same plan is still running buys the
# next term, starting when the current one ends.
MANUAL_RENEWAL_NOTE = "member_manual_renewal"
_RENEWABLE = {MemberStatus.ACTIVE, MemberStatus.GRACE, MemberStatus.EXPIRED, MemberStatus.CANCELLED}


async def renewal_options(session: AsyncSession, *, org_id: str, user_id: str) -> dict:
    """Plans the member can renew on, their current plan first, with quotes."""

    member = await _member_for(session, org_id, user_id)
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    current = (await session.execute(select(Subscription).where(
        Subscription.organization_id == org_id, Subscription.member_id == member.id,
    ).order_by(Subscription.started_at.desc()).limit(1))).scalar_one_or_none()
    plans = (await session.execute(select(MembershipPlan).where(
        MembershipPlan.organization_id == org_id, MembershipPlan.status == PlanStatus.PUBLISHED,
        MembershipPlan.visibility.in_([PlanVisibility.PUBLIC, PlanVisibility.MEMBERS_ONLY]),
        MembershipPlan.billing_type != PlanBillingType.DROP_IN,
    ))).scalars().all()
    current_plan_id = current.plan_id if current else None
    plans = sorted(plans, key=lambda p: (p.id != current_plan_id, p.price))
    out = []
    for plan in plans:
        quote = await quote_member_payment(session, org_id=org_id, member_id=member.id, plan=plan)
        out.append({"plan_id": plan.id, "name": plan.name, "billing_type": plan.billing_type.value,
                    "total": quote.total, "currency": quote.currency, "is_current": plan.id == current_plan_id})
    from app.services import safepay_service

    return {
        "member_status": member.member_status.value,
        "current_period_end": current.current_period_end if current else None,
        "plans": out,
        "safepay_available": await safepay_service.is_available(session, org_id),
    }


async def create_renewal_payment(session: AsyncSession, *, org_id: str, user_id: str, plan_id: str) -> dict:
    """Prepare a card payment for the member's next term on the gym's Stripe account."""

    member = await _member_for(session, org_id, user_id)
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
    if org.stripe_connect_status != ConnectStatus.ACTIVE or not org.stripe_connect_account_id:
        raise HTTPException(status_code=409, detail="This gym does not take card payments in the app yet. Pay at the front desk or upload a receipt.")
    quote = await quote_member_payment(session, org_id=org_id, member_id=member.id, plan=plan)
    if quote.total <= 0:
        raise HTTPException(status_code=422, detail="This plan has nothing to pay. Ask your gym to renew it for you.")

    pending = (await session.execute(select(Payment).where(
        Payment.organization_id == org_id, Payment.member_id == member.id,
        Payment.note == MANUAL_RENEWAL_NOTE, Payment.status == PaymentStatus.PENDING,
        Payment.provider.is_(None),
    ).order_by(Payment.created_at.desc()).with_for_update())).scalars().first()
    if pending is not None and (pending.plan_id != plan.id or round(pending.amount, 2) != round(quote.total, 2)):
        # A different plan or price: retire the stale attempt rather than charge it.
        pending.status = PaymentStatus.FAILED
        session.add(pending)
        pending = None
    if pending is None:
        payment = Payment(
            organization_id=org_id, member_id=member.id, plan_id=plan.id,
            kind=PaymentKind.MEMBER_FEE, method=PaymentMethod.CARD, status=PaymentStatus.PENDING,
            amount=quote.total, tax_amount=quote.tax_amount, tax_included=quote.tax_included,
            plan_price_amount=quote.plan_price, joining_fee_amount=quote.joining_fee,
            discount_amount=quote.discount_amount, currency=plan.currency, note=MANUAL_RENEWAL_NOTE,
        )
        session.add(payment)
        await session.flush()
        payment.idempotency_key = f"member-renewal-{payment.id}"
        session.add(payment)
    else:
        payment = pending
    try:
        intent = await connect_stripe.create_member_intent(
            connected_account_id=org.stripe_connect_account_id,
            amount_cents=int(round(payment.amount * 100)), currency=payment.currency.lower(),
            idempotency_key=payment.idempotency_key or payment.id,
            description=f"{org.name} — {plan.name} renewal",
            metadata={"purpose": "member_renewal", "payment_id": payment.id, "member_id": member.id,
                      "organization_id": org_id, "plan_id": plan.id},
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not start the secure payment.") from exc
    if intent.amount != int(round(payment.amount * 100)) or intent.currency.lower() != payment.currency.lower():
        raise HTTPException(status_code=502, detail="Stripe returned an unexpected amount.")
    payment.stripe_payment_intent_id = intent.id
    session.add(payment)
    return {"payment_id": payment.id, "payment_intent_id": intent.id, "client_secret": intent.client_secret,
            "connected_account_id": org.stripe_connect_account_id, "merchant_name": org.name,
            "amount": payment.amount, "currency": payment.currency}


async def confirm_renewal_payment(session: AsyncSession, *, org_id: str, user_id: str,
                                  payment_intent_id: str) -> dict:
    """Ask Stripe whether the renewal was paid; extend the membership if so."""

    member = await _member_for(session, org_id, user_id)
    if member is None or member.role != Role.MEMBER:
        raise HTTPException(status_code=404, detail="Member account not found.")
    payment = (await session.execute(select(Payment).where(
        Payment.organization_id == org_id, Payment.member_id == member.id,
        Payment.stripe_payment_intent_id == payment_intent_id, Payment.note == MANUAL_RENEWAL_NOTE,
    ).with_for_update().execution_options(populate_existing=True))).scalar_one_or_none()
    if payment is None:
        raise HTTPException(status_code=404, detail="Renewal payment not found.")
    if payment.status == PaymentStatus.SUCCEEDED and payment.subscription_id:
        return await _renewal_result(session, payment)
    if payment.status in {PaymentStatus.REFUNDED, PaymentStatus.PARTIALLY_REFUNDED, PaymentStatus.FAILED}:
        raise HTTPException(status_code=409, detail="This payment can no longer be confirmed.")
    org = await session.get(Organization, org_id)
    try:
        intent = await connect_stripe.inspect_member_intent(
            connected_account_id=org.stripe_connect_account_id, intent_id=payment_intent_id,
        )
    except Exception as exc:
        raise HTTPException(status_code=502, detail="Could not verify the Stripe payment.") from exc
    if (intent is None or intent.amount != int(round(payment.amount * 100))
            or intent.currency.lower() != payment.currency.lower()):
        raise HTTPException(status_code=402, detail="Stripe has not confirmed this payment.")
    if intent.status == "processing":
        return {"status": "processing", "payment_id": payment.id}
    if intent.status != "succeeded":
        raise HTTPException(status_code=402, detail="Stripe has not confirmed this payment.")
    payment.status = PaymentStatus.SUCCEEDED
    payment.paid_at = now_utc()
    payment.stripe_charge_id = intent.charge_id
    payment.stripe_payment_method_type = intent.payment_method_type
    payment.stripe_payment_method_id = intent.payment_method_id
    session.add(payment)
    # The finalizer re-reads the payment under a row lock; write first so it sees "succeeded".
    await session.flush()
    await finalize_manual_renewal(session, payment)
    return await _renewal_result(session, payment)


async def _renewal_result(session: AsyncSession, payment: Payment) -> dict:
    sub = await session.get(Subscription, payment.subscription_id) if payment.subscription_id else None
    return {"status": "active", "payment_id": payment.id,
            "current_period_end": sub.current_period_end if sub else None}


async def finalize_manual_renewal(session: AsyncSession, payment: Payment) -> None:
    """Apply a paid renewal once (the app's confirm and Stripe's webhook may race)."""

    locked = (await session.execute(select(Payment).where(Payment.id == payment.id).with_for_update()
                                    .execution_options(populate_existing=True))).scalar_one()
    if locked.note != MANUAL_RENEWAL_NOTE or locked.subscription_id or locked.status != PaymentStatus.SUCCEEDED:
        return
    org = await session.get(Organization, locked.organization_id)
    member = await session.get(OrganizationMember, locked.member_id) if locked.member_id else None
    plan = await session.get(MembershipPlan, locked.plan_id) if locked.plan_id else None
    if not org or not member or not plan:
        raise HTTPException(status_code=409, detail="The renewal is not linked to a member and plan.")

    from app.services.plan_entitlements import subscription_terms

    now = now_utc()
    running = (await session.execute(select(Subscription).where(
        Subscription.organization_id == org.id, Subscription.member_id == member.id,
        Subscription.plan_id == plan.id,
        Subscription.status.in_([SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE]),
    ).order_by(Subscription.started_at.desc()).limit(1).with_for_update())).scalar_one_or_none()
    if running is not None and (running.current_period_end is None or running.current_period_end > now):
        period_end, classes_added = subscription_terms(plan, at=running.current_period_end or now)
        if plan.billing_type == PlanBillingType.ONE_TIME_PACK:
            running.classes_remaining = (running.classes_remaining or 0) + (classes_added or 0)
            running.credits_allowance = (running.credits_allowance or 0) + (classes_added or 0)
            if period_end is not None and running.current_period_end is not None:
                period_end = max(period_end, running.current_period_end)
        running.current_period_end = period_end
        running.status = SubscriptionStatus.ACTIVE
        running.grace_until = None
        session.add(running)
        locked.subscription_id = running.id
        session.add(locked)
        member.member_status = MemberStatus.ACTIVE
        session.add(member)
        from app.services import winback_service
        await winback_service.mark_recovered(session, org_id=org.id, member_id=member.id, amount=locked.amount)
    else:
        # Lapsed, cancelled, or a different plan: a fresh term from today.
        await _activate_membership(session, org=org, member=member, plan=plan, payment=locked)
    await record_audit(session, action="member.renewed", organization_id=org.id, actor_user_id=member.user_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"payment_id": locked.id, "plan_id": plan.id, "amount": locked.amount,
                                 "extended_existing": running is not None and locked.subscription_id == running.id})
    await events.membership_changed(org.id, member_id=member.id, status=MemberStatus.ACTIVE.value)
