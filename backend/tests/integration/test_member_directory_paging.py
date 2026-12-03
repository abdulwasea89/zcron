"""Member directory paging, search, ids and status counts (large gyms, mobile app)."""

from __future__ import annotations

from app.core.constants import MemberStatus, Role
from app.models.membership import OrganizationMember
from app.models.user import User
from tests.integration.test_member_detail import _provision


async def _add_members(db, org_id: str, n: int) -> list[str]:
    ids = []
    for i in range(n):
        u = User(email=f"m{i}@g.com", full_name=f"Member {i}", hashed_password="x")
        db.add(u)
        await db.flush()
        m = OrganizationMember(organization_id=org_id, user_id=u.id, role=Role.MEMBER,
                               member_status=MemberStatus.ACTIVE if i % 2 else MemberStatus.EXPIRED,
                               display_name=f"Member {i}")
        db.add(m)
        await db.flush()
        ids.append(m.id)
    await db.commit()
    return ids


async def test_directory_pages_searches_and_counts(client, db):
    _code, _plan, headers, org_id = await _provision(client)
    ids = await _add_members(db, org_id, 7)

    everyone = (await client.get("/api/v1/members?role=member", headers=headers)).json()
    assert len(everyone) == 7  # no limit keeps the old full list for the web portal

    first = (await client.get("/api/v1/members?role=member&limit=3", headers=headers)).json()
    second = (await client.get("/api/v1/members?role=member&limit=3&offset=3", headers=headers)).json()
    assert len(first) == 3 and len(second) == 3
    assert not {m["member_id"] for m in first} & {m["member_id"] for m in second}

    found = (await client.get("/api/v1/members?role=member&limit=50&q=Member 4", headers=headers)).json()
    assert [m["display_name"] for m in found] == ["Member 4"]

    picked = (await client.get(f"/api/v1/members?role=member&ids={ids[0]},{ids[5]}", headers=headers)).json()
    assert {m["member_id"] for m in picked} == {ids[0], ids[5]}

    expired = (await client.get("/api/v1/members?role=member&limit=50&status=expired", headers=headers)).json()
    assert len(expired) == 4

    counts = (await client.get("/api/v1/members/counts?role=member", headers=headers)).json()
    assert counts == {"active": 3, "expired": 4}

    assert (await client.get("/api/v1/members?limit=500", headers=headers)).status_code == 422


async def test_payments_limit(client, db):
    _code, _plan, headers, _org = await _provision(client)
    r = await client.get("/api/v1/payments?limit=1", headers=headers)
    assert r.status_code == 200 and len(r.json()) <= 1
