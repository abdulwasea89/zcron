"""A second workspace stays locked until paid; Enterprise is never self-serve."""

from __future__ import annotations

import pytest
from sqlmodel import select

from app.core.constants import MemberStatus, SaasStatus
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from tests.helpers import OWNER_PROFILE, PASSWORD, latest_code_for, provision_org


@pytest.fixture(autouse=True)
def stripe_stub(monkeypatch):
    from app.services import organizations_service

    monkeypatch.setattr(organizations_service.platform_stripe, "live", False)


async def test_second_workspace_is_locked_until_checkout(client, db):
    _code, headers, first_org = await provision_org(client, email="multi@g.com", name="First Gym")
    r = await client.post("/api/v1/organizations/create", headers=headers, json={
        "details": {"name": "Second Gym", "default_currency": "USD"}, "tier": "pro"})
    assert r.status_code == 200, r.text
    body = r.json()
    second_id = body["organization"]["id"]
    assert second_id != first_org

    org = await db.get(Organization, second_id)
    assert org.onboarding_complete is False and org.saas_status == SaasStatus.TRIALING
    assert org.stripe_subscription_id is None  # nothing charged or activated here
    owner = (await db.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == second_id))).scalar_one()
    assert owner.member_status == MemberStatus.PENDING_PAYMENT

    # The new session is locked to setup: workspace tools refuse until paid.
    second = {"Authorization": f"Bearer {body['access_token']}", "X-Organization-Id": second_id}
    blocked = await client.get("/api/v1/members", headers=second)
    assert blocked.status_code == 403 and "Complete workspace setup" in blocked.json()["detail"]
    assert (await client.get("/api/v1/organizations/me", headers=second)).status_code == 200
    # The first workspace is unaffected.
    assert (await client.get("/api/v1/members", headers=headers)).status_code == 200


async def test_enterprise_cannot_be_self_served(client):
    _code, headers, _org = await provision_org(client, email="ent@g.com", name="Ent Gym")
    r = await client.post("/api/v1/organizations/create", headers=headers, json={
        "details": {"name": "Free Enterprise?", "default_currency": "USD"}, "tier": "enterprise"})
    assert r.status_code == 422 and "Contact sales" in r.json()["detail"]

    await client.post("/api/v1/auth/register", json={
        "full_name": "Eve", "email": "eve@g.com", "password": PASSWORD, "confirm_password": PASSWORD, **OWNER_PROFILE})
    _verified = _verified = await client.post("/api/v1/auth/verify-email", json={"email": "eve@g.com", "code": latest_code_for("eve@g.com")})
    registered = await client.post("/api/v1/organizations/register", headers={"Authorization": f"Bearer {_verified.json()['access_token']}"}, json={
        "owner_email": "eve@g.com", "details": {"name": "Eve Gym", "default_currency": "USD"}, "tier": "enterprise"})
    assert registered.status_code == 422 and "Contact sales" in registered.json()["detail"]


async def test_production_without_stripe_refuses_direct_registration(client, monkeypatch):
    from app.core.config import settings

    await client.post("/api/v1/auth/register", json={
        "full_name": "Pat", "email": "pat@g.com", "password": PASSWORD, "confirm_password": PASSWORD, **OWNER_PROFILE})
    _verified = _verified = await client.post("/api/v1/auth/verify-email", json={"email": "pat@g.com", "code": latest_code_for("pat@g.com")})
    monkeypatch.setattr(settings, "app_env", "production")
    r = await client.post("/api/v1/organizations/register", headers={"Authorization": f"Bearer {_verified.json()['access_token']}"}, json={
        "owner_email": "pat@g.com", "details": {"name": "Pat Gym", "default_currency": "USD"}, "tier": "starter"})
    assert r.status_code == 503
