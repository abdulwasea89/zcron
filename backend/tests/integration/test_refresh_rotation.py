"""Refresh tokens rotate on every use; replaying an old one revokes the session."""

from __future__ import annotations

from datetime import timedelta

from sqlalchemy import select

from app.core.security import create_refresh_token, hash_token
from app.models.session import AuthSession
from app.services import auth_service
from tests.helpers import PASSWORD, provision_org


async def _login(client, email: str) -> dict:
    await provision_org(client, email=email, name="Rotation Gym")
    r = await client.post("/api/v1/auth/login", json={"email": email, "password": PASSWORD})
    assert r.status_code == 200, r.text
    return r.json()


async def _refresh(client, token: str):
    return await client.post("/api/v1/auth/refresh", json={"refresh_token": token})


async def test_each_refresh_rotates_and_the_new_access_token_works(client):
    body = await _login(client, "rotate@example.com")
    r0 = body["refresh_token"]

    first = await _refresh(client, r0)
    assert first.status_code == 200, first.text
    r1 = first.json()["refresh_token"]
    assert r1 != r0

    second = await _refresh(client, r1)
    assert second.status_code == 200
    assert second.json()["refresh_token"] not in {r0, r1}

    me = await client.get(
        "/api/v1/auth/me/profile",
        headers={"Authorization": f"Bearer {second.json()['access_token']}",
                 "X-Organization-Id": body["organization_id"]},
    )
    assert me.status_code == 200


async def test_concurrent_refresh_with_the_same_token_converges(client):
    r0 = (await _login(client, "race@example.com"))["refresh_token"]
    a = await _refresh(client, r0)
    b = await _refresh(client, r0)  # second tab, same old token, inside the grace window
    assert a.status_code == b.status_code == 200
    assert a.json()["refresh_token"] == b.json()["refresh_token"], "both must end up with the same token"
    assert (await _refresh(client, a.json()["refresh_token"])).status_code == 200


async def test_replaying_an_old_token_revokes_the_session(client):
    r0 = (await _login(client, "replay@example.com"))["refresh_token"]
    r1 = (await _refresh(client, r0)).json()["refresh_token"]
    r2 = (await _refresh(client, r1)).json()["refresh_token"]

    stolen = await _refresh(client, r0)  # two generations old: a copied token
    assert stolen.status_code == 401
    # The whole session is gone, including the legitimate latest token.
    assert (await _refresh(client, r2)).status_code == 401


async def test_just_replaced_token_is_refused_after_the_grace_window(client, monkeypatch):
    monkeypatch.setattr(auth_service, "REFRESH_REUSE_GRACE", timedelta(seconds=-1))
    r0 = (await _login(client, "late@example.com"))["refresh_token"]
    r1 = (await _refresh(client, r0)).json()["refresh_token"]
    assert (await _refresh(client, r0)).status_code == 401
    assert (await _refresh(client, r1)).status_code == 401  # session revoked


async def test_tokens_issued_before_rotation_still_work_once(client, db):
    body = await _login(client, "legacy@example.com")
    auth_session = (await db.execute(
        select(AuthSession).where(AuthSession.organization_id == body["organization_id"])
        .order_by(AuthSession.created_at.desc())
    )).scalars().first()
    # A pre-upgrade session: old-style token (no session id or generation claim).
    legacy = create_refresh_token(user_id=auth_session.user_id, org_id=body["organization_id"], role=body["role"])
    auth_session.refresh_token_hash = hash_token(legacy)
    auth_session.refresh_generation = 0
    auth_session.refresh_rotated_at = None
    db.add(auth_session)
    await db.commit()

    upgraded = await _refresh(client, legacy)
    assert upgraded.status_code == 200, upgraded.text
    assert (await _refresh(client, upgraded.json()["refresh_token"])).status_code == 200
    assert (await _refresh(client, legacy)).status_code == 401
