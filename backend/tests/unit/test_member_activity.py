from datetime import datetime
from types import SimpleNamespace

from app.api.v1.routes.members import member_activity
from app.core.constants import Role
from app.core.tenancy import TenantContext


class Result:
    def __init__(self, rows):
        self.rows = rows

    def scalars(self):
        return self

    def all(self):
        return self.rows


class ActivitySession:
    """Answers each timeline source query with one row, everything else empty."""

    def __init__(self, member):
        self.member = member
        self.statements = []

    async def get(self, _model, _id):
        return self.member

    async def execute(self, statement):
        sql = str(statement)
        self.statements.append(sql)
        if "FROM attendance" in sql:
            rows = [(SimpleNamespace(
                id="visit", checked_in_at=datetime(2026, 10, 27), method=SimpleNamespace(value="manual"),
                checked_in_by="staff",
            ),)]
        elif "FROM payments" in sql and "payment_refunds" not in sql:
            rows = [(SimpleNamespace(
                id="payment", paid_at=None, created_at=datetime(2026, 10, 26),
                status=SimpleNamespace(value="succeeded"), method=SimpleNamespace(value="cash"),
                amount=25, currency="USD", logged_by="staff",
            ),)]
        elif "FROM inbox_messages" in sql:
            rows = [("message", datetime(2026, 10, 25), SimpleNamespace(value="inbound"), "delivered", None,
                     SimpleNamespace(value="email"))]
        elif "FROM audit_logs" in sql:
            rows = [(SimpleNamespace(
                id="audit", created_at=datetime(2026, 10, 24), action="member.tags_updated",
                actor_user_id="staff",
            ),)]
        elif "FROM users" in sql:
            rows = [("staff", "Front Desk", "desk@example.com")]
        else:
            rows = []
        return Result(rows)


async def _call(monkeypatch, cursor=None):
    from app.api.v1.routes import members

    session = ActivitySession(SimpleNamespace(id="member", organization_id="gym", role=Role.MEMBER))
    audit_events = []

    async def record_audit(_session, **kwargs):
        audit_events.append(kwargs)

    async def get_member(_session, org_id, member_id):
        assert org_id == "gym"
        return session.member

    monkeypatch.setattr(members, "record_audit", record_audit)
    monkeypatch.setattr(members.members, "_get_member", get_member)
    request = SimpleNamespace(client=SimpleNamespace(host="127.0.0.1"), headers={"user-agent": "unit-test"})
    page = await member_activity("member", request, types=None, cursor=cursor, limit=50,
                                 ctx=TenantContext("staff", "gym", Role.OWNER), session=session)
    return page, session, audit_events


async def test_member_activity_merges_events_and_audits_history_reads(monkeypatch):
    page, session, audit_events = await _call(monkeypatch)
    events = page["items"]

    assert [event["category"] for event in events] == ["visits", "billing", "messages", "staff"]
    assert events[-1]["title"] == "Tags updated"
    assert sum(event["actor_name"] == "Front Desk" for event in events) == 3
    source_queries = [sql for sql in session.statements if "FROM users" not in sql]
    assert source_queries and all("organization_id" in sql for sql in source_queries)
    assert all("body" not in event and "metadata_json" not in event for event in events)
    assert page["next_cursor"] is None
    assert audit_events == [{
        "action": "member.activity_viewed", "organization_id": "gym", "actor_user_id": "staff",
        "entity_type": "member", "entity_id": "member", "ip_address": "127.0.0.1",
        "user_agent": "unit-test",
    }]


async def test_older_pages_are_not_audited_again(monkeypatch):
    _page, _session, audit_events = await _call(monkeypatch, cursor="2026-10-30T00:00:00|zzz")
    assert audit_events == []
