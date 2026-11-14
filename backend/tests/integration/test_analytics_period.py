"""Analytics period report: comparisons, drill-down, and cash-basis rules."""

from __future__ import annotations

from datetime import date, datetime
from decimal import Decimal

import pytest
from sqlmodel import select

from app.core.constants import (
    AttendanceMethod, AttendanceSource, MemberStatus, PaymentKind, PaymentMethod, PaymentStatus, Role,
    SubscriptionStatus,
)
from app.models.attendance import Attendance
from app.models.audit_log import AuditLog
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.payment_refund import PaymentRefund
from app.models.plan import MembershipPlan
from app.models.subscription import Subscription
from app.models.user import User
from app.services.analytics_period_service import buckets, comparison_range
from tests.helpers import provision_org


async def _gym(client, monkeypatch, email):
    from app.services import organizations_service

    monkeypatch.setattr(organizations_service.platform_stripe, "live", False)
    _code, headers, org_id = await provision_org(client, email=email, name="Analytics Gym")
    return headers, org_id


async def _member(db, org_id, email, name, joined=None, status=MemberStatus.ACTIVE, added=None):
    user = User(email=email, full_name=name, hashed_password="x")
    db.add(user)
    await db.flush()
    member = OrganizationMember(organization_id=org_id, user_id=user.id, role=Role.MEMBER,
                                member_status=status, joined_at=joined, created_at=added or joined)
    db.add(member)
    await db.flush()
    return member


def _pay(org_id, member_id, amount, paid_at, method=PaymentMethod.CARD, currency="USD", status=PaymentStatus.SUCCEEDED, **extra):
    return Payment(organization_id=org_id, member_id=member_id, amount=amount, currency=currency, method=method,
                   status=status, kind=PaymentKind.MEMBER_FEE, paid_at=paid_at, idempotency_key=f"k-{paid_at}-{amount}-{method}",
                   **extra)


@pytest.mark.asyncio
async def test_period_report_compares_windows_on_a_cash_basis(client, db, monkeypatch):
    headers, org_id = await _gym(client, monkeypatch, "an-owner@example.com")
    org = await db.get(Organization, org_id)
    org.timezone = "America/New_York"
    a = await _member(db, org_id, "a@m.com", "Ana", joined=datetime(2026, 11, 3, 15))
    b = await _member(db, org_id, "b@m.com", "Ben", joined=datetime(2026, 10, 10, 15))
    # Imported in November, never activated: added but not started.
    await _member(db, org_id, "c@m.com", "Cara", status=MemberStatus.PENDING_ACTIVATION, added=datetime(2026, 11, 2, 15))
    plan = MembershipPlan(organization_id=org_id, name="Monthly", price=100)
    db.add(plan)
    await db.flush()

    # November (current window, gym-local)
    card = _pay(org_id, a.id, 100, datetime(2026, 11, 5, 15), plan_id=plan.id)
    cash = _pay(org_id, a.id, 40, datetime(2026, 11, 6, 15), method=PaymentMethod.CASH)
    # Collected in November and fully refunded in November: counts as +60 and -60.
    refunded = _pay(org_id, b.id, 60, datetime(2026, 11, 7, 15), status=PaymentStatus.REFUNDED)
    # 03:00 UTC on Nov 1 is still Oct 31 in New York: belongs to October.
    late_oct = _pay(org_id, b.id, 25, datetime(2026, 11, 1, 3))
    eur = _pay(org_id, a.id, 30, datetime(2026, 11, 8, 15), currency="EUR")
    pending = _pay(org_id, a.id, 999, datetime(2026, 11, 9, 15), status=PaymentStatus.PENDING)
    # October (previous window)
    oct_pay = _pay(org_id, b.id, 80, datetime(2026, 10, 12, 15), status=PaymentStatus.PARTIALLY_REFUNDED)
    # Legacy refund (no ledger row) recorded on the October payment in November.
    oct_pay.refunded_amount = 20
    oct_pay.refunded_at = datetime(2026, 11, 10, 15)
    db.add_all([card, cash, refunded, late_oct, eur, pending, oct_pay])
    await db.flush()
    db.add(PaymentRefund(organization_id=org_id, payment_id=refunded.id, amount=Decimal("60"), currency="USD",
                         occurred_at=datetime(2026, 11, 20, 15), source="provider"))
    db.add(Subscription(organization_id=org_id, member_id=b.id, plan_id=plan.id, status=SubscriptionStatus.EXPIRED,
                        current_period_end=datetime(2026, 11, 15, 12)))
    db.add(Attendance(organization_id=org_id, member_id=a.id, checked_in_at=datetime(2026, 11, 4, 15),
                      method=AttendanceMethod.MANUAL, source=AttendanceSource.FRONT_DESK))
    db.add(Attendance(organization_id=org_id, member_id=a.id, checked_in_at=datetime(2026, 11, 6, 15),
                      method=AttendanceMethod.MANUAL, source=AttendanceSource.FRONT_DESK))
    # Another gym's money never appears.
    _other_headers, other_id = await _gym(client, monkeypatch, "an-other@example.com")
    db.add(_pay(other_id, None, 5000, datetime(2026, 11, 5, 15)))
    await db.commit()

    r = await client.get("/api/v1/analytics/period?date_from=2026-11-01&date_to=2026-11-30", headers=headers)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["bucket"] == "day" and body["timezone"] == "America/New_York"
    assert body["compare"] == {"mode": "previous_period", "date_from": "2026-10-02", "date_to": "2026-10-31"}
    usd = body["currencies"]["USD"]
    # 100 + 40 + 60 collected; refunds 60 (ledger) + 20 (legacy) dated in November.
    assert usd["current"]["gross"] == "200.00" and usd["current"]["refunds"] == "80.00" and usd["current"]["net"] == "120.00"
    assert usd["current"]["payments"] == 3
    assert usd["current"]["by_method"]["cash"] == {"gross": "40.00", "refunds": "0.00", "net": "40.00"}
    assert usd["current"]["by_method"]["card"]["net"] == "80.00"
    # October: 80 collected on Oct 12 plus the 25 that is Oct 31 locally.
    assert usd["previous"]["gross"] == "105.00" and usd["previous"]["net"] == "105.00"
    assert body["currencies"]["EUR"]["current"]["net"] == "30.00"
    assert body["currencies"]["EUR"]["previous"]["net"] == "0.00"
    trend = {t["label"]: t for t in usd["trend"]}
    assert len(usd["trend"]) == 30
    assert trend["2026-11-05"]["net"] == "100.00" and trend["2026-11-20"]["net"] == "-60.00"
    assert trend["2026-11-30"]["previous_label"] == "2026-10-31" and trend["2026-11-30"]["previous_net"] == "25.00"
    assert body["members"]["current"] == {"new_members": 2, "started_memberships": 1, "ended_memberships": 1,
                                          "visits": 2, "unique_visitors": 1}
    assert body["members"]["previous"]["new_members"] == 1
    assert body["active_members_now"] == 2

    year = (await client.get("/api/v1/analytics/period?date_from=2026-11-01&date_to=2026-11-30&compare=previous_year",
                             headers=headers)).json()
    assert year["compare"]["date_from"] == "2025-11-01" and year["currencies"]["USD"]["previous"]["net"] == "0.00"
    none = (await client.get("/api/v1/analytics/period?date_from=2026-11-01&date_to=2026-11-30&compare=none",
                             headers=headers)).json()
    assert none["compare"] == {"mode": "none"} and none["currencies"]["USD"]["previous"] is None

    # Drill-down returns exactly the rows behind the numbers.
    cash_rows = (await client.get("/api/v1/analytics/period/payments?date_from=2026-11-01&date_to=2026-11-30"
                                  "&currency=usd&method=cash", headers=headers)).json()
    assert cash_rows["gross"] == "40.00" and [p["member_name"] for p in cash_rows["payments"]] == ["Ana"]
    all_rows = (await client.get("/api/v1/analytics/period/payments?date_from=2026-11-01&date_to=2026-11-30"
                                 "&currency=USD", headers=headers)).json()
    assert all_rows["gross"] == usd["current"]["gross"] and all_rows["refunds"] == usd["current"]["refunds"]
    assert {p["plan_name"] for p in all_rows["payments"]} == {"Monthly", None}
    day = (await client.get("/api/v1/analytics/period/payments?date_from=2026-11-01&date_to=2026-11-30"
                            "&currency=USD&bucket=2026-11-20", headers=headers)).json()
    assert day["payment_count"] == 0 and day["refunds"] == "60.00"
    ended = (await client.get("/api/v1/analytics/period/members?date_from=2026-11-01&date_to=2026-11-30&kind=ended",
                              headers=headers)).json()
    assert [(m["name"], m["plan_name"], m["status"]) for m in ended["members"]] == [("Ben", "Monthly", "expired")]
    new = (await client.get("/api/v1/analytics/period/members?date_from=2026-11-01&date_to=2026-11-30&kind=new",
                            headers=headers)).json()
    assert [(m["name"], m["status"]) for m in new["members"]] == [("Ana", "active"), ("Cara", "pending_activation")]
    audits = (await db.execute(select(AuditLog.action).where(AuditLog.organization_id == org_id,
                                                             AuditLog.action.like("analytics.%")))).scalars().all()
    assert "analytics.payments_drilldown_viewed" in audits and "analytics.members_drilldown_viewed" in audits


@pytest.mark.asyncio
async def test_period_inputs_are_validated_and_role_gated(client, monkeypatch):
    headers, _org_id = await _gym(client, monkeypatch, "an-valid@example.com")
    base = "/api/v1/analytics/period"
    assert (await client.get(f"{base}?date_from=2026-11-30&date_to=2026-11-01", headers=headers)).status_code == 422
    assert (await client.get(f"{base}?date_from=2025-01-01&date_to=2026-11-30", headers=headers)).status_code == 422
    assert (await client.get(f"{base}?date_from=2026-11-01&date_to=2026-11-30&compare=forever", headers=headers)).status_code == 422
    q = "date_from=2026-11-01&date_to=2026-11-30&currency=USD"
    assert (await client.get(f"{base}/payments?{q}&method=bitcoin", headers=headers)).status_code == 422
    assert (await client.get(f"{base}/payments?{q}&bucket=2026-12-05", headers=headers)).status_code == 422
    assert (await client.get(f"{base}/payments?{q}&bucket=yesterday", headers=headers)).status_code == 422
    assert (await client.get(f"{base}/members?date_from=2026-11-01&date_to=2026-11-30&kind=all", headers=headers)).status_code == 422

    from tests.integration.test_attendance import _provision_front_desk
    from tests.helpers import provision_org as _p  # noqa: F401
    org_code = (await client.get("/api/v1/organizations/me", headers=headers)).json()["org_code"]
    desk = await _provision_front_desk(client, headers, org_code, email="an-desk@example.com")
    assert (await client.get(f"{base}?date_from=2026-11-01&date_to=2026-11-30", headers=desk)).status_code == 403
    assert (await client.get(f"{base}/payments?{q}", headers=desk)).status_code == 403


def test_comparison_windows_and_buckets():
    assert comparison_range(date(2026, 11, 1), date(2026, 11, 30), "previous_period") == (date(2026, 10, 2), date(2026, 10, 31))
    assert comparison_range(date(2024, 2, 29), date(2024, 3, 31), "previous_year") == (date(2023, 2, 28), date(2023, 3, 31))
    assert comparison_range(date(2026, 1, 1), date(2026, 1, 1), "none") is None
    months = buckets(date(2026, 1, 15), date(2026, 4, 10), "month")
    assert [(label, first.isoformat(), last.isoformat()) for label, first, last in months] == [
        ("2026-01", "2026-01-15", "2026-01-31"), ("2026-02", "2026-02-01", "2026-02-28"),
        ("2026-03", "2026-03-01", "2026-03-31"), ("2026-04", "2026-04-01", "2026-04-10")]
