"""Staff invites for an email that already has an account need that account's password."""

from __future__ import annotations

import pytest

from tests.helpers import OWNER_PROFILE, latest_code_for

PASSWORD = "Sup3rStr0ng!Pass"


async def _owner(client, email: str, gym: str):
    await client.post("/api/v1/auth/register", json={
        "full_name": gym + " Owner", "email": email,
        "password": PASSWORD, "confirm_password": PASSWORD, **OWNER_PROFILE,
    })
    _verified = _verified = await client.post("/api/v1/auth/verify-email", json={"email": email, "code": latest_code_for(email)})
    body = (await client.post("/api/v1/organizations/register", headers={"Authorization": f"Bearer {_verified.json()['access_token']}"}, json={
        "owner_email": email, "details": {"name": gym, "default_currency": "USD"}, "tier": "pro",
    })).json()
    return {"Authorization": f"Bearer {body['access_token']}", "X-Organization-Id": body["organization"]["id"]}


@pytest.mark.asyncio
async def test_invite_to_existing_account_cannot_take_it_over(client, monkeypatch):
    from app.services import organizations_service

    monkeypatch.setattr(organizations_service.platform_stripe, "live", False)
    victim = await _owner(client, "victim-owner@example.com", "Victim Gym")
    attacker = await _owner(client, "attacker-owner@example.com", "Attacker Gym")

    # The attacking gym invites the victim's email and sees the code itself.
    invite = await client.post("/api/v1/staff/invites", headers=attacker,
                               json={"role": "manager", "email": "victim-owner@example.com"})
    code = invite.json()["code"]

    stolen = await client.post("/api/v1/staff/invites/redeem", json={
        "code": code, "full_name": "Whoever", "password": "Different!Pass123",
    })
    assert stolen.status_code == 401, stolen.text
    assert "access_token" not in stolen.json()

    # The real person, with their real password, can still accept it — and then
    # legitimately belongs to both gyms.
    accepted = await client.post("/api/v1/staff/invites/redeem", json={
        "code": code, "full_name": "Victim Owner", "password": PASSWORD,
    })
    assert accepted.status_code == 200, accepted.text
    headers = {"Authorization": f"Bearer {accepted.json()['access_token']}",
               "X-Organization-Id": attacker["X-Organization-Id"]}
    orgs = (await client.get("/api/v1/auth/my-organizations", headers=headers)).json()
    assert {o["organization_id"] if "organization_id" in o else o["id"] for o in orgs} >= {
        victim["X-Organization-Id"], attacker["X-Organization-Id"],
    }


@pytest.mark.asyncio
async def test_member_invite_cannot_reset_an_existing_accounts_password(client, monkeypatch):
    from app.services import organizations_service

    monkeypatch.setattr(organizations_service.platform_stripe, "live", False)
    await _owner(client, "member-victim@example.com", "Victim Gym Two")
    attacker = await _owner(client, "member-attacker@example.com", "Attacker Gym Two")
    org_code = (await client.get("/api/v1/organizations/me", headers=attacker)).json()["org_code"]

    # In stub/undelivered mode the inviting gym gets the code back.
    invite = await client.post("/api/v1/members/invite", headers=attacker,
                               json={"email": "member-victim@example.com"})
    assert invite.status_code == 201, invite.text
    code = invite.json()["invite_code"]
    assert code

    hijack = await client.post("/api/v1/memberships/invite/redeem", json={
        "org_code": org_code, "email": "member-victim@example.com", "code": code,
        "password": "Attacker!Pass123",
    })
    assert hijack.status_code == 401, hijack.text

    # The victim's own password still works; the attacker's never does.
    ok = await client.post("/api/v1/auth/login", json={"email": "member-victim@example.com", "password": PASSWORD})
    assert ok.status_code == 200, ok.text
    bad = await client.post("/api/v1/auth/login", json={"email": "member-victim@example.com", "password": "Attacker!Pass123"})
    assert bad.status_code in (400, 401, 403), bad.text
