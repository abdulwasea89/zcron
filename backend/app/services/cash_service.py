"""Cash payment logging & reconciliation (Section 11).

Front-desk/manager/owner log offline payments, which activate the member and
generate a receipt PDF (Section 11.1). End-of-day reconciliation compares the
system's cash total against a counted total; discrepancies are logged with the
staff member's name, and 3 discrepancies in 30 days alerts the owner
(Security Rule #9, Section 11.2).
"""

from __future__ import annotations

from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException
from sqlalchemy import Numeric, cast, func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.emails import templates as emails
from app.core.constants import (
    MemberStatus,
    NotificationKind,
    PaymentKind,
    PaymentMethod,
    PaymentStatus,
    PlanBillingType,
    Role,
    SubscriptionStatus,
)
from app.core.security import now_utc
from app.integrations.email import send_email_safe as send_email
from app.integrations.push import send_push
from app.models.cash import CashReconciliation
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.payment_refund import PaymentRefund
from app.models.plan import MembershipPlan
from app.models.subscription import Subscription
from app.models.user import User
from app.realtime import events
from app.schemas.cash import CashPaymentLog
from app.services.audit_service import record_audit
from app.services.notifications_service import create_notification
from app.services.pricing_service import quote_member_payment
from app.utils.pdf import render_receipt_pdf

# 3 discrepancies within 30 days triggers an owner alert (Section 11.2).
DISCREPANCY_ALERT_THRESHOLD = 3
DISCREPANCY_WINDOW_DAYS = 30
# A second payment for the same member and plan this soon is usually the same
# payment entered twice; staff must confirm it.
DUPLICATE_WINDOW = timedelta(minutes=15)
# Reconciliations are rounded to cents; any non-zero cent is a discrepancy.
DISCREPANCY_TOLERANCE = 0.009


async def log_cash_payment(
    session: AsyncSession, *, org_id: str, data: CashPaymentLog, staff_user_id: str
) -> tuple[Payment, OrganizationMember, str]:
    """Record an offline payment and activate the member. Returns (payment, member, pdf_url)."""

    member = await session.get(OrganizationMember, data.member_id)
    if member is None or member.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Member not found.")
    plan = await session.get(MembershipPlan, data.plan_id)
    if plan is None or plan.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Plan not found.")
    quote = await quote_member_payment(
        session, org_id=org_id, member_id=member.id, plan=plan, promo_code=data.promo_code,
    )
    if round(data.amount, 2) != quote.total:
        raise HTTPException(status_code=422, detail=f"Amount must match the current quote: {plan.currency} {quote.total:.2f}.")

    # Each submit carries a fresh idempotency key, so retyping a payment that
    # already went through is not caught by idempotency. Ask before recording a
    # second payment for the same member and plan within minutes.
    if not data.confirm_duplicate:
        recent = (await session.execute(select(Payment).where(
            Payment.organization_id == org_id, Payment.member_id == member.id, Payment.plan_id == plan.id,
            Payment.status.in_([PaymentStatus.SUCCEEDED, PaymentStatus.PENDING]),
            Payment.created_at >= now_utc() - DUPLICATE_WINDOW,
        ).order_by(Payment.created_at.desc()).limit(1))).scalar_one_or_none()
        if recent is not None:
            minutes = max(1, int((now_utc() - recent.created_at).total_seconds() // 60))
            raise HTTPException(status_code=409, detail=(
                f"Possible duplicate: {recent.currency} {recent.amount:,.2f} for {plan.name} was recorded for this "
                f"member {minutes} minute(s) ago. Check the payment history. If this is a separate payment, confirm it."))

    if data.payer_shares:
        if plan.audience != "family" or member.family_owner_member_id:
            raise HTTPException(status_code=422, detail="Split payments require the family plan holder.")
        for share in data.payer_shares:
            payer = await session.get(OrganizationMember, share.member_id)
            if (payer is None or payer.organization_id != org_id or payer.role != Role.MEMBER
                    or payer.banned or (payer.id != member.id and payer.family_owner_member_id != member.id)):
                raise HTTPException(status_code=422, detail="Every payer must belong to this family in this gym.")

    payment = Payment(
        organization_id=org_id,
        member_id=member.id,
        plan_id=plan.id,
        kind=PaymentKind.MEMBER_FEE,
        method=data.method,
        status=PaymentStatus.SUCCEEDED,
        amount=quote.total,
        tax_amount=quote.tax_amount, tax_included=quote.tax_included,
        plan_price_amount=quote.plan_price,
        joining_fee_amount=quote.joining_fee,
        discount_amount=quote.discount_amount,
        promo_code=quote.promo_code,
        currency=plan.currency,
        logged_by=staff_user_id,
        note=data.note,
        paid_at=now_utc(),
        payer_contributions=[{"member_id": share.member_id, "amount": str(share.amount)} for share in data.payer_shares],
    )
    session.add(payment)
    await session.flush()

    # Activate or extend the membership. Paying again while a membership on
    # the same plan is still running buys the next term: it starts when the
    # current one ends instead of overlapping it.
    from app.services.plan_entitlements import subscription_terms

    now = now_utc()
    running = (await session.execute(select(Subscription).where(
        Subscription.organization_id == org_id, Subscription.member_id == member.id,
        Subscription.plan_id == plan.id,
        Subscription.status.in_([SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE]),
    ).order_by(Subscription.started_at.desc()).limit(1).with_for_update())).scalar_one_or_none()
    if running is not None and running.current_period_end is not None and running.current_period_end <= now:
        running = None  # already lapsed: start a fresh term from today
    if running is not None:
        start = running.current_period_end or now
        period_end, classes_added = subscription_terms(plan, at=start)
        if plan.billing_type == PlanBillingType.ONE_TIME_PACK:
            running.classes_remaining = (running.classes_remaining or 0) + (classes_added or 0)
            running.credits_allowance = (running.credits_allowance or 0) + (classes_added or 0)
            if period_end is not None and running.current_period_end is not None:
                period_end = max(period_end, running.current_period_end)
        running.current_period_end = period_end
        running.status = SubscriptionStatus.ACTIVE
        running.grace_until = None
        session.add(running)
        sub = running
    else:
        period_end, classes_remaining = subscription_terms(plan)
        sub = Subscription(
            organization_id=org_id,
            member_id=member.id,
            plan_id=plan.id,
            status=SubscriptionStatus.ACTIVE,
            price_snapshot=plan.price,
            currency=plan.currency,
            current_period_end=period_end,
            classes_remaining=classes_remaining,
            credits_allowance=classes_remaining,
        )
        session.add(sub)
    await session.flush()
    payment.subscription_id = sub.id
    session.add(payment)

    member.member_status = MemberStatus.ACTIVE
    if member.family_billing_mode == "shared_plan":
        member.family_owner_member_id = None  # A purchase replaces coverage, not an independently billed household link.
    if member.joined_at is None:
        member.joined_at = now_utc()
    session.add(member)

    from app.services.family_service import sync_family_status

    await sync_family_status(session, org_id, member.id, MemberStatus.ACTIVE)

    from app.services.referrals_service import qualify_referral_for_member

    await qualify_referral_for_member(session, org_id=org_id, member_id=member.id)

    # Start the 90-day onboarding journey (#32). Idempotent per member.
    from app.services import onboarding_service, winback_service

    await onboarding_service.start_journey(session, org_id=org_id, member_id=member.id)
    # A lapsed member paying in the gym resolves any open win-back (#36).
    await winback_service.mark_recovered(
        session, org_id=org_id, member_id=member.id, amount=data.amount
    )

    # Receipt PDF (Section 11.1 step "Receipt PDF auto-generated"). The document
    # is rendered on demand from the payment row rather than stored, so the
    # download link stays valid without an object store in the loop.
    user = await session.get(User, member.user_id)
    pdf_url = f"/cash/payments/{payment.id}/receipt"

    await record_audit(session, action="cash.payment_logged", organization_id=org_id,
                       actor_user_id=staff_user_id, entity_type="payment", entity_id=payment.id,
                       new_values={"amount": data.amount, "method": data.method.value,
                                   "member_id": member.id},
                       metadata={"subscription_id": sub.id, "extended_existing": running is not None,
                                 "confirmed_duplicate": data.confirm_duplicate})

    end_str = period_end.date().isoformat() if period_end else "—"
    if user:
        gym = await session.get(Organization, org_id)
        message = emails.payment_recorded(gym=gym.name, amount=f"{plan.currency} {data.amount:,.2f}",
                                          active_until=end_str)
        await send_email(user.email, message.subject, message.text, html_body=message.html)
    await send_push(None, "Payment recorded",
                    f"Your payment of {plan.currency} {data.amount:.2f} has been recorded. "
                    f"Membership active until {end_str}.")

    await create_notification(
        session, org_id=org_id, recipient_user_id=member.user_id, category=NotificationKind.PAYMENT,
        title="Payment recorded",
        body=f"Your payment of {plan.currency} {data.amount:.2f} was recorded. "
             f"Membership active until {end_str}.",
        data={"payment_id": payment.id, "amount": data.amount, "currency": plan.currency},
    )

    await events.payment_recorded(org_id, payment_id=payment.id, member_id=member.id)
    await events.membership_changed(org_id, member_id=member.id, status=MemberStatus.ACTIVE.value)
    return payment, member, pdf_url


async def render_receipt(session: AsyncSession, *, org_id: str, payment_id: str) -> tuple[bytes, str]:
    """Build the receipt PDF for an offline payment. Returns (pdf_bytes, filename)."""

    payment = await session.get(Payment, payment_id)
    if payment is None or payment.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Payment not found.")

    member = await session.get(OrganizationMember, payment.member_id) if payment.member_id else None
    user = await session.get(User, member.user_id) if member else None
    plan = await session.get(MembershipPlan, payment.plan_id) if payment.plan_id else None
    org = await session.get(Organization, org_id)

    valid_until = None
    if payment.subscription_id:
        sub = await session.get(Subscription, payment.subscription_id)
        if sub and sub.current_period_end:
            valid_until = sub.current_period_end.date().isoformat()

    logged_by = payment.logged_by or "—"
    if payment.logged_by:
        staff = await session.get(User, payment.logged_by)
        if staff:
            logged_by = staff.full_name or staff.email

    paid_at = (payment.paid_at or payment.created_at)
    payer_notes = []
    for share in payment.payer_contributions:
        payer = await session.get(OrganizationMember, share["member_id"])
        if payer and payer.organization_id == org_id:
            payer_user = await session.get(User, payer.user_id)
            payer_name = payer.display_name or (payer_user.full_name or payer_user.email if payer_user else "Family member")
            payer_notes.append(f"{payer_name}: {payment.currency} {share['amount']}")
    receipt_note = "\n".join(filter(None, [payment.note, "Family payer shares: " + "; ".join(payer_notes) if payer_notes else None]))
    pdf = render_receipt_pdf(
        gym_name=org.name if org else "Gym",
        gym_address=org.address if org else None,
        receipt_no=payment.id[:12].upper(),
        paid_at=paid_at.strftime("%d %b %Y") if paid_at else "—",
        member_name=(user.full_name or user.email) if user else "Member",
        member_email=user.email if user else "—",
        plan_name=plan.name if plan else "Membership payment",
        amount=payment.amount,
        currency=payment.currency,
        method=payment.method.value.replace("_", " ").title(),
        logged_by=logged_by,
        valid_until=valid_until,
        note=receipt_note or None,
        plan_price=payment.plan_price_amount,
        joining_fee=payment.joining_fee_amount,
        discount=payment.discount_amount,
        tax=payment.tax_amount,
        tax_included=payment.tax_included,
        promo_code=payment.promo_code,
    )
    return pdf, f"receipt-{payment.id[:12]}.pdf"


async def search_members(
    session: AsyncSession, *, org_id: str, q: str | None = None, limit: int = 50,
    role: Role | None = None,
) -> list[tuple[OrganizationMember, User]]:
    """Search tenant records by name/email, optionally limited to a role."""

    stmt = (
        select(OrganizationMember, User)
        .join(User, User.id == OrganizationMember.user_id)
        .where(OrganizationMember.organization_id == org_id)
    )
    if role is not None:
        stmt = stmt.where(OrganizationMember.role == role)
    if q:
        pattern = f"%{q.strip().lower()}%"
        stmt = stmt.where(
            User.full_name.ilike(pattern) | User.email.ilike(pattern)
        )
    stmt = stmt.order_by(User.full_name, User.email).limit(max(1, min(limit, 200)))
    rows = (await session.execute(stmt)).all()
    return [(m, u) for m, u in rows]


async def _system_cash_total(
    session: AsyncSession, *, org_id: str, business_date: date, currency: str | None = None,
) -> float:
    """Cash received less recorded cash refunds on the gym's local business day."""
    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Workspace not found.")
    if business_date == date.max:
        raise HTTPException(status_code=422, detail="Choose an earlier business date.")
    currency = (currency or org.default_currency).upper()
    try:
        zone = ZoneInfo(org.timezone or "UTC")
    except (ZoneInfoNotFoundError, ValueError):
        zone = ZoneInfo("UTC")
    start, end = (
        datetime.combine(day, time.min, zone).astimezone(timezone.utc).replace(tzinfo=None)
        for day in (business_date, business_date + timedelta(days=1))
    )
    money_type = Numeric(18, 2)
    paid_at = func.coalesce(Payment.paid_at, Payment.created_at)
    gross = (await session.execute(select(func.coalesce(func.sum(cast(Payment.amount, money_type)), 0)).where(
        Payment.organization_id == org_id, Payment.currency == currency,
        Payment.method == PaymentMethod.CASH,
        Payment.status.in_([PaymentStatus.SUCCEEDED, PaymentStatus.PARTIALLY_REFUNDED, PaymentStatus.REFUNDED]),
        paid_at >= start, paid_at < end,
    ))).scalar_one()
    refunds = (await session.execute(select(func.coalesce(func.sum(PaymentRefund.amount), 0)).join(
        Payment, Payment.id == PaymentRefund.payment_id,
    ).where(
        PaymentRefund.organization_id == org_id, Payment.organization_id == org_id,
        PaymentRefund.currency == currency, Payment.method == PaymentMethod.CASH,
        PaymentRefund.occurred_at >= start, PaymentRefund.occurred_at < end,
    ))).scalar_one()
    has_refund_ledger = select(PaymentRefund.id).where(
        PaymentRefund.organization_id == org_id, PaymentRefund.payment_id == Payment.id,
    ).exists()
    legacy = (await session.execute(select(func.coalesce(func.sum(cast(Payment.refunded_amount, money_type)), 0)).where(
        Payment.organization_id == org_id, Payment.currency == currency, Payment.method == PaymentMethod.CASH,
        Payment.refunded_at >= start, Payment.refunded_at < end, ~has_refund_ledger,
    ))).scalar_one()
    return float(Decimal(str(gross)) - Decimal(str(refunds)) - Decimal(str(legacy)))


async def reconcile(
    session: AsyncSession, *, org_id: str, business_date: date, counted_total: float,
    performed_by: str, notes: str | None, currency: str | None = None, opening_float: float = 0,
) -> tuple[CashReconciliation, bool]:
    """Record end-of-day count. Returns (reconciliation, alert_triggered)."""

    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Workspace not found.")
    currency = (currency or org.default_currency).upper()
    system_total = await _system_cash_total(session, org_id=org_id, business_date=business_date, currency=currency)
    discrepancy = float((Decimal(str(counted_total)) - Decimal(str(opening_float)) - Decimal(str(system_total))).quantize(Decimal("0.01")))

    rec = CashReconciliation(
        organization_id=org_id,
        business_date=business_date,
        currency=currency,
        opening_float=opening_float,
        system_total=system_total,
        counted_total=counted_total,
        discrepancy=discrepancy,
        performed_by=performed_by,
        notes=notes,
    )
    session.add(rec)
    await session.flush()

    alert = False
    if abs(discrepancy) > DISCREPANCY_TOLERANCE:
        await record_audit(session, action="cash.reconciliation_discrepancy", organization_id=org_id,
                           actor_user_id=performed_by, entity_type="cash_reconciliation",
                           entity_id=rec.id, new_values={"discrepancy": discrepancy, "currency": currency})
        alert = await _maybe_alert_owner(session, org_id=org_id, staff_user_id=performed_by)
    else:
        await record_audit(session, action="cash.reconciliation", organization_id=org_id,
                           actor_user_id=performed_by, entity_type="cash_reconciliation",
                           entity_id=rec.id, metadata={"currency": currency})
    return rec, alert


async def _maybe_alert_owner(session: AsyncSession, *, org_id: str, staff_user_id: str) -> bool:
    """3 discrepancies by this staff member in 30 days -> alert owner (Section 11.2)."""

    cutoff = now_utc() - timedelta(days=DISCREPANCY_WINDOW_DAYS)
    count = (
        await session.execute(
            select(func.count()).select_from(CashReconciliation).where(
                CashReconciliation.organization_id == org_id,
                CashReconciliation.performed_by == staff_user_id,
                CashReconciliation.created_at >= cutoff,
                func.abs(CashReconciliation.discrepancy) > DISCREPANCY_TOLERANCE,
            )
        )
    ).scalar_one()
    if count < DISCREPANCY_ALERT_THRESHOLD:
        return False

    org = await session.get(Organization, org_id)
    owner = (
        await session.execute(
            select(User).join(OrganizationMember, OrganizationMember.user_id == User.id).where(
                OrganizationMember.organization_id == org_id,
                OrganizationMember.role == "owner",
            )
        )
    ).scalars().first()
    if owner is not None:
        staff = await session.get(OrganizationMember, staff_user_id)
        staff_user = await session.get(User, staff.user_id if staff else staff_user_id)
        message = emails.cash_discrepancy(
            gym=org.name if org else "your gym", count=count, days=DISCREPANCY_WINDOW_DAYS,
            staff=staff_user.full_name if staff_user else staff_user_id,
        )
        await send_email(owner.email, message.subject, message.text, html_body=message.html)
    await record_audit(session, action="cash.discrepancy_owner_alert", organization_id=org_id,
                       entity_type="user", entity_id=staff_user_id,
                       metadata={"count": count, "window_days": DISCREPANCY_WINDOW_DAYS})
    return True
