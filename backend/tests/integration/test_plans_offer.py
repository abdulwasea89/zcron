"""Offer-kind aware plan creation, spec validation, and filtering (Phase 0).

Gym orgs create membership offers (offer_kind defaults to membership) exactly as
before; office orgs must create space offers carrying a spec validated against
office-offer.json; academy orgs create course offers. Spec errors and
cross-industry offer kinds are rejected with 422.
"""

from __future__ import annotations

import pytest

from tests.helpers import OWNER_PROFILE, latest_code_for

PASSWORD = "Sup3rStr0ng!Pass"


async def _provision(client, *, name: str, email: str, industry: str = "gym") -> tuple[dict, str]:
    """Register + verify an owner and provision an org. Returns (headers, org_id)."""
    r = await client.post("/api/v1/auth/register", json={
        "full_name": "Venue Owner",
        "email": email,
        "password": PASSWORD,
        "confirm_password": PASSWORD,
        **OWNER_PROFILE,
    })
    assert r.status_code == 201, r.text
    code = latest_code_for(email)
    r = _verified = await client.post("/api/v1/auth/verify-email", json={"email": email, "code": code})
    assert r.status_code == 200, r.text

    details = {"name": name, "country": "US", "default_currency": "USD", "industry": industry}
    r = await client.post("/api/v1/organizations/register", headers={"Authorization": f"Bearer {_verified.json()['access_token']}"}, json={
        "owner_email": email, "details": details, "tier": "starter",
    })
    assert r.status_code == 200, r.text
    body = r.json()
    headers = {
        "Authorization": f"Bearer {body['access_token']}",
        "X-Organization-Id": body["organization"]["id"],
    }
    return headers, body["organization"]["id"]


@pytest.mark.asyncio
async def test_gym_default_offer_is_membership(client):
    headers, _ = await _provision(client, name="Old Iron", email="gym@p.com")
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Monthly", "price": 149.0, "billing_type": "recurring",
    })
    assert r.status_code == 201, r.text
    assert r.json()["offer_kind"] == "membership"
    assert r.json()["spec"] is None


@pytest.mark.asyncio
async def test_office_space_offer_with_valid_spec(client):
    headers, _ = await _provision(client, name="Flex Spaces", email="off@p.com", industry="office")
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Dedicated desk", "price": 300.0, "billing_type": "recurring",
        "offer_kind": "space",
        "spec": {"space_type": "fixed_desk", "seats_included": 1, "term": "monthly", "billing": "company_invoice"},
    })
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["offer_kind"] == "space"
    assert body["spec"]["space_type"] == "fixed_desk"
    assert body["spec"]["term"] == "monthly"


@pytest.mark.asyncio
async def test_office_offer_requires_spec_and_rejects_invalid(client):
    headers, _ = await _provision(client, name="Shared Hub", email="off2@p.com", industry="office")

    # Missing spec entirely.
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "No spec", "price": 100.0, "offer_kind": "space",
    })
    assert r.status_code == 422, r.text

    # Spec missing the required 'billing' property.
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Bad spec", "price": 100.0, "offer_kind": "space",
        "spec": {"space_type": "hot_desk", "term": "monthly"},
    })
    assert r.status_code == 422, r.text


@pytest.mark.asyncio
async def test_cross_industry_offer_rejected(client):
    headers, _ = await _provision(client, name="Flex Spaces 2", email="off3@p.com", industry="office")
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Membership? no", "price": 9.0, "offer_kind": "membership",
    })
    assert r.status_code == 422
    assert "only supports space offers" in r.json()["detail"]


@pytest.mark.asyncio
async def test_academy_course_offer(client):
    headers, _ = await _provision(client, name="Bright Minds", email="acad@p.com", industry="academy")
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "O-Level Maths Term", "price": 250.0,
        "offer_kind": "course",
        "spec": {"course_id": "c1", "term": "2026-09", "installments": 2},
    })
    assert r.status_code == 201, r.text
    body = r.json()
    assert body["offer_kind"] == "course"
    assert body["spec"]["installments"] == 2


@pytest.mark.asyncio
async def test_list_plans_filters_by_offer_kind(client):
    headers, _ = await _provision(client, name="Flex Filters", email="off4@p.com", industry="office")
    for i in range(2):
        r = await client.post("/api/v1/plans", headers=headers, json={
            "name": f"Desk {i}", "price": 200.0, "offer_kind": "space",
            "spec": {"space_type": "hot_desk", "seats_included": 1, "term": "monthly", "billing": "card"},
        })
        assert r.status_code == 201, r.text

    r = await client.get("/api/v1/plans", headers=headers)
    assert len(r.json()) == 2
    r = await client.get("/api/v1/plans?offer_kind=space", headers=headers)
    assert len(r.json()) == 2
    r = await client.get("/api/v1/plans?offer_kind=course", headers=headers)
    assert r.json() == []


@pytest.mark.asyncio
async def test_update_plan_persists_billing_type_and_spec(client):
    """An edit must move the core columns *and* the vertical spec. Previously
    PlanUpdate omitted billing_type/offer_kind/spec, so those edits were
    silently dropped and the table never changed."""

    headers, _ = await _provision(client, name="Edit Hub", email="off5@p.com", industry="office")
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Hot desk", "price": 100.0, "billing_type": "recurring",
        "offer_kind": "space",
        "spec": {"space_type": "hot_desk", "term": "monthly", "billing": "company_invoice"},
    })
    assert r.status_code == 201, r.text
    plan_id = r.json()["id"]

    r = await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={
        "name": "Hot desk v2", "price": 120.0, "billing_type": "one_time_pack",
        "offer_kind": "space",
        "spec": {"space_type": "fixed_desk", "term": "annual", "billing": "company_invoice", "room_credits": 4},
    })
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["name"] == "Hot desk v2"
    assert body["price"] == 120.0
    assert body["billing_type"] == "one_time_pack"
    assert body["spec"]["space_type"] == "fixed_desk"
    assert body["spec"]["term"] == "annual"
    assert body["spec"]["room_credits"] == 4

    # An invalid spec on update is rejected, not silently stored.
    r = await client.patch(f"/api/v1/plans/{plan_id}", headers=headers, json={
        "spec": {"space_type": "hot_desk", "term": "monthly"},
    })
    assert r.status_code == 422, r.text


@pytest.mark.asyncio
async def test_plan_summary_generated_and_recorded(client):
    """The first view generates + records the AI summary; later reads reuse it."""

    headers, _ = await _provision(client, name="Summary Hub", email="off6@p.com", industry="office")
    r = await client.post("/api/v1/plans", headers=headers, json={
        "name": "Private office", "price": 450.0, "billing_type": "recurring",
        "offer_kind": "space",
        "spec": {"space_type": "private_office", "term": "monthly", "billing": "company_invoice",
                 "room_credits": 8},
    })
    assert r.status_code == 201, r.text
    plan_id = r.json()["id"]
    assert r.json()["summary"] is None

    r = await client.post(f"/api/v1/plans/{plan_id}/summary", headers=headers)
    assert r.status_code == 200, r.text
    summary = r.json()["summary"]
    assert summary and summary.strip()

    # Recorded — a second view returns the same text rather than regenerating.
    again = await client.post(f"/api/v1/plans/{plan_id}/summary", headers=headers)
    assert again.json()["summary"] == summary

    # And it now rides along on the list.
    listed = await client.get("/api/v1/plans", headers=headers)
    assert listed.json()[0]["summary"] == summary
