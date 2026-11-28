"""Seed a fully populated demo gym for trying the mobile and web apps.

Creates "Iron Pulse Boxing" (org code DEMO-GYM-2026) with one login per role
and realistic data behind every screen: plans, members in every status,
payments (including today's revenue), check-ins, receipts waiting for AI
review, signups waiting for approval, a week of classes with bookings, a live
trainer shift, tasks, a referral program and notifications for every role.

Safe to re-run: ``--reset`` deletes ONLY this demo org's rows and the demo
users (emails ending in ``@demo.example.com``) before seeding again.

Usage (from backend/):
    .venv/bin/python -m scripts.seed_demo            # seed (refuses if it exists)
    .venv/bin/python -m scripts.seed_demo --reset    # wipe demo data, seed again

Every demo account uses the same password, printed at the end.
"""

from __future__ import annotations

import asyncio
import json
import secrets
import sys
from datetime import timedelta
from decimal import Decimal

from sqlalchemy import delete, select
from sqlmodel import SQLModel

import app.db.base  # noqa: F401  registers every model on SQLModel.metadata
from app.core.config import settings
from app.core.constants import (
    AdvanceStatus,
    BookingStatus,
    ConnectStatus,
    EnrollmentMode,
    GymStatus,
    MemberStatus,
    NotificationKind,
    PaymentKind,
    PaymentMethod,
    PaymentStatus,
    PayoutMethod,
    PayrollStatus,
    PlanBillingType,
    PlanStatus,
    PlanVisibility,
    ReceiptStatus,
    Role,
    SaasStatus,
    SaasTier,
    ShiftStatus,
    SubscriptionStatus,
)
from app.core.security import hash_password
from app.db.session import async_session_maker, init_db
from app.models.attendance import Attendance
from app.models.base import utcnow
from app.models.class_session import ClassBooking, ClassSession
from app.models.membership import OrganizationMember
from app.models.notification import Notification
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.payroll import PayAdvance, PayrollEntry, PayrollRun
from app.models.plan import MembershipPlan
from app.models.receipt import ReceiptUpload
from app.models.referral import Referral, ReferralCode, ReferralProgram
from app.models.staff import Shift, Task
from app.models.subscription import Subscription
from app.models.user import User
from app.models.lead import Lead
from app.models.operating_expense import OperatingExpense
from app.models.gym_form import GymForm

ORG_CODE = "DEMO-GYM-2026"
EMAIL_DOMAIN = "demo.example.com"
PASSWORD = "Demo@Acron2026!"

# Login accounts, one per role.
ACCOUNTS = [
    ("owner", "Alex Morgan", Role.OWNER),
    ("manager", "Maya Patel", Role.MANAGER),
    ("trainer", "Jordan Reyes", Role.TRAINER),
    ("frontdesk", "Sam Lee", Role.FRONT_DESK),
    ("member", "Sarah Chen", Role.MEMBER),
]

# Extra members: (slug, name, status, plan key or None).
MEMBERS = [
    ("leo", "Leo Martins", MemberStatus.ACTIVE, "monthly"),
    ("priya", "Priya Nair", MemberStatus.ACTIVE, "monthly"),
    ("omar", "Omar Haddad", MemberStatus.ACTIVE, "pack"),
    ("emma", "Emma Brooks", MemberStatus.ACTIVE, "monthly"),
    ("diego", "Diego Alvarez", MemberStatus.ACTIVE, "monthly"),
    ("hana", "Hana Kim", MemberStatus.ACTIVE, "monthly"),
    ("noah", "Noah Wright", MemberStatus.GRACE, "monthly"),
    ("zara", "Zara Ahmed", MemberStatus.EXPIRED, "monthly"),
    ("ben", "Ben Turner", MemberStatus.EXPIRED, "monthly"),
    ("lucia", "Lucia Romero", MemberStatus.FROZEN, "monthly"),
    ("kai", "Kai Nakamura", MemberStatus.PENDING_APPROVAL, None),
    ("ava", "Ava Singh", MemberStatus.PENDING_APPROVAL, None),
    ("mateo", "Mateo Rossi", MemberStatus.PENDING_APPROVAL, None),
    ("ivy", "Ivy Chen", MemberStatus.PENDING_PAYMENT, None),
    ("ryan", "Ryan Cole", MemberStatus.CANCELLED, None),
]

CLASSES = [  # (title, hour of day, capacity)
    ("Boxing Fundamentals", 7, 16),
    ("Strength & Conditioning", 9, 12),
    ("HIIT Express", 12, 14),
    ("Mobility Flow", 17, 20),
    ("Sparring Night", 19, 10),
]


def email(slug: str) -> str:
    return f"{slug}@{EMAIL_DOMAIN}"


async def reset(session) -> None:
    """Delete the demo org's rows from every tenant table, then demo users."""
    org = (await session.execute(select(Organization).where(Organization.org_code == ORG_CODE))).scalar_one_or_none()
    if org is not None:
        # Children first: reverse dependency order across every table that is
        # scoped by organization_id.
        for table in reversed(SQLModel.metadata.sorted_tables):
            if "organization_id" in table.c and table.name != "organizations":
                await session.execute(delete(table).where(table.c.organization_id == org.id))
        await session.execute(delete(Organization).where(Organization.id == org.id))
    users = (await session.execute(select(User).where(User.email.like(f"%@{EMAIL_DOMAIN}")))).scalars().all()
    user_ids = [u.id for u in users]
    if user_ids:
        # Rows keyed by user only (sessions, verification codes, …).
        for table in reversed(SQLModel.metadata.sorted_tables):
            for col in ("user_id", "recipient_user_id"):
                if col in table.c and "organization_id" not in table.c:
                    await session.execute(delete(table).where(table.c[col].in_(user_ids)))
        await session.execute(delete(User).where(User.id.in_(user_ids)))
    await session.commit()


async def seed(session, target: Organization | None = None) -> dict[str, str]:
    now = utcnow()
    today = now.replace(hour=0, minute=0, second=0, microsecond=0)
    pw = hash_password(secrets.token_urlsafe(32) if target else PASSWORD)

    org = target or Organization(
        name="Iron Pulse Boxing",
        org_code=ORG_CODE,
        industry="gym",
        country="US",
        timezone="UTC",
        default_currency="USD",
        address="214 Bowery, New York, NY",
        accent_color="#11744b",
        saas_tier=SaasTier.PRO,
        saas_status=SaasStatus.ACTIVE,
        member_cap=100,
        saas_current_period_end=now + timedelta(days=24),
        stripe_connect_status=ConnectStatus.ACTIVE,
        enrollment_mode=EnrollmentMode.APPROVED,
        gym_status=GymStatus.OPEN,
        checklist_stripe_connected=True,
        checklist_plan_published=True,
        checklist_enrollment_configured=True,
        checklist_staff_invited=False,
        checklist_office_configured=False,
    )
    if not target:
        session.add(org)
    await session.flush()

    plans = {
        "monthly": MembershipPlan(organization_id=org.id, name="Monthly Unlimited", public_description="Unlimited classes and open gym.", price=149, billing_type=PlanBillingType.RECURRING, cycle_length=1, cycle_unit="month", visibility=PlanVisibility.PUBLIC, status=PlanStatus.PUBLISHED, featured=True),
        "pack": MembershipPlan(organization_id=org.id, name="10-Class Pack", public_description="Ten classes, use within 90 days.", price=200, billing_type=PlanBillingType.ONE_TIME_PACK, pack_size=10, validity_days=90, visibility=PlanVisibility.PUBLIC, status=PlanStatus.PUBLISHED),
        "dropin": MembershipPlan(organization_id=org.id, name="Drop-in", public_description="One class, any time.", price=25, billing_type=PlanBillingType.DROP_IN, visibility=PlanVisibility.PUBLIC, status=PlanStatus.PUBLISHED),
    }
    if target:
        for plan in plans.values():
            plan.name = f"[Demo] {plan.name}"
            plan.currency = org.default_currency
    session.add_all(plans.values())
    await session.flush()

    def add_user(slug: str, name: str) -> User:
        address = f"{slug}.{org.id}@example.invalid" if target else email(slug)
        user = User(email=address, full_name=f"[Demo] {name}" if target else name, hashed_password=pw, email_verified=not bool(target), is_active=not bool(target), phone=None if target else "+1 555 0100", last_org_id=org.id)
        session.add(user)
        return user

    def add_member(user: User, role: Role, status: MemberStatus, days_ago: int) -> OrganizationMember:
        m = OrganizationMember(
            organization_id=org.id, user_id=user.id, role=role, member_status=status,
            display_name=user.full_name, phone=user.phone, profile_complete=True,
            joined_at=now - timedelta(days=days_ago),
            # Most demo members opted in to in-app messages, so announcements reach them.
            marketing_in_app_consent=role == Role.MEMBER and status in (MemberStatus.ACTIVE, MemberStatus.GRACE, MemberStatus.FROZEN),
            marketing_in_app_consent_at=now - timedelta(days=days_ago) if role == Role.MEMBER else None,
        )
        if role == Role.TRAINER:
            m.fixed_monthly_salary = Decimal("1500.00")
            m.per_class_rate = Decimal("30.00")
            m.hourly_rate = Decimal("25.00")
        session.add(m)
        return m

    users: dict[str, User] = {}
    members: dict[str, OrganizationMember] = {}
    if target:
        owner = (await session.execute(select(User).join(OrganizationMember, OrganizationMember.user_id == User.id).where(
            OrganizationMember.organization_id == org.id, OrganizationMember.role == Role.OWNER,
        ).limit(1))).scalar_one_or_none()
        if not owner:
            raise ValueError("The target gym needs an existing owner")
        users["owner"] = owner
    for slug, name, role in ACCOUNTS:
        if target and slug == "owner":
            continue
        users[slug] = add_user(slug, name)
    for slug, name, _status, _plan in MEMBERS:
        users[slug] = add_user(slug, name)
    await session.flush()

    for i, (slug, _name, role) in enumerate(ACCOUNTS):
        if target and slug == "owner":
            continue
        members[slug] = add_member(users[slug], role, MemberStatus.ACTIVE, 400 - i * 30)
    for i, (slug, _name, status, _plan) in enumerate(MEMBERS):
        members[slug] = add_member(users[slug], Role.MEMBER, status, 3 if status == MemberStatus.PENDING_APPROVAL else 20 + i * 11)
    await session.flush()

    # Subscriptions + payment history for everyone with a plan.
    paying = [("member", "monthly", MemberStatus.ACTIVE)] + [(s, p, st) for s, _n, st, p in MEMBERS if p]
    method_cycle = [PaymentMethod.CARD, PaymentMethod.CASH, PaymentMethod.CARD, PaymentMethod.BANK_TRANSFER]
    for idx, (slug, plan_key, status) in enumerate(paying):
        plan = plans[plan_key]
        end = {
            MemberStatus.ACTIVE: now + timedelta(days=12 + idx),
            MemberStatus.GRACE: now - timedelta(days=1),
            MemberStatus.EXPIRED: now - timedelta(days=9),
            MemberStatus.FROZEN: now + timedelta(days=20),
        }[status]
        sub = Subscription(
            organization_id=org.id, member_id=members[slug].id, plan_id=plan.id,
            status=SubscriptionStatus(status.value), price_snapshot=plan.price, currency=org.default_currency,
            started_at=now - timedelta(days=95), current_period_end=end,
            grace_until=now + timedelta(days=2) if status == MemberStatus.GRACE else None,
            frozen_until=now + timedelta(days=14) if status == MemberStatus.FROZEN else None,
            classes_remaining=7 if plan_key == "pack" else None,
        )
        session.add(sub)
        await session.flush()
        months = 4 if slug == "member" else 3
        for k in range(months):
            paid = end - timedelta(days=30 * (k + 1))
            refunded = slug == "member" and k == 2
            session.add(Payment(
                organization_id=org.id, member_id=members[slug].id, subscription_id=sub.id, plan_id=plan.id,
                kind=PaymentKind.MEMBER_FEE, method=method_cycle[(idx + k) % 4], currency=org.default_currency,
                status=PaymentStatus.REFUNDED if refunded else PaymentStatus.SUCCEEDED,
                amount=plan.price, refunded_amount=plan.price if refunded else 0.0,
                refunded_at=paid + timedelta(days=2) if refunded else None,
                logged_by=users["frontdesk"].id if method_cycle[(idx + k) % 4] == PaymentMethod.CASH else None,
                paid_at=paid, created_at=paid,
            ))

    # Today's revenue: a few payments within the last hours.
    for slug, amount, method, hours in [("leo", 149, PaymentMethod.CARD, 1), ("omar", 200, PaymentMethod.CASH, 2), ("emma", 25, PaymentMethod.CARD, 3), ("hana", 149, PaymentMethod.MOBILE_WALLET, 4)]:
        paid = max(today, now - timedelta(hours=hours))
        session.add(Payment(
            organization_id=org.id, member_id=members[slug].id, plan_id=plans["dropin" if amount == 25 else ("pack" if amount == 200 else "monthly")].id,
            kind=PaymentKind.MEMBER_FEE, method=method, status=PaymentStatus.SUCCEEDED, amount=amount, currency=org.default_currency,
            logged_by=users["frontdesk"].id if method == PaymentMethod.CASH else None, paid_at=paid, created_at=paid,
        ))

    # Today's check-ins.
    for i, slug in enumerate(["member", "leo", "priya", "omar", "emma", "diego", "hana", "noah"]):
        t = max(today, now - timedelta(minutes=25 * (i + 1)))
        session.add(Attendance(organization_id=org.id, member_id=members[slug].id, checked_in_at=t, checked_in_by=users["frontdesk"].id))

    # Receipts awaiting review (one confident, one flagged, one duplicate) + history.
    receipts = [
        ("zara", 149, 88.0, [], False, ReceiptStatus.PENDING_REVIEW),
        ("ben", 120, 61.0, ["amount_mismatch", "payee_name_unclear"], False, ReceiptStatus.PENDING_REVIEW),
        ("noah", 149, 74.0, ["possible_duplicate"], True, ReceiptStatus.PENDING_REVIEW),
        ("priya", 149, 97.0, [], False, ReceiptStatus.AUTO_APPROVED),
    ]
    for slug, amount, conf, flags, dup, status in receipts:
        session.add(ReceiptUpload(
            organization_id=org.id, member_id=members[slug].id, plan_id=plans["monthly"].id,
            extracted_amount=amount, extracted_date=(now - timedelta(days=2)).date().isoformat(),
            extracted_payer=users[slug].full_name, extracted_payee=org.name, extracted_method="cash",
            confidence_score=conf, is_duplicate=dup, flags_json=json.dumps(flags) if flags else None,
            status=status, auto_approved=status == ReceiptStatus.AUTO_APPROVED,
            created_at=now - timedelta(hours=5),
        ))

    # A week of classes (yesterday → +6 days), with bookings.
    trainer = members["trainer"]
    regulars = ["member", "leo", "priya", "omar", "emma", "diego", "hana"]
    sessions_made: list[ClassSession] = []
    for day in range(-1, 7):
        for j, (title, hour, cap) in enumerate(CLASSES):
            if (day + j) % 3 == 2:
                continue  # leave gaps so days look different
            starts = today + timedelta(days=day, hours=hour)
            booked = cap if title == "Sparring Night" and day == 1 else min(cap - 1, 4 + (day + j * 3) % cap)
            cs = ClassSession(
                organization_id=org.id, title=f"[Demo] {title}" if target else title, trainer_member_id=trainer.id,
                starts_at=starts, ends_at=starts + timedelta(hours=1), capacity=cap, booked_count=booked,
                trainer_checked_in=starts < now,
            )
            session.add(cs)
            sessions_made.append(cs)
    await session.flush()
    upcoming = [cs for cs in sessions_made if cs.starts_at > now]
    for n, cs in enumerate(upcoming[:3]):  # Sarah's bookings
        session.add(ClassBooking(organization_id=org.id, class_session_id=cs.id, member_id=members["member"].id, status=BookingStatus.BOOKED))
    for n, cs in enumerate(upcoming[:12]):
        session.add(ClassBooking(organization_id=org.id, class_session_id=cs.id, member_id=members[regulars[1 + n % 6]].id, status=BookingStatus.BOOKED))

    # Trainer is on shift right now; front desk worked yesterday.
    session.add(Shift(organization_id=org.id, staff_member_id=trainer.id, checked_in_at=now - timedelta(hours=2, minutes=14)))
    session.add(Shift(organization_id=org.id, staff_member_id=members["frontdesk"].id, checked_in_at=now - timedelta(days=1, hours=9), checked_out_at=now - timedelta(days=1, hours=1), status=ShiftStatus.CHECKED_OUT, hours=8.0))

    # Pay history: two paid monthly runs for the trainer and front desk, and an
    # approved advance the trainer is repaying.
    D = Decimal
    for months_back in (2, 1):
        # Calendar months: months_back=1 → last month, 2 → the month before.
        first_this_month = today.replace(day=1).date()
        end_day = first_this_month - timedelta(days=1)
        for _ in range(months_back - 1):
            end_day = end_day.replace(day=1) - timedelta(days=1)
        start_day = end_day.replace(day=1)
        paid_on = now - timedelta(days=30 * (months_back - 1) + 3)
        run = PayrollRun(organization_id=org.id, period_start=start_day, period_end=end_day, status=PayrollStatus.PAID, finalized_at=paid_on - timedelta(days=1), paid_at=paid_on, created_by=users["owner"].id)
        session.add(run)
        await session.flush()
        rows = [
            ("trainer", D("1500.00"), D("25.00") * 22, 22.0, D("30.00") * (18 + months_back), 18 + months_back, D("100.00") if months_back == 1 else D("0.00"), D("0.00"), D("150.00")),
            ("frontdesk", D("1200.00"), D("18.00") * 40, 40.0, D("0.00"), 0, D("0.00"), D("25.00"), D("0.00")),
        ]
        gross_total = net_total = deduction_total = D("0.00")
        for who, fixed, hourly, hours, classes_amt, classes, bonus, deductions, advance in rows:
            net = fixed + hourly + classes_amt + bonus - deductions - advance
            gross_total += fixed + hourly + classes_amt + bonus
            deduction_total += deductions + advance
            net_total += net
            session.add(PayrollEntry(
                organization_id=org.id, payroll_run_id=run.id, staff_member_id=members[who].id,
                fixed=fixed, hourly_amount=hourly, hours_worked=hours, class_amount=classes_amt, classes_taught=classes,
                bonus=bonus, deductions=deductions, advance_repayment=advance, net=net,
                payout_method=PayoutMethod.BANK_TRANSFER if who == "trainer" else PayoutMethod.CASH,
                paid_at=paid_on, paid_amount=net, payout_reference=f"PR-{start_day:%Y%m}-{who[:2].upper()}",
                notes="Perfect attendance bonus" if bonus else None,
            ))
        run.total_gross, run.total_deductions, run.total_net = gross_total, deduction_total, net_total
    session.add(PayAdvance(organization_id=org.id, staff_member_id=members["trainer"].id, amount=D("600.00"), status=AdvanceStatus.APPROVED, repayment_per_period=D("150.00"), repaid_amount=D("300.00"), approved_by=users["owner"].id, note="Car repair", created_at=now - timedelta(days=70)))

    # Tasks.
    for title, desc, who, hours, done in [
        ("Restock towels", None, "frontdesk", 5, False),
        ("Clean ring ropes", "Before Sparring Night", "trainer", 26, False),
        ("Call members in grace period", "Noah Wright is due", "frontdesk", 30, False),
        ("Count the cash float", None, "frontdesk", -3, True),
        ("Plan next month's class schedule", None, "manager", 72, False),
    ]:
        session.add(Task(organization_id=org.id, title=f"[Demo] {title}" if target else title, description=desc, assignee_member_id=members[who].id, created_by=users["owner"].id, deadline=now + timedelta(hours=hours), done=done))

    # Referral program: Sarah has a code and one qualified referral.
    if not target:
        session.add(ReferralProgram(organization_id=org.id, enabled=True, reward_description="a free week", reward_amount_minor=0, updated_by=users["owner"].id))
    code = ReferralCode(organization_id=org.id, member_id=members["member"].id, code=f"DEMO-{org.id[:8]}" if target else "SARAH-25")
    session.add(code)
    await session.flush()
    session.add(Referral(organization_id=org.id, referral_code_id=code.id, referrer_member_id=members["member"].id, referred_member_id=members["leo"].id, status="qualified", reward_description="a free week", qualified_at=now - timedelta(days=10)))

    # Notifications for every login (some read, some unread).
    def notify(slug: str, kind: NotificationKind, title: str, body: str, hours_ago: float, read: bool = False) -> None:
        at = now - timedelta(hours=hours_ago)
        session.add(Notification(organization_id=org.id, recipient_user_id=users[slug].id, category=kind, title=f"[Demo] {title}" if target else title, body=body, created_at=at, read_at=at + timedelta(minutes=5) if read else None))

    for slug in ("owner", "manager"):
        notify(slug, NotificationKind.APPROVAL, "3 signups waiting", "Kai, Ava and Mateo asked to join. Review them in Approvals.", 0.5)
        notify(slug, NotificationKind.RECEIPT_REVIEW, "Receipt needs review", "Ben Turner uploaded a $120 receipt — flagged: amount doesn't match a plan.", 1)
        notify(slug, NotificationKind.RECEIPT_REVIEW, "Possible duplicate receipt", "Noah Wright's receipt looks like one submitted before.", 3)
        notify(slug, NotificationKind.PAYMENT, "Payment received", "Leo Martins paid $149.00 by card.", 1.2)
        notify(slug, NotificationKind.CASH, "Cash logged at the desk", "Sam Lee recorded $200.00 cash from Omar Haddad.", 2.1, read=True)
        notify(slug, NotificationKind.MEMBERSHIP, "Membership in grace period", "Noah Wright's payment is due — 2 days of grace left.", 20, read=True)
    notify("trainer", NotificationKind.TASK, "New task: Clean ring ropes", "Due tomorrow, before Sparring Night.", 4)
    notify("trainer", NotificationKind.SYSTEM, "Class almost full", "Sparring Night tomorrow is fully booked.", 6, read=True)
    notify("frontdesk", NotificationKind.TASK, "New task: Restock towels", "Due in 5 hours.", 1)
    notify("frontdesk", NotificationKind.TASK, "New task: Call members in grace period", "Noah Wright is due.", 2)
    notify("frontdesk", NotificationKind.RECEIPT_REVIEW, "Receipts to review", "3 receipts are waiting in the queue.", 3, read=True)
    notify("member", NotificationKind.PAYMENT, "Payment received", "Your payment of $149.00 was recorded. Membership active.", 2)
    notify("member", NotificationKind.SYSTEM, "Class reminder", "Boxing Fundamentals starts tomorrow at 7:00 AM.", 5)
    notify("member", NotificationKind.MEMBERSHIP, "Welcome to Iron Pulse Boxing", "Your membership is active. See you at the gym!", 200, read=True)
    notify("member", NotificationKind.RECEIPT, "Receipt approved", "Your cash receipt was verified automatically.", 300, read=True)

    if target:
        for i, stage in enumerate(("new", "contacted", "trial_booked", "visited")):
            session.add(Lead(organization_id=org.id, name=f"[Demo] Prospect {i + 1}", email=f"prospect{i + 1}.{org.id}@example.invalid", stage=stage, created_by=users["owner"].id))
        session.add(OperatingExpense(organization_id=org.id, category="supplies", description="[Demo] Training supplies", amount=Decimal("85.00"), currency=org.default_currency, incurred_on=today.date(), created_by=users["owner"].id))
        session.add(GymForm(organization_id=org.id, form_key="demo-waiver", title="[Demo] Sample waiver", form_type="waiver", body="Sample only; not a legal document.", created_by=users["owner"].id, active=False))
    await session.commit()
    return {slug: email(slug) for slug, _n, _r in ACCOUNTS}


async def main() -> None:
    reset_first = "--reset" in sys.argv
    # The demo password is public (it lives in this file), so these logins must
    # never exist in production.
    if settings.app_env.strip().lower() in {"prod", "production"}:
        raise SystemExit("Refusing to seed demo accounts: APP_ENV is production.")
    await init_db()
    async with async_session_maker() as session:
        exists = (await session.execute(select(Organization.id).where(Organization.org_code == ORG_CODE))).first()
        if exists and not reset_first:
            print(f"Demo org {ORG_CODE} already exists. Re-run with --reset to rebuild it.")
            return
        if reset_first:
            await reset(session)
        logins = await seed(session)

    db = "cloud (Neon)" if settings.use_cloud_db else settings.database_url
    print(f"\nSeeded demo gym 'Iron Pulse Boxing' into {db}\n")
    print(f"  Org code : {ORG_CODE}")
    print(f"  Password : {PASSWORD}   (same for every account)\n")
    for role, mail in logins.items():
        print(f"  {role:<10} {mail}")
    print()


if __name__ == "__main__":
    asyncio.run(main())
