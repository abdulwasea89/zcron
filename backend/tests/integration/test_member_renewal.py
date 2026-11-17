"""Member-initiated renewal by card from the app (gym's own Stripe account)."""

from __future__ import annotations

from datetime import timedelta

import pytest
from sqlmodel import select

from app.core.constants import MemberStatus, SubscriptionStatus
from app.core.security import now_utc
from app.integrations.stripe_connect import ConnectPaymentResult, connect_stripe
from app.models.membership import OrganizationMember
from app.models.payment import Payment
from app.models.subscription import Subscription
from app.services import memberships_service
from tests.integration.test_member_detail import MEMBER_PWD, _member_id, _provision, _signup_and_pay


class FakeIntents:
    def __init__(self):
        self.created: list[dict] = []
        self.status: dict[str, str] = {}

    async def create(self, **kwargs):
        self.created.append(kwargs)
        intent_id = f"pi_renew_{len(self.created)}"
        self.status[intent_id] = "requires_payment_method"
        return ConnectPaymentResult(id=intent_id, status="requires_payment_method", amount=kwargs["amount_cents"],
                                    currency=kwargs["currency"], client_secret=f"{intent_id}_secret")

    async def inspect(self, *, connected_account_id, intent_id):
        amount = next(c["amount_cents"] for i, c in enumerate(self.created) if f"pi_renew_{i + 1}" == intent_id)
        return ConnectPaymentResult(id=intent_id, status=self.status[intent_id], amount=amount, currency="usd",
                                    charge_id="ch_1", payment_method_type="card", payment_method_id="pm_1")


@pytest.fixture
def intents(monkeypatch):
    fake = FakeIntents()
    monkeypatch.setattr(connect_stripe, "create_member_intent", fake.create)
    monkeypatch.setattr(connect_stripe, "inspect_member_intent", fake.inspect)
    return fake


async def _member_headers(client, org_code, email):
    r = await client.post("/api/v1/auth/member-login", json={"org_code": org_code, "email": email, "password": MEMBER_PWD})
    body = r.json()
    return {"Authorization": f"Bearer {body['access_token']}", "X-Organization-Id": body["user"]["org_id"]}


async def test_renewing_while_active_extends_the_same_membership(client, db, intents):
    org_code, plan_id, headers, _org = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "renew@m.com")
    member_id = await _member_id(client, headers, "renew@m.com")
    me = await _member_headers(client, org_code, "renew@m.com")
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    first_end = sub.current_period_end

    options = (await client.get("/api/v1/memberships/me/renewal", headers=me)).json()
    assert options["plans"][0]["plan_id"] == plan_id and options["plans"][0]["is_current"] is True
    assert options["plans"][0]["total"] == 149.0  # no joining fee on a repeat purchase

    start = await client.post("/api/v1/memberships/me/renewal/payment-intent", headers=me, json={"plan_id": plan_id})
    assert start.status_code == 200, start.text
    body = start.json()
    assert body["client_secret"].endswith("_secret") and body["connected_account_id"] and body["amount"] == 149.0
    assert intents.created[-1]["metadata"]["purpose"] == "member_renewal"

    unpaid = await client.post("/api/v1/memberships/me/renewal/confirm-payment", headers=me,
                               json={"payment_intent_id": body["payment_intent_id"]})
    assert unpaid.status_code == 402

    intents.status[body["payment_intent_id"]] = "succeeded"
    paid = await client.post("/api/v1/memberships/me/renewal/confirm-payment", headers=me,
                             json={"payment_intent_id": body["payment_intent_id"]})
    assert paid.status_code == 200, paid.text
    subs = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalars().all()
    assert len(subs) == 1  # extended, never a second overlapping membership
    await db.refresh(subs[0])
    assert subs[0].current_period_end > first_end + timedelta(days=27)
    payment = (await db.execute(select(Payment).where(Payment.stripe_payment_intent_id == body["payment_intent_id"]))).scalar_one()
    assert payment.status.value == "succeeded" and payment.subscription_id == subs[0].id

    # Confirming again (or the webhook arriving later) changes nothing.
    again = await client.post("/api/v1/memberships/me/renewal/confirm-payment", headers=me,
                              json={"payment_intent_id": body["payment_intent_id"]})
    assert again.status_code == 200
    await memberships_service.finalize_manual_renewal(db, payment)
    await db.refresh(subs[0])
    assert len((await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalars().all()) == 1


async def test_expired_member_renews_into_a_fresh_term(client, db, intents):
    org_code, plan_id, headers, _org = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "lapsed@m.com")
    member_id = await _member_id(client, headers, "lapsed@m.com")
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    sub.status, sub.current_period_end = SubscriptionStatus.EXPIRED, now_utc() - timedelta(days=3)
    member = await db.get(OrganizationMember, member_id)
    member.member_status = MemberStatus.EXPIRED
    db.add_all([sub, member])
    await db.commit()
    me = await _member_headers(client, org_code, "lapsed@m.com")

    body = (await client.post("/api/v1/memberships/me/renewal/payment-intent", headers=me, json={"plan_id": plan_id})).json()
    intents.status[body["payment_intent_id"]] = "succeeded"
    r = await client.post("/api/v1/memberships/me/renewal/confirm-payment", headers=me,
                          json={"payment_intent_id": body["payment_intent_id"]})
    assert r.status_code == 200, r.text
    await db.refresh(member)
    assert member.member_status == MemberStatus.ACTIVE
    active = (await db.execute(select(Subscription).where(Subscription.member_id == member_id,
                                                          Subscription.status == SubscriptionStatus.ACTIVE))).scalar_one()
    assert active.current_period_end > now_utc() + timedelta(days=27)


async def test_renewal_rules(client, db, intents):
    org_code, plan_id, headers, _org = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "rules@m.com")
    me = await _member_headers(client, org_code, "rules@m.com")
    assert (await client.post("/api/v1/memberships/me/renewal/payment-intent", headers=me,
                              json={"plan_id": "missing"})).status_code == 404
    draft = (await client.post("/api/v1/plans", headers=headers, json={
        "name": "Draft", "price": 10, "billing_type": "recurring", "cycle_unit": "month", "cycle_length": 1})).json()
    assert (await client.post("/api/v1/memberships/me/renewal/payment-intent", headers=me,
                              json={"plan_id": draft["id"]})).status_code == 404
    # Staff cannot use the member renewal endpoints.
    assert (await client.get("/api/v1/memberships/me/renewal", headers=headers)).status_code == 403
    member_id = await _member_id(client, headers, "rules@m.com")
    member = await db.get(OrganizationMember, member_id)
    member.banned = True
    db.add(member)
    await db.commit()
    blocked = await client.post("/api/v1/memberships/me/renewal/payment-intent", headers=me, json={"plan_id": plan_id})
    assert blocked.status_code in {401, 403, 409}


async def test_webhook_alone_completes_a_renewal(client, db, intents):
    """The member closes the app after paying: Stripe's webhook finishes it."""
    from app.services import webhook_service

    org_code, plan_id, headers, org_id = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "hook@m.com")
    member_id = await _member_id(client, headers, "hook@m.com")
    me = await _member_headers(client, org_code, "hook@m.com")
    first_end = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one().current_period_end
    body = (await client.post("/api/v1/memberships/me/renewal/payment-intent", headers=me, json={"plan_id": plan_id})).json()
    from app.models.organization import Organization
    org = await db.get(Organization, org_id)
    event = {"id": body["payment_intent_id"], "status": "succeeded", "amount_received": 14900, "currency": "usd",
             "latest_charge": "ch_hook", "metadata": {"purpose": "member_renewal"}}
    result = await webhook_service._connect_payment_succeeded(db, event, org.stripe_connect_account_id)
    await db.commit()
    assert result.get("renewal_payment_id")
    subs = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalars().all()
    assert len(subs) == 1 and subs[0].current_period_end > first_end + timedelta(days=27)
