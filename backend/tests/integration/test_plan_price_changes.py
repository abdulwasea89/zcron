"""Plan price changes: confirmation, typo warnings, and repairing member prices.

Reproduces a real incident: a $2,000 plan was saved as $20,000, members paid
$20,000 at the front desk, and correcting the plan back to $2,000 left those
members saved at $20,000 for every renewal.
"""

from __future__ import annotations

import pytest
from sqlmodel import select

from app.models.audit_log import AuditLog
from app.models.payment import Payment
from app.models.plan import MembershipPlan
from app.models.subscription import Subscription
from tests.integration.test_member_detail import _member_id, _provision, _signup


async def _cash(client, headers, member_id, plan_id, amount, key):
    return await client.post("/api/v1/cash/log", headers={**headers, "Idempotency-Key": key}, json={
        "member_id": member_id, "plan_id": plan_id, "amount": amount, "method": "mobile_wallet"})


@pytest.mark.asyncio
async def test_live_plan_price_changes_need_confirmation(client, db):
    _code, plan_id, headers, _org = await _provision(client)  # published "Monthly" at 149
    before = (await db.get(MembershipPlan, plan_id)).updated_at

    blocked = await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={"price": 1490})
    assert blocked.status_code == 409
    assert "USD 149.00 to USD 1,490.00" in blocked.json()["detail"]

    preview = (await client.get(f"/api/v1/plans/{plan_id}/price-change-preview?price=1490", headers=headers)).json()
    assert preview["unusual"] is True and preview["ratio"] == 10.0 and preview["members_on_plan"] == 0
    mild = (await client.get(f"/api/v1/plans/{plan_id}/price-change-preview?price=159", headers=headers)).json()
    assert mild["unusual"] is False

    ok = await client.patch(f"/api/v1/plans/{plan_id}", headers=headers,
                            json={"price": 159, "confirm_price_change": True})
    assert ok.status_code == 200 and ok.json()["price"] == 159
    # Other edits never need the confirmation.
    assert (await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={"name": "Monthly+"})).status_code == 200
    plan = await db.get(MembershipPlan, plan_id)
    await db.refresh(plan)
    assert plan.updated_at > before
    audit = (await db.execute(select(AuditLog).where(AuditLog.entity_id == plan_id, AuditLog.action == "plan.updated")
                              .order_by(AuditLog.created_at))).scalars().all()
    assert '"price_change_confirmed": true' in audit[0].metadata_json

    draft = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Draft", "price": 10, "billing_type": "recurring", "cycle_unit": "month", "cycle_length": 1})
    assert (await client.patch(f"/api/v1/plans/{draft.json()['id']}", headers=headers, json={"price": 100})).status_code == 200


@pytest.mark.asyncio
async def test_corrected_typo_price_can_be_applied_to_members_without_touching_payments(client, db):
    org_code, plan_id, headers, org_id = await _provision(client)
    await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={"price": 2000, "confirm_price_change": True})
    # The typo: 2,000 saved as 20,000 while the plan is live.
    await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={"price": 20000, "confirm_price_change": True})
    await _signup(client, org_code, plan_id, "overcharged@member.com")
    member_id = await _member_id(client, headers, "overcharged@member.com")
    # Front desk can only log the plan's current quote, so the 20,000 is accepted.
    assert (await _cash(client, headers, member_id, plan_id, 2000, "k-low")).status_code == 422
    paid = await _cash(client, headers, member_id, plan_id, 20000, "k-high")
    assert paid.status_code == 201, paid.text

    # The owner corrects the plan; the member stays saved at 20,000.
    await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={"price": 2000, "confirm_price_change": True})
    groups = (await client.get("/api/v1/plans/legacy-prices", headers=headers)).json()
    assert groups == [{"plan_id": plan_id, "plan_name": "Monthly", "currency": "USD", "current_price": 2000.0,
                       "members_above_current": 1, "highest_member_price": 20000.0}]

    stale = await client.post(f"/api/v1/plans/{plan_id}/lower-member-prices", headers=headers, json={"expected_price": 1999})
    assert stale.status_code == 409
    fixed = await client.post(f"/api/v1/plans/{plan_id}/lower-member-prices", headers=headers, json={"expected_price": 2000})
    assert fixed.status_code == 200 and fixed.json() == {"updated": 1, "new_price": 2000.0}
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    await db.refresh(sub)
    assert sub.price_snapshot == 2000
    assert (await client.get("/api/v1/plans/legacy-prices", headers=headers)).json() == []
    # Repeating is harmless, and recorded money is never rewritten.
    assert (await client.post(f"/api/v1/plans/{plan_id}/lower-member-prices", headers=headers,
                              json={"expected_price": 2000})).json()["updated"] == 0
    payment = (await db.execute(select(Payment).where(Payment.member_id == member_id))).scalar_one()
    assert payment.amount == 20000
    audit = (await db.execute(select(AuditLog).where(AuditLog.action == "subscription.price_lowered"))).scalar_one()
    assert audit.entity_id == member_id and audit.organization_id == org_id


@pytest.mark.asyncio
async def test_member_prices_are_never_raised_and_repair_is_owner_only(client, db):
    org_code, plan_id, headers, _org = await _provision(client)
    await _signup(client, org_code, plan_id, "cheap@member.com")
    member_id = await _member_id(client, headers, "cheap@member.com")
    assert (await _cash(client, headers, member_id, plan_id, 149, "k-1")).status_code == 201
    await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={"price": 199, "confirm_price_change": True})
    assert (await client.get("/api/v1/plans/legacy-prices", headers=headers)).json() == []
    r = await client.post(f"/api/v1/plans/{plan_id}/lower-member-prices", headers=headers, json={"expected_price": 199})
    assert r.json()["updated"] == 0
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    await db.refresh(sub)
    assert sub.price_snapshot == 149  # existing member keeps the lower price they joined at

    from tests.integration.test_attendance import _provision_front_desk
    desk = await _provision_front_desk(client, headers, org_code, email="desk@price.com")
    assert (await client.post(f"/api/v1/plans/{plan_id}/lower-member-prices", headers=desk,
                              json={"expected_price": 199})).status_code == 403


@pytest.mark.asyncio
async def test_repeat_cash_payment_is_questioned_then_extends_instead_of_overlapping(client, db):
    """The incident's second half: the same member was logged three times in
    two minutes, creating three overlapping one-month subscriptions."""

    org_code, plan_id, headers, _org = await _provision(client)
    await _signup(client, org_code, plan_id, "twice@member.com")
    member_id = await _member_id(client, headers, "twice@member.com")
    first = await _cash(client, headers, member_id, plan_id, 149, "pay-1")
    assert first.status_code == 201, first.text
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    first_end = sub.current_period_end

    again = await _cash(client, headers, member_id, plan_id, 149, "pay-2")
    assert again.status_code == 409 and "Possible duplicate" in again.json()["detail"]
    assert len((await db.execute(select(Payment).where(Payment.member_id == member_id))).scalars().all()) == 1

    confirmed = await client.post("/api/v1/cash/log", headers={**headers, "Idempotency-Key": "pay-3"}, json={
        "member_id": member_id, "plan_id": plan_id, "amount": 149, "method": "cash", "confirm_duplicate": True})
    assert confirmed.status_code == 201, confirmed.text
    subs = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalars().all()
    assert len(subs) == 1  # one membership, now two terms long
    await db.refresh(subs[0])
    assert subs[0].current_period_end > first_end
    assert first_end.month % 12 + 1 == subs[0].current_period_end.month
    payments = (await db.execute(select(Payment).where(Payment.member_id == member_id))).scalars().all()
    assert {p.subscription_id for p in payments} == {subs[0].id}


@pytest.mark.asyncio
async def test_class_pack_repurchase_adds_classes(client, db):
    org_code, _plan_id, headers, _org = await _provision(client)
    pack = (await client.post("/api/v1/plans", headers=headers, json={
        "name": "10-pack", "price": 200, "billing_type": "one_time_pack", "pack_size": 10})).json()
    await client.post(f"/api/v1/plans/{pack['id']}/publish", headers=headers)
    await _signup(client, org_code, pack["id"], "pack@member.com")
    member_id = await _member_id(client, headers, "pack@member.com")
    assert (await _cash(client, headers, member_id, pack["id"], 200, "pk-1")).status_code == 201
    r = await client.post("/api/v1/cash/log", headers={**headers, "Idempotency-Key": "pk-2"}, json={
        "member_id": member_id, "plan_id": pack["id"], "amount": 200, "method": "cash", "confirm_duplicate": True})
    assert r.status_code == 201, r.text
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    await db.refresh(sub)
    assert sub.classes_remaining == 20
