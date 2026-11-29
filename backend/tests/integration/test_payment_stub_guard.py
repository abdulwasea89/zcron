"""On a production system, stand-in payment code must never give anything away."""

from __future__ import annotations

import pytest
from fastapi import HTTPException

from app.core.config import settings
from app.integrations.stripe_client import platform_stripe
from app.integrations.stripe_connect import connect_stripe
from tests.integration.test_member_detail import MEMBER_PWD, _provision, _signup


@pytest.fixture
def production(monkeypatch):
    def switch():
        monkeypatch.setattr(settings, "app_env", "production")
    return switch


async def test_signup_cannot_activate_without_real_money(client, production):
    org_code, plan_id, _headers, _org = await _provision(client)
    token = await _signup(client, org_code, plan_id, "free@m.com")
    production()
    r = await client.post("/api/v1/memberships/signup/pay", headers={"Idempotency-Key": "free-1"},
                          json={"org_code": org_code, "email": "free@m.com", "plan_id": plan_id, "signup_token": token})
    assert r.status_code == 503, r.text
    login = await client.post("/api/v1/auth/member-login",
                              json={"org_code": org_code, "email": "free@m.com", "password": MEMBER_PWD})
    assert login.json().get("member_status") != "active"


async def test_connect_shortcut_is_closed(client, production):
    _code, _plan, headers, _org = await _provision(client)
    production()
    assert (await client.post("/api/v1/organizations/me/connect/complete", headers=headers)).status_code == 404
    assert (await client.post("/api/v1/organizations/me/connect", headers=headers)).status_code == 503


@pytest.mark.parametrize("path", ["/api/v1/webhooks/stripe", "/api/v1/webhooks/stripe-connect"])
async def test_unsigned_stripe_events_are_refused(client, production, path):
    production()
    r = await client.post(path, json={"id": "evt_forged", "type": "payment_intent.succeeded", "data": {"object": {}}})
    assert r.status_code == 400


@pytest.mark.parametrize("call", [
    lambda: platform_stripe.create_customer("a@b.com"),
    lambda: platform_stripe.charge_first_month(customer_id="c", amount_cents=100, currency="usd", idempotency_key="k"),
    lambda: platform_stripe.create_subscription(customer_id="c", tier="pro"),
    lambda: connect_stripe.refund(connected_account_id="a", charge_id="ch", amount_cents=100, idempotency_key="k"),
])
async def test_fake_stripe_money_calls_fail(production, call):
    production()
    with pytest.raises(HTTPException) as error:
        await call()
    assert error.value.status_code == 503
