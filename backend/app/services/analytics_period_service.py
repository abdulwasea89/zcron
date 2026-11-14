"""Period analytics with a comparison window and drill-down (web analytics page).

Money uses the same cash basis as the operating report: a payment counts on
the gym-local day it was collected (including payments later refunded), and a
refund counts on the day it happened. Net = gross - refunds in the window.
Totals stay per currency and are never converted or mixed.

Members: "new" = members whose membership started (``joined_at``) in the
window; "ended" = memberships that expired or were cancelled in the window.
Every query is filtered by ``organization_id`` (Security Rule #1).
"""

from __future__ import annotations

from calendar import monthrange
from datetime import date, datetime, time, timedelta, timezone
from decimal import Decimal
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from fastapi import HTTPException
from sqlalchemy import func
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.core.constants import (
    MemberStatus, PaymentKind, PaymentMethod, PaymentStatus, Role, SubscriptionStatus,
)
from app.models.attendance import Attendance
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.payment_refund import PaymentRefund
from app.models.plan import MembershipPlan
from app.models.subscription import Subscription
from app.models.user import User

REVENUE_KINDS = (PaymentKind.MEMBER_FEE, PaymentKind.DAY_PASS, PaymentKind.SPACE, PaymentKind.TUITION)
COLLECTED = (PaymentStatus.SUCCEEDED, PaymentStatus.PARTIALLY_REFUNDED, PaymentStatus.REFUNDED)
COMPARE_MODES = ("previous_period", "previous_year", "none")
MAX_DAYS = 366
DAY_BUCKET_MAX_DAYS = 62
DETAIL_LIMIT = 200
_CENT = Decimal("0.01")


# ------------------------------------------------------------------ periods
def _zone(name: str | None) -> ZoneInfo:
    try:
        return ZoneInfo(name or "UTC")
    except (ZoneInfoNotFoundError, ValueError):
        return ZoneInfo("UTC")


def validate_range(date_from: date, date_to: date) -> None:
    if date_to < date_from or (date_to - date_from).days >= MAX_DAYS:
        raise HTTPException(status_code=422, detail="Choose a date range of at most 366 days, with the end on or after the start.")


def utc_bounds(date_from: date, date_to: date, zone: ZoneInfo) -> tuple[datetime, datetime]:
    """Gym-local [start of date_from, start of the day after date_to) as naive UTC."""

    return tuple(datetime.combine(day, time.min, zone).astimezone(timezone.utc).replace(tzinfo=None)
                 for day in (date_from, date_to + timedelta(days=1)))


def _shift_year(day: date, years: int) -> date:
    year = day.year + years
    return day.replace(year=year, day=min(day.day, monthrange(year, day.month)[1]))


def comparison_range(date_from: date, date_to: date, mode: str) -> tuple[date, date] | None:
    if mode == "none":
        return None
    if mode == "previous_year":
        return _shift_year(date_from, -1), _shift_year(date_to, -1)
    length = (date_to - date_from).days + 1
    prev_to = date_from - timedelta(days=1)
    return prev_to - timedelta(days=length - 1), prev_to


def bucket_kind(date_from: date, date_to: date) -> str:
    return "day" if (date_to - date_from).days + 1 <= DAY_BUCKET_MAX_DAYS else "month"


def buckets(date_from: date, date_to: date, kind: str) -> list[tuple[str, date, date]]:
    """Ordered (label, first_day, last_day) buckets clipped to the range."""

    out = []
    if kind == "day":
        day = date_from
        while day <= date_to:
            out.append((day.isoformat(), day, day))
            day += timedelta(days=1)
        return out
    year, month = date_from.year, date_from.month
    while (year, month) <= (date_to.year, date_to.month):
        first = max(date(year, month, 1), date_from)
        last = min(date(year, month, monthrange(year, month)[1]), date_to)
        out.append((f"{year:04}-{month:02}", first, last))
        year, month = (year + 1, 1) if month == 12 else (year, month + 1)
    return out


def _local_day(value: datetime, zone: ZoneInfo) -> date:
    return value.replace(tzinfo=timezone.utc).astimezone(zone).date()


def _money(value: Decimal) -> str:
    return format(value.quantize(_CENT), ".2f")


# -------------------------------------------------------------- raw queries
async def _payment_rows(session: AsyncSession, org_id: str, start: datetime, end: datetime):
    paid = func.coalesce(Payment.paid_at, Payment.created_at)
    return (await session.execute(select(
        Payment.id, Payment.currency, Payment.method, Payment.amount, paid, Payment.member_id, Payment.plan_id,
        Payment.status,
    ).where(
        Payment.organization_id == org_id, Payment.kind.in_(REVENUE_KINDS), Payment.status.in_(COLLECTED),
        paid >= start, paid < end,
    ))).all()


async def _refund_rows(session: AsyncSession, org_id: str, start: datetime, end: datetime):
    """Refunds dated by when they happened: the refund ledger, plus older
    payments that only carry a refunded total and date."""

    ledger = (await session.execute(select(
        PaymentRefund.id, PaymentRefund.currency, Payment.method, PaymentRefund.amount, PaymentRefund.occurred_at,
        Payment.member_id, Payment.id,
    ).join(Payment, Payment.id == PaymentRefund.payment_id).where(
        PaymentRefund.organization_id == org_id, Payment.organization_id == org_id,
        Payment.kind.in_(REVENUE_KINDS), PaymentRefund.occurred_at >= start, PaymentRefund.occurred_at < end,
    ))).all()
    has_ledger = select(PaymentRefund.id).where(
        PaymentRefund.payment_id == Payment.id, PaymentRefund.organization_id == org_id,
    ).exists()
    legacy = (await session.execute(select(
        Payment.id, Payment.currency, Payment.method, Payment.refunded_amount, Payment.refunded_at,
        Payment.member_id, Payment.id,
    ).where(
        Payment.organization_id == org_id, Payment.kind.in_(REVENUE_KINDS), Payment.refunded_amount > 0,
        Payment.refunded_at >= start, Payment.refunded_at < end, ~has_ledger,
    ))).all()
    return list(ledger) + list(legacy)


async def _member_counts(session: AsyncSession, org_id: str, start: datetime, end: datetime) -> dict:
    # New = members added (sign-up, invite, or import); started = first membership began.
    new = (await session.execute(select(func.count()).select_from(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.role == Role.MEMBER,
        OrganizationMember.created_at >= start, OrganizationMember.created_at < end,
    ))).scalar_one()
    started = (await session.execute(select(func.count()).select_from(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.role == Role.MEMBER,
        OrganizationMember.joined_at >= start, OrganizationMember.joined_at < end,
    ))).scalar_one()
    ended_at = func.coalesce(Subscription.cancelled_at, Subscription.current_period_end)
    ended = (await session.execute(select(func.count(func.distinct(Subscription.member_id))).where(
        Subscription.organization_id == org_id,
        Subscription.status.in_([SubscriptionStatus.EXPIRED, SubscriptionStatus.CANCELLED]),
        ended_at >= start, ended_at < end,
    ))).scalar_one()
    visits, visitors = (await session.execute(select(func.count(), func.count(func.distinct(Attendance.member_id))).where(
        Attendance.organization_id == org_id, Attendance.checked_in_at >= start, Attendance.checked_in_at < end,
    ))).one()
    return {"new_members": int(new or 0), "started_memberships": int(started or 0), "ended_memberships": int(ended or 0),
            "visits": int(visits or 0), "unique_visitors": int(visitors or 0)}


# ---------------------------------------------------------------- summaries
def _summarize(payments, refunds, zone: ZoneInfo, labels: list[tuple[str, date, date]], kind: str) -> dict:
    """Per-currency totals, method split, and bucketed net for one window."""

    def bucket_of(day: date) -> str:
        return day.isoformat() if kind == "day" else f"{day.year:04}-{day.month:02}"

    out: dict[str, dict] = {}

    def row(currency: str) -> dict:
        return out.setdefault(currency, {
            "gross": Decimal("0"), "refunds": Decimal("0"), "payments": 0, "refund_count": 0,
            "by_method": {}, "series": {label: Decimal("0") for label, _a, _b in labels},
        })

    for _id, currency, method, amount, paid, *_rest in payments:
        r = row(currency)
        value = Decimal(str(amount or 0))
        r["gross"] += value
        r["payments"] += 1
        m = r["by_method"].setdefault(method.value, {"gross": Decimal("0"), "refunds": Decimal("0")})
        m["gross"] += value
        key = bucket_of(_local_day(paid, zone))
        if key in r["series"]:
            r["series"][key] += value
    for _id, currency, method, amount, occurred, *_rest in refunds:
        r = row(currency)
        value = Decimal(str(amount or 0))
        r["refunds"] += value
        r["refund_count"] += 1
        m = r["by_method"].setdefault(method.value, {"gross": Decimal("0"), "refunds": Decimal("0")})
        m["refunds"] += value
        key = bucket_of(_local_day(occurred, zone))
        if key in r["series"]:
            r["series"][key] -= value
    return out


def _currency_out(cur: dict | None, prev: dict | None, compare: bool) -> dict:
    def totals(data: dict | None) -> dict:
        data = data or {"gross": Decimal("0"), "refunds": Decimal("0"), "payments": 0, "refund_count": 0, "by_method": {}}
        return {
            "gross": _money(data["gross"]), "refunds": _money(data["refunds"]),
            "net": _money(data["gross"] - data["refunds"]), "payments": data["payments"],
            "refund_count": data["refund_count"],
            "by_method": {method: {"gross": _money(v["gross"]), "refunds": _money(v["refunds"]),
                                   "net": _money(v["gross"] - v["refunds"])}
                          for method, v in sorted(data["by_method"].items())},
        }
    return {"current": totals(cur), "previous": totals(prev) if compare else None}


async def period_report(session: AsyncSession, *, org_id: str, date_from: date, date_to: date, compare: str) -> dict:
    validate_range(date_from, date_to)
    if compare not in COMPARE_MODES:
        raise HTTPException(status_code=422, detail="compare must be previous_period, previous_year, or none.")
    org = await session.get(Organization, org_id)
    zone = _zone(org.timezone if org else None)
    kind = bucket_kind(date_from, date_to)
    labels = buckets(date_from, date_to, kind)
    start, end = utc_bounds(date_from, date_to, zone)
    current = _summarize(await _payment_rows(session, org_id, start, end),
                         await _refund_rows(session, org_id, start, end), zone, labels, kind)
    members = {"current": await _member_counts(session, org_id, start, end), "previous": None}

    window = comparison_range(date_from, date_to, compare)
    previous: dict = {}
    prev_labels: list[tuple[str, date, date]] = []
    if window:
        prev_labels = buckets(window[0], window[1], kind)
        p_start, p_end = utc_bounds(window[0], window[1], zone)
        previous = _summarize(await _payment_rows(session, org_id, p_start, p_end),
                              await _refund_rows(session, org_id, p_start, p_end), zone, prev_labels, kind)
        members["previous"] = await _member_counts(session, org_id, p_start, p_end)

    currencies = {}
    for code in sorted(set(current) | set(previous)):
        entry = _currency_out(current.get(code), previous.get(code), bool(window))
        cur_series = (current.get(code) or {}).get("series") or {label: Decimal("0") for label, _a, _b in labels}
        prev_series = list(((previous.get(code) or {}).get("series") or {}).values())
        entry["trend"] = [{
            "label": label, "first_day": first.isoformat(), "last_day": last.isoformat(),
            "net": _money(cur_series.get(label, Decimal("0"))),
            "previous_label": prev_labels[i][0] if window and i < len(prev_labels) else None,
            "previous_net": (_money(prev_series[i]) if i < len(prev_series) else "0.00") if window else None,
        } for i, (label, first, last) in enumerate(labels)]
        currencies[code] = entry

    active_now = (await session.execute(select(func.count()).select_from(OrganizationMember).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.role == Role.MEMBER,
        OrganizationMember.member_status == MemberStatus.ACTIVE,
    ))).scalar_one()
    return {
        "date_from": date_from, "date_to": date_to, "timezone": zone.key, "bucket": kind,
        "compare": {"mode": compare, "date_from": window[0], "date_to": window[1]} if window else {"mode": "none"},
        "default_currency": org.default_currency if org else "USD",
        "currencies": currencies, "members": members, "active_members_now": int(active_now or 0),
        "basis": ("Cash basis in the gym's time zone. Payments count on the day they were collected, including "
                  "payments refunded later; refunds count on the day they happened. Net = collected - refunded. "
                  "New members = members added in the period by sign-up, invite, or import; started = first membership began; ended = memberships that expired or were "
                  "cancelled in the period. Currencies are never combined."),
    }


# ---------------------------------------------------------------- drill-down
async def _names(session: AsyncSession, org_id: str, member_ids: set[str]) -> dict[str, tuple[str, str]]:
    ids = {m for m in member_ids if m}
    if not ids:
        return {}
    rows = (await session.execute(select(OrganizationMember.id, OrganizationMember.display_name, User.full_name, User.email)
                                  .join(User, User.id == OrganizationMember.user_id)
                                  .where(OrganizationMember.organization_id == org_id, OrganizationMember.id.in_(ids)))).all()
    return {mid: (display or full or email, email) for mid, display, full, email in rows}


def _detail_window(date_from: date, date_to: date, bucket: str | None) -> tuple[date, date]:
    validate_range(date_from, date_to)
    if not bucket:
        return date_from, date_to
    try:
        if len(bucket) == 10:
            first = last = date.fromisoformat(bucket)
        elif len(bucket) == 7:
            year, month = int(bucket[:4]), int(bucket[5:7])
            first, last = date(year, month, 1), date(year, month, monthrange(year, month)[1])
        else:
            raise ValueError
    except ValueError as exc:
        raise HTTPException(status_code=422, detail="bucket must be YYYY-MM-DD or YYYY-MM.") from exc
    first, last = max(first, date_from), min(last, date_to)
    if first > last:
        raise HTTPException(status_code=422, detail="The bucket is outside the selected dates.")
    return first, last


async def money_details(session: AsyncSession, *, org_id: str, date_from: date, date_to: date, currency: str,
                        method: str | None, bucket: str | None) -> dict:
    if method is not None and method not in {m.value for m in PaymentMethod}:
        raise HTTPException(status_code=422, detail="Unknown payment method.")
    first, last = _detail_window(date_from, date_to, bucket)
    org = await session.get(Organization, org_id)
    zone = _zone(org.timezone if org else None)
    start, end = utc_bounds(first, last, zone)
    payments = [p for p in await _payment_rows(session, org_id, start, end)
                if p[1] == currency and (method is None or p[2].value == method)]
    refunds = [r for r in await _refund_rows(session, org_id, start, end)
               if r[1] == currency and (method is None or r[2].value == method)]
    plan_ids = {p[6] for p in payments if p[6]}
    plans = dict((await session.execute(select(MembershipPlan.id, MembershipPlan.name).where(
        MembershipPlan.organization_id == org_id, MembershipPlan.id.in_(plan_ids or {""})))).all())
    names = await _names(session, org_id, {p[5] for p in payments} | {r[5] for r in refunds})
    payments.sort(key=lambda p: (p[4], p[0]), reverse=True)
    refunds.sort(key=lambda r: (r[4], r[0]), reverse=True)
    return {
        "date_from": first, "date_to": last, "currency": currency, "method": method,
        "payment_count": len(payments), "refund_count": len(refunds),
        "gross": _money(sum((Decimal(str(p[3] or 0)) for p in payments), Decimal("0"))),
        "refunds": _money(sum((Decimal(str(r[3] or 0)) for r in refunds), Decimal("0"))),
        "payments": [{
            "payment_id": p[0], "at": p[4], "member_id": p[5], "member_name": names.get(p[5], ("Walk-in or deleted member", ""))[0],
            "method": p[2].value, "status": p[7].value, "amount": _money(Decimal(str(p[3] or 0))),
            "plan_name": plans.get(p[6]),
        } for p in payments[:DETAIL_LIMIT]],
        "refunds_list": [{
            "refund_id": r[0], "payment_id": r[6], "at": r[4], "member_id": r[5],
            "member_name": names.get(r[5], ("Walk-in or deleted member", ""))[0],
            "method": r[2].value, "amount": _money(Decimal(str(r[3] or 0))),
        } for r in refunds[:DETAIL_LIMIT]],
        "truncated": len(payments) > DETAIL_LIMIT or len(refunds) > DETAIL_LIMIT,
    }


async def member_details(session: AsyncSession, *, org_id: str, date_from: date, date_to: date, kind: str) -> dict:
    if kind not in {"new", "ended"}:
        raise HTTPException(status_code=422, detail="kind must be new or ended.")
    validate_range(date_from, date_to)
    org = await session.get(Organization, org_id)
    start, end = utc_bounds(date_from, date_to, _zone(org.timezone if org else None))
    if kind == "new":
        rows = (await session.execute(select(
            OrganizationMember.id, OrganizationMember.created_at, OrganizationMember.member_status,
        ).where(
            OrganizationMember.organization_id == org_id, OrganizationMember.role == Role.MEMBER,
            OrganizationMember.created_at >= start, OrganizationMember.created_at < end,
        ).order_by(OrganizationMember.created_at.desc()))).all()
        items = [(mid, at, status.value, None) for mid, at, status in rows]
    else:
        ended_at = func.coalesce(Subscription.cancelled_at, Subscription.current_period_end)
        rows = (await session.execute(select(Subscription.member_id, ended_at, Subscription.status, MembershipPlan.name)
                                      .join(MembershipPlan, MembershipPlan.id == Subscription.plan_id, isouter=True)
                                      .where(Subscription.organization_id == org_id,
                                             Subscription.status.in_([SubscriptionStatus.EXPIRED, SubscriptionStatus.CANCELLED]),
                                             ended_at >= start, ended_at < end)
                                      .order_by(ended_at.desc()))).all()
        seen, items = set(), []
        for mid, at, status, plan in rows:  # one row per member: their latest ended membership
            if mid not in seen:
                seen.add(mid)
                items.append((mid, at, status.value, plan))
    names = await _names(session, org_id, {i[0] for i in items})
    return {
        "kind": kind, "date_from": date_from, "date_to": date_to, "count": len(items),
        "members": [{"member_id": mid, "name": names.get(mid, ("Deleted member", ""))[0],
                     "email": names.get(mid, ("", ""))[1], "at": at, "status": status, "plan_name": plan}
                    for mid, at, status, plan in items[:DETAIL_LIMIT]],
        "truncated": len(items) > DETAIL_LIMIT,
    }
