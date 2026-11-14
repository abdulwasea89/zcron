"""Citations for assistant answers: which records and pages an answer read.

Every read tool returns rows built by ``tools._serialize``; each row carries a
primary-key field (``payment_id``, ``member_id`` ...). Walking the tool result
for those keys turns "the model saw this data" into links the owner can open,
stamped with when the data was read. Swarm specialists run aggregate queries
instead of tools, so a swarm answer cites the area it read and its page.

Sources hold identifiers, short labels, and app links only; they are shown to
the same user who could open those records, and never include message bodies,
notes, or other free text from the data.
"""

from __future__ import annotations

import json
from datetime import datetime, timezone
from typing import Any

MAX_RECORDS_PER_TOOL = 8

# Primary key -> (kind, link builder, label builder). Order matters: a payment
# row also carries member_id, and the payment is what it describes.
_RECORD_KEYS: list[tuple[str, str]] = [
    ("payment_id", "payment"), ("receipt_id", "receipt"), ("run_id", "payroll_run"),
    ("entry_id", "payroll_entry"), ("session_id", "class"), ("plan_id", "plan"), ("member_id", "member"),
]

_HREF = {
    "payment": lambda row: "/app/payments",
    "receipt": lambda row: "/app/receipts",
    "payroll_run": lambda row: "/app/payroll",
    "payroll_entry": lambda row: "/app/payroll",
    "class": lambda row: "/app/classes",
    "plan": lambda row: "/app/plans",
    "member": lambda row: f"/app/members?member={row.get('member_id')}",
}


def _money(row: dict) -> str:
    amount = row.get("amount")
    if amount is None:
        return ""
    try:
        return f"{row.get('currency') or ''} {float(amount):,.2f}".strip()
    except (TypeError, ValueError):
        return ""


def _label(kind: str, row: dict) -> str:
    if kind == "member":
        return str(row.get("name") or row.get("email") or "Member")
    if kind == "payment":
        when = str(row.get("paid_at") or "")[:10]
        return " · ".join(part for part in ("Payment", _money(row), when) if part)
    if kind == "receipt":
        amount = row.get("extracted_amount")
        return f"Receipt {amount:,.2f}" if isinstance(amount, (int, float)) else "Payment receipt"
    if kind == "plan":
        return f"Plan: {row.get('name') or 'plan'}"
    if kind == "class":
        when = str(row.get("starts_at") or "")[:10]
        return " · ".join(part for part in (str(row.get("title") or "Class"), when) if part)
    if kind == "payroll_run":
        return f"Payroll run ({row.get('status') or 'run'})"
    return "Payroll entry"


# Tools that answer with aggregates rather than records cite the page instead.
_TOOL_PAGES = {
    "get_headline_metrics": ("Today's dashboard metrics", "/app"),
    "get_revenue_summary": ("Revenue and member totals", "/app/analytics"),
    "get_cash_status": ("Cash drawer and reconciliation", "/app/cash"),
    "get_attendance_summary": ("Check-in records", "/app/attendance"),
    "list_space_slots": ("Space schedule", "/app/space"),
}

AREA_PAGES = {
    "members": ("Members data", "/app/members"),
    "revenue": ("Payments and billing data", "/app/payments"),
    "payroll": ("Payroll and staff data", "/app/payroll"),
    "operations": ("Classes and operations data", "/app/classes"),
    "risk": ("Audit and risk data", "/app/audit"),
}


def _now() -> str:
    return datetime.now(timezone.utc).replace(microsecond=0).isoformat()


def _rows(value: Any):
    if isinstance(value, dict):
        yield value
        for child in value.values():
            if isinstance(child, (dict, list)):
                yield from _rows(child)
    elif isinstance(value, list):
        for item in value:
            yield from _rows(item)


def sources_from_tool(name: str, content: str, *, at: str | None = None) -> list[dict]:
    """Records a read tool returned, as citation entries."""

    stamp = at or _now()
    if name in _TOOL_PAGES:
        label, href = _TOOL_PAGES[name]
        return [{"kind": "page", "id": href, "label": label, "href": href, "at": stamp}]
    try:
        data = json.loads(content)
    except (TypeError, ValueError):
        return []
    out: list[dict] = []
    seen: set[tuple[str, str]] = set()
    for row in _rows(data):
        for key, kind in _RECORD_KEYS:
            ident = row.get(key)
            if isinstance(ident, str) and ident:
                if (kind, ident) not in seen:
                    seen.add((kind, ident))
                    out.append({"kind": kind, "id": ident, "label": _label(kind, row)[:80],
                                "href": _HREF[kind](row), "at": stamp})
                break
        if len(out) >= MAX_RECORDS_PER_TOOL:
            break
    return out


def area_source(domain_id: str, *, at: str | None = None) -> dict | None:
    if domain_id not in AREA_PAGES:
        return None
    label, href = AREA_PAGES[domain_id]
    return {"kind": "area", "id": domain_id, "label": label, "href": href, "at": at or _now()}


def merge_sources(existing: list[dict], new: list[dict]) -> list[dict]:
    """Add new sources, keeping first-seen order and one entry per record."""

    keys = {(s["kind"], s["id"]) for s in existing}
    for source in new:
        if (source["kind"], source["id"]) not in keys:
            keys.add((source["kind"], source["id"]))
            existing.append(source)
    return existing
