"""Safepay: owner setup, member checkout, verified settlement and refunds.

Safepay itself is replaced by an in-memory fake behind the real HTTP client, so
the request paths, headers and payload shapes are exercised too.
"""

from __future__ import annotations

import hashlib
import hmac
import json
from datetime import datetime, timedelta, timezone

import httpx
import pytest
from cryptography.fernet import Fernet
from sqlmodel import select

from app.core.config import settings
from app.core.constants import ConnectStatus, MemberStatus
from app.core.security import now_utc
from app.integrations.email import outbox
from app.integrations import safepay
from app.models.gym_payment_account import GymPaymentAccount
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.subscription import Subscription
from app.services.saas_billing_service import enforce_lifecycle
from app.workers.pending_payment_recovery import recover_pending_payments
from tests.integration.test_member_detail import MEMBER_PWD, _member_id, _provision, _signup, _signup_and_pay
from tests.integration.test_owner_checkout_onboarding import ONBOARDING, _verified_owner

PUBLIC, SECRET, HOOK = "sec_public_key_1", "super-secret-key-1", "webhook-secret-1"


class FakeSafepay:
    def __init__(self):
        self.trackers: dict[str, dict] = {}
        self.calls: list[tuple[str, str]] = []
        self.down = False

    def handler(self, request: httpx.Request) -> httpx.Response:
        path, method = request.url.path, request.method
        self.calls.append((method, path))
        if self.down:
            return httpx.Response(503, text="unavailable")
        if request.headers.get("X-SFPY-MERCHANT-SECRET") != SECRET:
            return httpx.Response(401, json={"data": None})
        if path == "/client/passport/v1/token":
            return httpx.Response(200, json={"data": "tbt-token"})
        if method == "POST" and path == "/order/payments/v3/":
            body = json.loads(request.content)
            token = f"track_{len(self.trackers) + 1:04d}"
            self.trackers[token] = {
                "token": token, "state": "TRACKER_STARTED", "client": body["merchant_api_key"],
                "environment": "sandbox",
                "purchase_totals": {"quote_amount": {"currency": body["currency"], "amount": body["amount"]}},
            }
            return httpx.Response(201, json={"data": {"tracker": self.trackers[token]}})
        if method == "GET" and path.startswith("/reporter/api/v1/payments/"):
            return httpx.Response(200, json={"data": self.trackers[path.rsplit("/", 1)[1]]})
        if method == "POST" and path.endswith("/refund"):
            tracker = self.trackers[path.split("/")[-2]]
            amount = json.loads(request.content)["amount"]
            left = tracker["charge"]["balance"]["amount"] - amount
            tracker["charge"]["balance"]["amount"] = left
            tracker["state"] = "TRACKER_REFUNDED" if left == 0 else "TRACKER_PARTIAL_REFUND"
            return httpx.Response(200, json={"data": {"tracker": tracker}})
        return httpx.Response(404, json={"data": None})

    def pay(self, token: str):
        tracker = self.trackers[token]
        tracker["state"] = "TRACKER_ENDED"
        tracker["charge"] = {"balance": dict(tracker["purchase_totals"]["quote_amount"])}


@pytest.fixture
def fake(monkeypatch):
    server = FakeSafepay()
    original = safepay.SafepayClient.__init__

    def init(self, **kwargs):
        original(self, **{**kwargs, "transport": httpx.MockTransport(server.handler)})

    monkeypatch.setattr(safepay.SafepayClient, "__init__", init)
    monkeypatch.setattr(settings, "payment_encryption_key", Fernet.generate_key().decode())
    return server


def _credentials(**overrides):
    return {"environment": "sandbox", "public_key": PUBLIC, "secret_key": SECRET, "webhook_secret": HOOK, **overrides}


async def _setup(client, db, email="sp@m.com"):
    org_code, plan_id, owner, org_id = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, email)
    r = await client.put("/api/v1/payments/providers/safepay", headers=owner, json=_credentials())
    assert r.status_code == 200, r.text
    login = (await client.post("/api/v1/auth/member-login",
                               json={"org_code": org_code, "email": email, "password": MEMBER_PWD})).json()
    me = {"Authorization": f"Bearer {login['access_token']}", "X-Organization-Id": login["user"]["org_id"]}
    return org_code, plan_id, owner, me, r.json(), await _member_id(client, owner, email)


async def _checkout(client, me, plan_id):
    r = await client.post("/api/v1/memberships/me/renewal/safepay-checkout", headers=me, json={"plan_id": plan_id})
    assert r.status_code == 200, r.text
    return r.json()


async def _confirm(client, me, payment_id):
    return await client.post("/api/v1/memberships/me/renewal/safepay-confirm", headers=me, json={"payment_id": payment_id})


async def _webhook(client, url, kind, data, secret=HOOK, compact_only=False):
    event = {"token": "evt_1", "type": kind, "version": "2.0.0", "data": data}
    body = json.dumps(event, indent=2).encode()
    signed = json.dumps(event, separators=(",", ":")).encode() if compact_only else body
    signature = hmac.new(secret.encode(), signed, hashlib.sha512).hexdigest()
    return await client.post(url[url.index("/api/v1"):], content=body, headers={"X-SFPY-SIGNATURE": signature})


async def _payment(db, payment_id):
    return await db.get(Payment, payment_id, populate_existing=True)


async def test_owner_connects_and_secrets_are_encrypted_and_never_returned(client, db, fake):
    _code, _plan, owner, me, account, _member = await _setup(client, db)
    assert account["connected"] and "/api/v1/webhooks/safepay/" in account["webhook_url"]
    status = (await client.get("/api/v1/payments/providers/safepay", headers=owner)).text
    assert SECRET not in status and HOOK not in status
    row = (await db.execute(select(GymPaymentAccount))).scalar_one()
    assert SECRET not in row.secret_key_ciphertext and HOOK not in row.webhook_secret_ciphertext
    # Members can't see or change the gym's payment account.
    assert (await client.get("/api/v1/payments/providers/safepay", headers=me)).status_code == 403
    assert (await client.put("/api/v1/payments/providers/safepay", headers=me, json=_credentials())).status_code == 403


async def test_wrong_keys_are_rejected(client, db, fake):
    _code, _plan, owner, _org = await _provision(client)
    r = await client.put("/api/v1/payments/providers/safepay", headers=owner,
                         json=_credentials(secret_key="not-the-secret"))
    assert r.status_code == 422
    assert (await db.execute(select(GymPaymentAccount))).first() is None


async def test_live_system_refuses_sandbox_keys(client, db, fake, monkeypatch):
    _code, _plan, owner, _org = await _provision(client)
    monkeypatch.setattr(settings, "app_env", "production")
    r = await client.put("/api/v1/payments/providers/safepay", headers=owner, json=_credentials())
    assert r.status_code in {422, 503}
    assert (await db.execute(select(GymPaymentAccount))).first() is None


async def test_membership_activates_only_after_safepay_confirms(client, db, fake):
    _code, plan_id, _owner, me, _account, member_id = await _setup(client, db)
    sub = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalar_one()
    first_end = sub.current_period_end

    start = await _checkout(client, me, plan_id)
    assert start["checkout_url"].startswith("https://sandbox.api.getsafepay.com/embedded/?")
    assert "tracker=track_0001" in start["checkout_url"] and SECRET not in start["checkout_url"]
    tracker = fake.trackers["track_0001"]
    assert tracker["purchase_totals"]["quote_amount"]["amount"] == 14900  # minor units

    assert (await _confirm(client, me, start["payment_id"])).json()["status"] == "pending"
    fake.pay("track_0001")
    assert (await _confirm(client, me, start["payment_id"])).json()["status"] == "active"
    assert (await _confirm(client, me, start["payment_id"])).json()["status"] == "active"
    subs = (await db.execute(select(Subscription).where(Subscription.member_id == member_id)
                             .execution_options(populate_existing=True))).scalars().all()
    assert len(subs) == 1 and subs[0].current_period_end > first_end + timedelta(days=27)


async def test_retrying_checkout_reuses_the_same_payment(client, db, fake):
    _code, plan_id, _owner, me, _account, _member = await _setup(client, db)
    first = await _checkout(client, me, plan_id)
    second = await _checkout(client, me, plan_id)
    assert first["payment_id"] == second["payment_id"] and len(fake.trackers) == 1
    fake.pay("track_0001")
    third = await _checkout(client, me, plan_id)  # paid in another tab: don't charge again
    assert third["status"] == "paid" and third["checkout_url"] is None and len(fake.trackers) == 1


async def test_webhook_settles_once_and_cannot_be_forged(client, db, fake):
    _code, plan_id, _owner, me, account, member_id = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    url, data = account["webhook_url"], {"tracker": "track_0001", "state": "TRACKER_ENDED", "amount": 14900}

    forged = await _webhook(client, url, "payment.succeeded", data, secret="attacker-secret")
    assert forged.status_code == 400
    # Correctly signed, but Safepay says it isn't paid: nothing changes.
    assert (await _webhook(client, url, "payment.succeeded", data)).json()["ignored"] == "payment.succeeded"
    assert (await _payment(db, start["payment_id"])).status.value == "pending"

    fake.pay("track_0001")
    for compact_only in (False, True):  # either signing style Safepay documents
        assert (await _webhook(client, url, "payment.succeeded", data, compact_only=compact_only)).status_code == 200
    payment = await _payment(db, start["payment_id"])
    assert payment.status.value == "succeeded" and payment.subscription_id
    subs = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalars().all()
    assert len(subs) == 1


async def test_wrong_amount_is_never_credited(client, db, fake):
    _code, plan_id, _owner, me, _account, _member = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    fake.pay("track_0001")
    fake.trackers["track_0001"]["purchase_totals"]["quote_amount"]["amount"] = 100
    assert (await _confirm(client, me, start["payment_id"])).status_code == 409
    assert (await _payment(db, start["payment_id"])).status.value == "pending"


async def test_unreachable_safepay_asks_for_webhook_retry(client, db, fake):
    _code, plan_id, _owner, me, account, _member = await _setup(client, db)
    await _checkout(client, me, plan_id)
    fake.pay("track_0001")
    fake.down = True
    r = await _webhook(client, account["webhook_url"], "payment.succeeded", {"tracker": "track_0001"})
    assert r.status_code == 502


async def test_declined_attempt_is_not_final(client, db, fake):
    _code, plan_id, _owner, me, account, _member = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    await _webhook(client, account["webhook_url"], "payment.failed",
                   {"tracker": "track_0001", "category": "PAYMENT_METHOD_ERROR"})
    payment = await _payment(db, start["payment_id"])
    assert payment.status.value == "pending" and payment.provider_error == "PAYMENT_METHOD_ERROR"


async def test_refund_goes_to_safepay_and_is_recorded_once(client, db, fake):
    _code, plan_id, owner, me, account, _member = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    fake.pay("track_0001")
    await _confirm(client, me, start["payment_id"])

    r = await client.post("/api/v1/payments/refund", headers={**owner, "Idempotency-Key": "refund-1"},
                          json={"payment_id": start["payment_id"], "amount": 49.0})
    assert r.status_code == 200, r.text
    assert fake.trackers["track_0001"]["charge"]["balance"]["amount"] == 10000
    # Safepay's own notification of that refund must not count it twice.
    await _webhook(client, account["webhook_url"], "payment.refunded", {"tracker": "track_0001", "balance": 10000})
    payment = await _payment(db, start["payment_id"])
    assert payment.refunded_amount == 49.0 and payment.status.value == "partially_refunded"


async def test_dashboard_refund_is_mirrored_and_blocks_a_double_refund(client, db, fake):
    _code, plan_id, owner, me, account, _member = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    fake.pay("track_0001")
    await _confirm(client, me, start["payment_id"])
    # Refunded in Safepay's dashboard; our records don't know yet.
    fake.trackers["track_0001"]["state"] = "TRACKER_PARTIAL_REFUND"
    fake.trackers["track_0001"]["charge"]["balance"]["amount"] = 4900

    blocked = await client.post("/api/v1/payments/refund", headers={**owner, "Idempotency-Key": "refund-2"},
                                json={"payment_id": start["payment_id"], "amount": 100.0})
    assert blocked.status_code == 409
    await _webhook(client, account["webhook_url"], "payment.refunded", {"tracker": "track_0001", "balance": 4900})
    assert (await _payment(db, start["payment_id"])).refunded_amount == 100.0


async def test_one_gym_webhook_cannot_touch_another_gym(client, db, fake):
    _code, plan_id, _owner, me, account, _member = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    fake.pay("track_0001")
    row = (await db.execute(select(GymPaymentAccount))).scalar_one()
    unknown = account["webhook_url"].replace(row.webhook_token, "someone-else")
    assert (await _webhook(client, unknown, "payment.succeeded", {"tracker": "track_0001"})).status_code == 404
    assert (await _payment(db, start["payment_id"])).status.value == "pending"


async def test_disabled_gym_offers_no_online_payment(client, db, fake):
    _code, plan_id, owner, me, _account, member_id = await _setup(client, db)
    assert (await client.get("/api/v1/memberships/me/renewal", headers=me)).json()["safepay_available"] is True
    assert (await client.delete("/api/v1/payments/providers/safepay", headers=owner)).status_code == 200
    assert (await client.get("/api/v1/memberships/me/renewal", headers=me)).json()["safepay_available"] is False
    r = await client.post("/api/v1/memberships/me/renewal/safepay-checkout", headers=me, json={"plan_id": plan_id})
    assert r.status_code == 409
    assert await db.get(OrganizationMember, member_id)


async def test_missed_webhook_is_recovered_by_the_background_sweep(client, db, fake, session_maker):
    _code, plan_id, _owner, me, _account, _member = await _setup(client, db)
    start = await _checkout(client, me, plan_id)
    later = now_utc() + timedelta(hours=1)
    unpaid = await recover_pending_payments(session_maker, now=later)
    assert unpaid["pending"] == 1 and (await _payment(db, start["payment_id"])).status.value == "pending"
    fake.pay("track_0001")
    settled = await recover_pending_payments(session_maker, now=later + timedelta(hours=1))
    assert settled["settled"] == 1
    payment = await _payment(db, start["payment_id"])
    assert payment.status.value == "succeeded" and payment.subscription_id


async def test_money_from_a_replaced_checkout_is_still_applied(client, db, fake):
    _code, plan_id, _owner, me, account, member_id = await _setup(client, db)
    first = await _checkout(client, me, plan_id)
    fake.trackers["track_0001"]["state"] = "TRACKER_EXPIRED"
    second = await _checkout(client, me, plan_id)
    assert second["payment_id"] != first["payment_id"]
    assert (await _payment(db, first["payment_id"])).status.value == "failed"
    fake.pay("track_0001")  # the old page was paid after all
    await _webhook(client, account["webhook_url"], "payment.succeeded", {"tracker": "track_0001"})
    payment = await _payment(db, first["payment_id"])
    assert payment.status.value == "succeeded" and payment.subscription_id


async def test_keys_first_then_webhook_secret_later(client, db, fake):
    _code, _plan, owner, _org = await _provision(client)
    url = "/api/v1/payments/providers/safepay"
    without_secret = {"environment": "sandbox", "public_key": PUBLIC}
    assert (await client.put(url, headers=owner, json=without_secret)).status_code == 422
    first = (await client.put(url, headers=owner, json={**without_secret, "secret_key": SECRET})).json()
    assert first["connected"] and first["webhook_secret_saved"] is False
    # No webhook can be accepted until the secret is saved.
    assert (await _webhook(client, first["webhook_url"], "payment.succeeded", {}, secret="")).status_code == 400
    second = (await client.put(url, headers=owner, json={**without_secret, "webhook_secret": HOOK})).json()
    assert second["webhook_secret_saved"] is True and second["webhook_url"] == first["webhook_url"]
    assert (await _webhook(client, first["webhook_url"], "payment.succeeded", {})).status_code == 200


# ------------------------------------------------------------- new gym (platform)
PLATFORM_HOOK = "platform-webhook-secret"


@pytest.fixture
def platform(fake, monkeypatch):
    monkeypatch.setattr(settings, "safepay_platform_public_key", PUBLIC)
    monkeypatch.setattr(settings, "safepay_platform_secret_key", SECRET)
    monkeypatch.setattr(settings, "safepay_platform_webhook_secret", PLATFORM_HOOK)
    monkeypatch.setattr(settings, "stripe_secret_key", "")  # Stripe is not needed
    return fake


async def _new_gym_checkout(client, headers, **overrides):
    r = await client.post("/api/v1/organizations/onboarding/checkout", headers=headers,
                          json={**ONBOARDING, **overrides})
    assert r.status_code == 200, r.text
    return r.json()


async def test_new_gym_pays_through_safepay_and_unlocks_only_when_paid(client, platform):
    _body, headers = await _verified_owner(client, "newgym@g.com")
    checkout = await _new_gym_checkout(client, headers)
    assert checkout["session_id"] == "track_0001" and "sandbox.api.getsafepay.com/embedded/" in checkout["checkout_url"]
    assert platform.trackers["track_0001"]["purchase_totals"]["quote_amount"] == {"currency": "USD", "amount": 7900}
    confirm = "/api/v1/organizations/onboarding/confirm"
    assert (await client.post(confirm, headers=headers, json={"session_id": "track_0001"})).status_code == 402
    assert (await client.get("/api/v1/members", headers=headers)).status_code == 403
    platform.pay("track_0001")
    # Safepay may append its own query string to the return address.
    done = await client.post(confirm, headers=headers, json={"session_id": "track_0001?tracker=track_0001"})
    assert done.status_code == 200, done.text
    assert done.json()["onboarding_complete"] and done.json()["saas_status"] == "active" and done.json()["saas_tier"] == "pro"
    assert (await client.get("/api/v1/members", headers=headers)).status_code == 200


async def test_new_gym_gets_the_tier_it_paid_for(client, platform):
    _body, headers = await _verified_owner(client, "tier@g.com")
    await _new_gym_checkout(client, headers, tier="starter")
    await _new_gym_checkout(client, headers, tier="pro")  # changed their mind
    platform.pay("track_0001")                               # but paid the cheaper page
    r = await client.post("/api/v1/organizations/onboarding/confirm", headers=headers, json={"session_id": "track_0001"})
    assert r.status_code == 200 and r.json()["saas_tier"] == "starter"


async def test_another_gym_cannot_use_someones_payment(client, platform):
    _a, first = await _verified_owner(client, "first@g.com")
    _b, second = await _verified_owner(client, "second@g.com")
    await _new_gym_checkout(client, first)
    platform.pay("track_0001")
    r = await client.post("/api/v1/organizations/onboarding/confirm", headers=second, json={"session_id": "track_0001"})
    assert r.status_code == 400
    assert (await client.get("/api/v1/members", headers=second)).status_code == 403


async def test_platform_webhook_unlocks_the_gym(client, platform):
    _body, headers = await _verified_owner(client, "hook@g.com")
    await _new_gym_checkout(client, headers)
    platform.pay("track_0001")
    url = "http://test/api/v1/webhooks/safepay-platform"
    assert (await _webhook(client, url, "payment.succeeded", {"tracker": "track_0001"}, secret=HOOK)).status_code == 400
    assert (await _webhook(client, url, "payment.succeeded", {"tracker": "track_0001"}, secret=PLATFORM_HOOK)).status_code == 200
    assert (await client.get("/api/v1/organizations/me", headers=headers)).json()["onboarding_complete"]


# ------------------------------------------------------------- new member signup
async def _pending_member(client, db, email="new@m.com"):
    org_code, plan_id, owner, _org = await _provision(client)
    await client.put("/api/v1/payments/providers/safepay", headers=owner, json=_credentials())
    await _signup(client, org_code, plan_id, email)
    login = (await client.post("/api/v1/auth/member-login",
                               json={"org_code": org_code, "email": email, "password": MEMBER_PWD})).json()
    me = {"Authorization": f"Bearer {login['access_token']}", "X-Organization-Id": login["user"]["org_id"]}
    return org_code, plan_id, owner, me, await _member_id(client, owner, email)


async def test_new_member_pays_signup_through_safepay(client, db, fake):
    org_code, plan_id, _owner, me, member_id = await _pending_member(client, db)
    assert (await client.get("/api/v1/memberships/me/payment-providers", headers=me)).json() == {"safepay": True}
    r = await client.post("/api/v1/memberships/me/signup/safepay-checkout", headers=me, json={"plan_id": plan_id})
    assert r.status_code == 200, r.text
    start = r.json()
    assert f"%2Fjoin%2F{org_code}" in start["checkout_url"]
    confirm = "/api/v1/memberships/me/signup/safepay-confirm"
    assert (await client.post(confirm, headers=me, json={"payment_id": start["payment_id"]})).json()["status"] == "pending"
    fake.pay("track_0001")
    assert (await client.post(confirm, headers=me, json={"payment_id": start["payment_id"]})).json()["status"] == "active"
    member = await db.get(OrganizationMember, member_id, populate_existing=True)
    assert member.member_status.value == "active"
    subs = (await db.execute(select(Subscription).where(Subscription.member_id == member_id))).scalars().all()
    assert len(subs) == 1


async def test_signup_paid_after_cash_activation_is_not_lost(client, db, fake):
    _code, plan_id, owner, me, member_id = await _pending_member(client, db)
    start = (await client.post("/api/v1/memberships/me/signup/safepay-checkout", headers=me,
                               json={"plan_id": plan_id})).json()
    member = await db.get(OrganizationMember, member_id)
    member.member_status = MemberStatus.ACTIVE  # activated at the desk meanwhile
    db.add(member)
    await db.commit()
    fake.pay("track_0001")
    r = await client.post("/api/v1/memberships/me/signup/safepay-confirm", headers=me,
                          json={"payment_id": start["payment_id"]})
    assert r.status_code == 200, r.text
    payment = await _payment(db, start["payment_id"])
    assert payment.status.value == "succeeded" and payment.subscription_id


async def test_platform_fee_never_appears_as_the_gyms_money(client, platform):
    _body, headers = await _verified_owner(client, "books@g.com")
    await _new_gym_checkout(client, headers)
    platform.pay("track_0001")
    await client.post("/api/v1/organizations/onboarding/confirm", headers=headers, json={"session_id": "track_0001"})
    assert (await client.get("/api/v1/payments", headers=headers)).json() == []
    today = datetime.now(timezone.utc).date().isoformat()
    export = await client.get(f"/api/v1/finance/payments.csv?date_from={today}&date_to={today}", headers=headers)
    assert export.status_code == 200 and "saas_subscription" not in export.text
    assert (await client.get("/api/v1/analytics/headline", headers=headers)).json().get("today_revenue", 0) == 0
    # It stays visible where it belongs: the owner's workspace billing.
    billing = (await client.get("/api/v1/saas-billing/invoices", headers=headers)).json()["items"]
    assert [(row["amount"], row["status"]) for row in billing] == [(79.0, "succeeded")]


async def test_connecting_safepay_completes_the_payout_setup_step(client, db, fake):
    _code, _plan, owner, org_id = await _provision(client)
    org = await db.get(Organization, org_id)
    org.stripe_connect_status, org.checklist_stripe_connected = ConnectStatus.NONE, False
    db.add(org)
    await db.commit()
    await client.put("/api/v1/payments/providers/safepay", headers=owner, json=_credentials())
    assert (await db.get(Organization, org_id, populate_existing=True)).checklist_stripe_connected
    await client.delete("/api/v1/payments/providers/safepay", headers=owner)
    assert not (await db.get(Organization, org_id, populate_existing=True)).checklist_stripe_connected


# -------------------------------------------------- monthly workspace renewal
async def _paid_gym(client, platform, email="renew@g.com"):
    body, headers = await _verified_owner(client, email)
    await _new_gym_checkout(client, headers)
    platform.pay("track_0001")
    await client.post("/api/v1/organizations/onboarding/confirm", headers=headers, json={"session_id": "track_0001"})
    return body["organization_id"], headers


async def _set_period(db, org_id, days):
    org = await db.get(Organization, org_id, populate_existing=True)
    org.saas_current_period_end = now_utc() + timedelta(days=days)
    db.add(org)
    await db.commit()
    return org.saas_current_period_end


async def _lifecycle(session_maker, org_id):
    async with session_maker.begin() as session:
        await enforce_lifecycle(session, org=await session.get(Organization, org_id))


async def test_renewal_opens_near_the_end_and_adds_exactly_one_month(client, db, platform):
    org_id, headers = await _paid_gym(client, platform)
    url = "/api/v1/saas-billing/safepay"
    info = (await client.get(url, headers=headers)).json()
    assert info["billed_by_safepay"] and not info["can_pay"]
    assert (await client.post(f"{url}/checkout", headers=headers, json={"tier": "pro"})).status_code == 409
    end = await _set_period(db, org_id, 3)
    start = await client.post(f"{url}/checkout", headers=headers, json={"tier": "starter"})
    assert start.status_code == 200, start.text
    reference = start.json()["session_id"]
    assert (await client.post(f"{url}/confirm", headers=headers, json={"reference": reference})).status_code == 402
    platform.pay(reference)
    for _ in range(2):  # browser return, then again
        r = await client.post(f"{url}/confirm", headers=headers, json={"reference": reference})
        assert r.status_code == 200, r.text
    hook = "http://test/api/v1/webhooks/safepay-platform"
    assert (await _webhook(client, hook, "payment.succeeded", {"tracker": reference}, secret=PLATFORM_HOOK)).status_code == 200
    org = await db.get(Organization, org_id, populate_existing=True)
    assert org.saas_current_period_end == end + timedelta(days=30)
    assert org.saas_tier.value == "starter" and org.saas_status.value == "active"


async def test_unpaid_month_locks_the_gym_and_paying_restores_it(client, db, platform, session_maker):
    org_id, headers = await _paid_gym(client, platform)
    await _set_period(db, org_id, 2)
    emails_before = len(outbox)
    await _lifecycle(session_maker, org_id)
    await _lifecycle(session_maker, org_id)
    assert len(outbox) == emails_before + 1  # one reminder
    await _set_period(db, org_id, -1)
    await _lifecycle(session_maker, org_id)
    org = await db.get(Organization, org_id, populate_existing=True)
    assert org.saas_status.value == "past_due" and org.saas_grace_until
    org.saas_grace_until = now_utc() - timedelta(minutes=1)
    db.add(org)
    await db.commit()
    await _lifecycle(session_maker, org_id)
    assert (await db.get(Organization, org_id, populate_existing=True)).saas_status.value == "read_only"
    url = "/api/v1/saas-billing/safepay"
    reference = (await client.post(f"{url}/checkout", headers=headers, json={"tier": "pro"})).json()["session_id"]
    platform.pay(reference)
    await client.post(f"{url}/confirm", headers=headers, json={"reference": reference})
    org = await db.get(Organization, org_id, populate_existing=True)
    assert org.saas_status.value == "active" and org.saas_grace_until is None
    assert org.saas_current_period_end > now_utc() + timedelta(days=29)


async def test_gyms_not_billed_by_safepay_are_never_expired(client, db, platform, session_maker):
    _code, _plan, owner, org_id = await _provision(client)
    await _set_period(db, org_id, -40)
    before = (await db.get(Organization, org_id, populate_existing=True)).saas_status
    await _lifecycle(session_maker, org_id)
    assert (await db.get(Organization, org_id, populate_existing=True)).saas_status == before
    assert not (await client.get("/api/v1/saas-billing/safepay", headers=owner)).json()["billed_by_safepay"]


async def test_abandoned_checkouts_are_not_invoices(client, platform):
    _body, headers = await _verified_owner(client, "abandon@g.com")
    await _new_gym_checkout(client, headers, tier="starter")
    await _new_gym_checkout(client, headers, tier="pro")
    platform.pay("track_0002")
    await client.post("/api/v1/organizations/onboarding/confirm", headers=headers, json={"session_id": "track_0002"})
    items = (await client.get("/api/v1/saas-billing/invoices", headers=headers)).json()["items"]
    assert [row["status"] for row in items] == ["succeeded"]


async def test_mobile_signup_signs_in_only_after_payment(client, db, fake):
    org_code, plan_id, owner, _org = await _provision(client)
    await client.put("/api/v1/payments/providers/safepay", headers=owner, json=_credentials())
    token = await _signup(client, org_code, plan_id, "phone@m.com")
    base = "/api/v1/memberships/signup"
    assert (await client.get(f"{base}/payment-providers?org_code={org_code}")).json() == {"safepay": True}
    who = {"org_code": org_code, "signup_token": token}
    assert (await client.post(f"{base}/safepay-checkout", json={**who, "signup_token": "forged", "plan_id": plan_id})).status_code == 401
    start = await client.post(f"{base}/safepay-checkout", json={**who, "plan_id": plan_id})
    assert start.status_code == 200, start.text
    confirm = {**who, "payment_id": start.json()["payment_id"]}
    unpaid = (await client.post(f"{base}/safepay-confirm", json=confirm)).json()
    assert unpaid == {"status": "pending", "session": None}
    fake.pay("track_0001")
    done = (await client.post(f"{base}/safepay-confirm", json=confirm)).json()
    assert done["status"] == "active" and done["session"]["access_token"]
    headers = {"Authorization": f"Bearer {done['session']['access_token']}",
               "X-Organization-Id": done["session"]["organization_id"]}
    assert (await client.get("/api/v1/memberships/me/renewal", headers=headers)).status_code == 200
