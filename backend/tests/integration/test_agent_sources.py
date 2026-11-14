"""Assistant citations: answers show which records and pages they read."""

from __future__ import annotations

import json

import pytest
from langchain_core.messages import AIMessage

from app.agent.model import StubChatModel
from app.agent.sources import area_source, merge_sources, sources_from_tool
from tests.helpers import provision_org
from tests.integration.test_agent_evals import _frames


@pytest.fixture(autouse=True)
def stub_provider(monkeypatch):
    monkeypatch.setattr("app.core.config.settings.groq_api_key", "")


async def test_answer_cites_records_and_keeps_them_after_reload(client, monkeypatch):
    model = StubChatModel(script=[
        AIMessage(content="", tool_calls=[
            {"name": "get_headline_metrics", "args": {}, "id": "c1", "type": "tool_call"},
            {"name": "list_plans", "args": {}, "id": "c2", "type": "tool_call"},
        ]),
        AIMessage(content="You have one plan and no revenue today."),
    ])
    monkeypatch.setattr("app.agent.graph.build_chat_model", lambda **kw: model)
    _, headers, _ = await provision_org(client, email="cite@g.com", name="Cite Gym")
    plan = (await client.post("/api/v1/plans", headers=headers, json={
        "name": "Monthly", "price": 49, "billing_type": "recurring", "cycle_unit": "month", "cycle_length": 1})).json()
    conv = (await client.post("/api/v1/assistant/conversations", headers={**headers, "Idempotency-Key": "s1"},
                              json={"content": "How are we doing?"})).json()

    frames = _frames((await client.post(f"/api/v1/assistant/conversations/{conv['id']}/stream",
                                        headers=headers, json={})).text)
    cited = [f["sources"] for f in frames if "sources" in f][-1]
    by_kind = {s["kind"]: s for s in cited}
    assert by_kind["page"]["href"] == "/app" and by_kind["page"]["label"] == "Today's dashboard metrics"
    assert by_kind["plan"] == {**by_kind["plan"], "id": plan["id"], "label": "Plan: Monthly", "href": "/app/plans"}
    assert all(s["at"].endswith("+00:00") for s in cited)

    detail = (await client.get(f"/api/v1/assistant/conversations/{conv['id']}", headers=headers)).json()
    saved = [s for s in detail["messages"][1]["steps"] if s.get("type") == "sources"]
    assert len(saved) == 1 and {s["kind"] for s in saved[0]["items"]} == {"page", "plan"}


def test_records_are_extracted_by_primary_key_without_free_text():
    result = json.dumps({"payments": [
        {"payment_id": "p1", "member_id": "m1", "amount": 20000, "currency": "USD", "paid_at": "2026-10-18T18:19:14",
         "note": "private note"},
        {"payment_id": "p1", "member_id": "m1", "amount": 20000, "currency": "USD"},
    ], "member": {"member_id": "m1", "name": "Sarah", "email": "s@example.com"}})
    cited = sources_from_tool("list_payments", result, at="2026-11-14T10:00:00+00:00")
    assert [(s["kind"], s["id"], s["label"], s["href"]) for s in cited] == [
        ("payment", "p1", "Payment · USD 20,000.00 · 2026-10-18", "/app/payments"),
        ("member", "m1", "Sarah", "/app/members?member=m1"),
    ]
    assert "private note" not in json.dumps(cited)
    assert sources_from_tool("list_plans", "not json") == []
    many = json.dumps([{"member_id": f"m{i}", "name": f"M{i}"} for i in range(30)])
    assert len(sources_from_tool("search_members", many)) == 8


def test_swarm_areas_and_merging():
    area = area_source("revenue", at="t")
    assert area == {"kind": "area", "id": "revenue", "label": "Payments and billing data", "href": "/app/payments", "at": "t"}
    assert area_source("unknown") is None
    merged = merge_sources([area], [area, area_source("members", at="t")])
    assert [s["id"] for s in merged] == ["revenue", "members"]
