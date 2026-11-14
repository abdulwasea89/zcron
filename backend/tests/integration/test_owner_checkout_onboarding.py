"""Owner signup paid through Stripe-hosted Checkout (web and mobile).

Stripe is faked at the client boundary; the tests check what Acron sends and
that a workspace unlocks only when Stripe reports a completed, paid session.
"""

from __future__ import annotations

from datetime import datetime, timedelta

import pytest

from app.core.config import settings
from app.integrations.stripe_client import CheckoutSession, platform_stripe
from tests.helpers import OWNER_PROFILE, PASSWORD, latest_code_for


class FakeCheckout:
    def __init__(self):
        self.created: list[dict] = []
        self.sessions: dict[str, CheckoutSession] = {}

    async def create_customer(self, email, name=None, *, idempotency_key=None):
        return "cus_test"

    async def create_saas_checkout(self, **kwargs):
        self.created.append(kwargs)
        session = CheckoutSession(id=f"cs_test_{len(self.created)}", url=f"https://checkout.stripe.test/{len(self.created)}",
                                  status="open", payment_status="unpaid", mode="subscription", customer_id="cus_test",
                                  metadata={"organization_id": kwargs["org_id"], "tier": kwargs["tier"],
                                            "return_to": "mobile" if kwargs.get("app_return") else "web"})
        self.sessions[session.id] = session
        return session

    async def retrieve_checkout_session(self, session_id):
        return self.sessions.get(session_id)

    async def expire_checkout_session(self, session_id):
        self.sessions[session_id].status = "expired"

    def pay(self, session_id, amount_cents):
        s = self.sessions[session_id]
        s.status, s.payment_status, s.amount_total, s.currency = "complete", "paid", amount_cents, "usd"
        s.subscription_id, s.subscription_status = "sub_test", "active"
        s.current_period_end = datetime.utcnow() + timedelta(days=30)


@pytest.fixture
def stripe_fake(monkeypatch):
    fake = FakeCheckout()
    monkeypatch.setattr(settings, "stripe_secret_key", "sk_test_fake_for_tests")
    monkeypatch.setattr(type(platform_stripe), "ready", property(lambda self: True))
    for name in ("create_customer", "create_saas_checkout", "retrieve_checkout_session", "expire_checkout_session"):
        monkeypatch.setattr(platform_stripe, name, getattr(fake, name))
    return fake


async def _verified_owner(client, email):
    await client.post("/api/v1/auth/register", json={
        "full_name": "Alex Owner", "email": email, "password": PASSWORD, "confirm_password": PASSWORD, **OWNER_PROFILE})
    r = await client.post("/api/v1/auth/verify-email", json={"email": email, "code": latest_code_for(email)})
    assert r.status_code == 200, r.text
    body = r.json()
    return body, {"Authorization": f"Bearer {body['access_token']}", "X-Organization-Id": body["organization_id"]}


ONBOARDING = {"full_name": "Alex Owner", "phone": "+15555550100",
              "details": {"name": "Iron Pulse", "default_currency": "USD", "timezone": "UTC", "country": "US"},
              "tier": "pro"}


async def test_verify_email_returns_a_session_locked_to_setup(client):
    body, headers = await _verified_owner(client, "locked@g.com")
    assert body["message"] == "Email verified." and body["access_token"] and body["refresh_token"]
    assert (await client.get("/api/v1/organizations/me", headers=headers)).status_code == 200
    blocked = await client.get("/api/v1/members", headers=headers)
    assert blocked.status_code == 403 and "Complete workspace setup" in blocked.json()["detail"]


async def test_mobile_checkout_returns_to_the_app_and_unlocks_only_when_paid(client, stripe_fake):
    _body, headers = await _verified_owner(client, "mobile@g.com")
    r = await client.post("/api/v1/organizations/onboarding/checkout", headers=headers,
                          json={**ONBOARDING, "return_to": "mobile"})
    assert r.status_code == 200, r.text
    checkout = r.json()
    assert checkout["checkout_url"].startswith("https://checkout.stripe.test/")
    assert stripe_fake.created[-1]["app_return"] is True and stripe_fake.created[-1]["amount_cents"] == 7900

    # Not paid yet: the workspace stays locked.
    unpaid = await client.post("/api/v1/organizations/onboarding/confirm", headers=headers,
                               json={"session_id": checkout["session_id"]})
    assert unpaid.status_code == 402
    assert (await client.get("/api/v1/members", headers=headers)).status_code == 403

    stripe_fake.pay(checkout["session_id"], 7900)
    paid = await client.post("/api/v1/organizations/onboarding/confirm", headers=headers,
                             json={"session_id": checkout["session_id"]})
    assert paid.status_code == 200, paid.text
    assert paid.json()["name"] == "Iron Pulse" and paid.json()["saas_tier"] == "pro"
    me = (await client.get("/api/v1/auth/me", headers=headers)).json()
    assert me["role"] == "owner" and me["org_id"] == checkout_org(headers)
    assert (await client.get("/api/v1/members", headers=headers)).status_code == 200


def checkout_org(headers):
    return headers["X-Organization-Id"]


async def test_web_and_mobile_checkouts_are_not_mixed(client, stripe_fake):
    _body, headers = await _verified_owner(client, "both@g.com")
    web = (await client.post("/api/v1/organizations/onboarding/checkout", headers=headers, json=ONBOARDING)).json()
    assert stripe_fake.created[-1]["app_return"] is False
    # Switching to the app makes a new session that returns to the app.
    mobile = (await client.post("/api/v1/organizations/onboarding/checkout", headers=headers,
                                json={**ONBOARDING, "return_to": "mobile"})).json()
    assert mobile["session_id"] != web["session_id"] and stripe_fake.created[-1]["app_return"] is True
    assert stripe_fake.sessions[web["session_id"]].status == "expired"
    # The expired web session can no longer unlock the workspace.
    stale = await client.post("/api/v1/organizations/onboarding/confirm", headers=headers,
                              json={"session_id": web["session_id"]})
    assert stale.status_code == 400


async def test_wrong_amount_or_other_workspace_never_unlocks(client, stripe_fake):
    _body, headers = await _verified_owner(client, "short@g.com")
    checkout = (await client.post("/api/v1/organizations/onboarding/checkout", headers=headers,
                                  json={**ONBOARDING, "return_to": "mobile"})).json()
    stripe_fake.pay(checkout["session_id"], 9900)  # more than the Pro price
    assert (await client.post("/api/v1/organizations/onboarding/confirm", headers=headers,
                              json={"session_id": checkout["session_id"]})).status_code == 402
    _other_body, other = await _verified_owner(client, "other@g.com")
    assert (await client.post("/api/v1/organizations/onboarding/confirm", headers=other,
                              json={"session_id": checkout["session_id"]})).status_code == 400


def test_app_return_urls_point_at_the_handoff_page(monkeypatch):
    captured = {}

    class Sessions:
        @staticmethod
        def create(**kwargs):
            captured.update(kwargs)
            return type("S", (), {"id": "cs_1", "url": "https://x", "status": "open", "payment_status": "unpaid",
                                  "mode": "subscription", "customer": "cus", "subscription": None,
                                  "metadata": kwargs["metadata"], "amount_total": 2900, "currency": "usd"})()

    fake_stripe = type("Stripe", (), {"checkout": type("C", (), {"Session": Sessions})})
    from app.integrations import stripe_client

    monkeypatch.setattr(stripe_client, "_stripe", fake_stripe)
    monkeypatch.setattr(platform_stripe, "live", True)
    monkeypatch.setattr(settings, "frontend_url", "https://app.example.com")
    import asyncio

    asyncio.run(platform_stripe.create_saas_checkout(customer_id="cus", org_id="org", tier="starter", amount_cents=2900,
                                                     currency="usd", idempotency_key="k", app_return=True))
    assert captured["success_url"] == "https://app.example.com/checkout/return?result=success&session_id={CHECKOUT_SESSION_ID}"
    assert captured["cancel_url"] == "https://app.example.com/checkout/return?result=cancelled"
    assert captured["metadata"]["return_to"] == "mobile"
