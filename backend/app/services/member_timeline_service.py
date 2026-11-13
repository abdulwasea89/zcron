"""Unified member activity timeline for the web member profile.

Merges every member-scoped record staff need when servicing a member (visits,
class bookings, payments, refunds, invoices, payment proofs, membership
requests, signed forms, messages, tasks, staff notes, and audited staff
actions) into one newest-first stream.

Invariants:
- Every query is filtered by ``organization_id`` and the member; tenant
  isolation does not rely on RLS alone (Security Rule #1).
- Events carry titles and short metadata only. Message bodies, form text,
  receipt images, and audit ``metadata_json`` never leave this module; staff
  notes are the one free-text field, because staff wrote them for this view.
- Paging uses a ``(at, id)`` keyset cursor so events sharing a timestamp are
  neither skipped nor repeated between pages.
"""

from __future__ import annotations

from dataclasses import dataclass
from datetime import datetime
from typing import Any, Awaitable, Callable

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy import func
from sqlmodel import select

from app.core.permissions import Capability, role_has
from app.core.tenancy import TenantContext
from app.models.attendance import Attendance
from app.models.audit_log import AuditLog
from app.models.class_session import ClassBooking, ClassSession
from app.models.freeze_request import MembershipFreezeRequest
from app.models.gym_form import GymFormAcceptance
from app.models.gym_invoice import GymInvoice
from app.models.inbox import InboxConversation, InboxMessage
from app.models.member_note import MemberNote
from app.models.membership import OrganizationMember
from app.models.membership_change_request import MembershipChangeRequest
from app.models.payment import Payment
from app.models.payment_refund import PaymentRefund
from app.models.plan import MembershipPlan
from app.models.receipt import ReceiptUpload
from app.models.staff import Task
from app.models.subscription import Subscription
from app.models.user import User

CATEGORIES = ("visits", "classes", "billing", "membership", "messages", "notes", "staff")
MAX_LIMIT = 100

# Audit actions that duplicate an event already shown from its own table, or
# that record a read rather than a change.
_HIDDEN_AUDIT_ACTIONS = {"member.note_added", "member.activity_viewed"}

_BOOKING_TITLES = {
    "booked": "Booked a class",
    "waitlisted": "Joined a class waitlist",
    "cancelled": "Cancelled a class booking",
    "attended": "Attended a class",
    "no_show": "Missed a booked class",
}
_RECEIPT_TITLES = {
    "approved": "Payment proof approved",
    "auto_approved": "Payment proof approved",
    "rejected": "Payment proof rejected",
    "reversed": "Payment proof approval reversed",
}


@dataclass(frozen=True)
class Cursor:
    at: datetime
    id: str

    @classmethod
    def parse(cls, raw: str | None) -> "Cursor | None":
        if not raw:
            return None
        at, sep, event_id = raw.partition("|")
        try:
            parsed = datetime.fromisoformat(at)
        except ValueError:
            parsed = None
        if not sep or not event_id or parsed is None:
            raise HTTPException(status_code=422, detail="Invalid activity cursor.")
        return cls(parsed.replace(tzinfo=None), event_id)

    def encode(self) -> str:
        return f"{self.at.isoformat()}|{self.id}"


def _label(value: Any) -> str:
    raw = getattr(value, "value", value) or ""
    return str(raw).replace("_", " ").capitalize()


def _money(amount: Any, currency: str | None) -> str:
    return f"{float(amount or 0):.2f} {currency or ''}".strip()


def _event(event_id: str, category: str, at: datetime | None, title: str, detail: str,
           actor_user_id: str | None = None, link: str | None = None) -> dict | None:
    if at is None:
        return None
    return {"id": event_id, "category": category, "at": at, "title": title, "detail": detail,
            "actor_user_id": actor_user_id, "link": link}


class _Query:
    """Shared bounds for one timeline page."""

    def __init__(self, session: AsyncSession, org_id: str, member_id: str, cursor: Cursor | None, limit: int):
        self.session, self.org_id, self.member_id = session, org_id, member_id
        self.cursor, self.limit = cursor, limit

    async def rows(self, statement, at_column):
        if self.cursor is not None:
            statement = statement.where(at_column <= self.cursor.at)
        # A little slack covers rows that share the cursor timestamp but sort
        # after it and are dropped by the keyset filter.
        return (await self.session.execute(statement.order_by(at_column.desc()).limit(self.limit + 5))).all()


async def _visits(q: _Query) -> list[dict | None]:
    rows = await q.rows(select(Attendance).where(
        Attendance.organization_id == q.org_id, Attendance.member_id == q.member_id), Attendance.checked_in_at)
    return [_event(f"visit:{a.id}", "visits", a.checked_in_at, "Checked in", _label(a.method),
                   a.checked_in_by, "sheet:visits") for (a,) in rows]


async def _classes(q: _Query) -> list[dict | None]:
    rows = await q.rows(select(ClassBooking, ClassSession.title, ClassSession.starts_at).join(
        ClassSession, ClassSession.id == ClassBooking.class_session_id,
    ).where(
        ClassBooking.organization_id == q.org_id, ClassSession.organization_id == q.org_id,
        ClassBooking.member_id == q.member_id,
    ), ClassBooking.updated_at)
    return [_event(
        f"booking:{b.id}", "classes", b.updated_at, _BOOKING_TITLES.get(b.status.value, "Class booking"),
        f"{title} · {starts_at:%Y-%m-%d %H:%M} UTC", None, "/app/classes",
    ) for b, title, starts_at in rows]


async def _billing(q: _Query) -> list[dict | None]:
    events: list[dict | None] = []
    paid_at = func.coalesce(Payment.paid_at, Payment.created_at)
    for (p,) in await q.rows(select(Payment).where(
            Payment.organization_id == q.org_id, Payment.member_id == q.member_id), paid_at):
        events.append(_event(
            f"payment:{p.id}", "billing", p.paid_at or p.created_at, f"Payment {_label(p.status).lower()}",
            f"{_money(p.amount, p.currency)} · {_label(p.method)}", p.logged_by, "sheet:payments"))

    for refund, method in await q.rows(select(PaymentRefund, Payment.method).join(
        Payment, Payment.id == PaymentRefund.payment_id,
    ).where(
        PaymentRefund.organization_id == q.org_id, Payment.organization_id == q.org_id,
        Payment.member_id == q.member_id,
    ), PaymentRefund.occurred_at):
        events.append(_event(f"refund:{refund.id}", "billing", refund.occurred_at, "Refund issued",
                             f"{_money(refund.amount, refund.currency)} · {_label(method)}",
                             refund.actor_user_id, "sheet:payments"))

    for (inv,) in await q.rows(select(GymInvoice).where(
            GymInvoice.organization_id == q.org_id, GymInvoice.member_id == q.member_id), GymInvoice.updated_at):
        events.append(_event(f"invoice:{inv.id}", "billing", inv.updated_at,
                             f"Invoice {inv.invoice_number} {_label(inv.status).lower()}",
                             f"{_money(inv.total, inv.currency)} · due {inv.due_date.isoformat()}",
                             None, "/app/gym-invoices"))

    # Column selection keeps receipt images out of memory.
    for rid, status, amount, created, reviewed_at, reviewer in await q.rows(select(
        ReceiptUpload.id, ReceiptUpload.status, ReceiptUpload.extracted_amount, ReceiptUpload.created_at,
        ReceiptUpload.reviewed_at, ReceiptUpload.reviewed_by,
    ).where(ReceiptUpload.organization_id == q.org_id, ReceiptUpload.member_id == q.member_id),
            func.coalesce(ReceiptUpload.reviewed_at, ReceiptUpload.created_at)):
        status_value = status.value
        decided = status_value in _RECEIPT_TITLES
        events.append(_event(
            f"receipt:{rid}", "billing", reviewed_at or created,
            _RECEIPT_TITLES.get(status_value, "Payment proof submitted"),
            f"Read amount {amount:.2f}" if amount is not None else "Amount not read",
            reviewer if decided else None, "/app/receipts"))
    return events


async def _membership(q: _Query) -> list[dict | None]:
    events: list[dict | None] = []
    for sub, plan_name in await q.rows(select(Subscription, MembershipPlan.name).join(
        MembershipPlan, MembershipPlan.id == Subscription.plan_id, isouter=True,
    ).where(Subscription.organization_id == q.org_id, Subscription.member_id == q.member_id),
            Subscription.started_at):
        end = f" · until {sub.current_period_end:%Y-%m-%d}" if sub.current_period_end else ""
        events.append(_event(f"subscription:{sub.id}", "membership", sub.started_at, "Membership started",
                             f"{plan_name or 'Archived plan'} · {_label(sub.status).lower()}{end}"))

    for (req,) in await q.rows(select(MembershipFreezeRequest).where(
        MembershipFreezeRequest.organization_id == q.org_id, MembershipFreezeRequest.member_id == q.member_id,
    ), MembershipFreezeRequest.updated_at):
        events.append(_event(f"freeze:{req.id}", "membership", req.updated_at, "Pause request",
                             _label(req.status), req.reviewed_by, "/app/approvals"))

    for (req,) in await q.rows(select(MembershipChangeRequest).where(
        MembershipChangeRequest.organization_id == q.org_id, MembershipChangeRequest.member_id == q.member_id,
    ), MembershipChangeRequest.updated_at):
        events.append(_event(f"change:{req.id}", "membership", req.updated_at,
                             f"{_label(req.request_type)} request", _label(req.status),
                             req.reviewed_by, "/app/approvals"))

    for fid, title, version, recorded_at, collected_by in await q.rows(select(
        GymFormAcceptance.id, GymFormAcceptance.form_title, GymFormAcceptance.form_version,
        GymFormAcceptance.recorded_at, GymFormAcceptance.collected_by,
    ).where(GymFormAcceptance.organization_id == q.org_id, GymFormAcceptance.member_id == q.member_id),
            GymFormAcceptance.recorded_at):
        events.append(_event(f"form:{fid}", "membership", recorded_at, f"Signed {title}",
                             f"Version {version}", collected_by, "/app/forms"))
    return events


async def _messages(q: _Query) -> list[dict | None]:
    rows = await q.rows(select(
        InboxMessage.id, InboxMessage.created_at, InboxMessage.direction, InboxMessage.delivery_status,
        InboxMessage.sender_user_id, InboxConversation.channel,
    ).join(InboxConversation, InboxConversation.id == InboxMessage.conversation_id).where(
        InboxMessage.organization_id == q.org_id, InboxConversation.organization_id == q.org_id,
        InboxConversation.member_id == q.member_id,
    ), InboxMessage.created_at)
    return [_event(f"message:{mid}", "messages", created, f"{_label(direction)} message",
                   f"{_label(channel)} · {delivery or 'status unavailable'}", sender, "/app/inbox")
            for mid, created, direction, delivery, sender, channel in rows]


async def _notes(q: _Query) -> list[dict | None]:
    rows = await q.rows(select(MemberNote).where(
        MemberNote.organization_id == q.org_id, MemberNote.member_id == q.member_id), MemberNote.created_at)
    return [_event(f"note:{n.id}", "notes", n.created_at, "Staff note", n.body, n.author_user_id) for (n,) in rows]


async def _staff(q: _Query) -> list[dict | None]:
    events: list[dict | None] = []
    for (task,) in await q.rows(select(Task).where(
            Task.organization_id == q.org_id, Task.related_member_id == q.member_id), Task.updated_at):
        retention = task.category == "retention"
        title = ("Retention case closed" if task.done else "Retention case open") if retention else (
            "Task completed" if task.done else "Task open")
        detail = task.case_outcome if retention and task.done and task.case_outcome else task.title
        events.append(_event(f"task:{task.id}", "staff", task.updated_at, title, _label(detail),
                             task.created_by, "/app/retention" if retention else "/app/tasks"))

    for (row,) in await q.rows(select(AuditLog).where(
        AuditLog.organization_id == q.org_id, AuditLog.entity_type == "member",
        AuditLog.entity_id == q.member_id, AuditLog.action.not_in(_HIDDEN_AUDIT_ACTIONS),
        AuditLog.action.not_like("%\\_viewed", escape="\\"),
    ), AuditLog.created_at):
        events.append(_event(f"audit:{row.id}", "staff", row.created_at,
                             _label(row.action.removeprefix("member.")), "Staff action", row.actor_user_id))
    return events


_SOURCES: dict[str, Callable[[_Query], Awaitable[list[dict | None]]]] = {
    "visits": _visits, "classes": _classes, "billing": _billing, "membership": _membership,
    "messages": _messages, "notes": _notes, "staff": _staff,
}


def parse_categories(raw: str | None) -> set[str]:
    if not raw:
        return set(CATEGORIES)
    chosen = {part.strip() for part in raw.split(",") if part.strip()}
    unknown = chosen - set(CATEGORIES)
    if unknown or not chosen:
        raise HTTPException(status_code=422, detail=f"Activity types must be among: {', '.join(CATEGORIES)}.")
    return chosen


async def build_timeline(
    session: AsyncSession, *, ctx: TenantContext, member: OrganizationMember,
    categories: set[str], cursor: Cursor | None, limit: int,
) -> dict:
    limit = max(1, min(limit, MAX_LIMIT))
    if not role_has(ctx.role, Capability.VIEW_INBOX):
        categories = categories - {"messages"}
    q = _Query(session, ctx.org_id, member.id, cursor, limit)

    events: list[dict] = []
    for category in CATEGORIES:
        if category in categories:
            events.extend(event for event in await _SOURCES[category](q) if event is not None)
    if cursor is not None:
        events = [e for e in events if (e["at"], e["id"]) < (cursor.at, cursor.id)]
    events.sort(key=lambda e: (e["at"], e["id"]), reverse=True)
    page, more = events[:limit], len(events) > limit

    actor_ids = {e["actor_user_id"] for e in page if e["actor_user_id"]}
    names: dict[str, str] = {}
    if actor_ids:
        for uid, full_name, email in (await session.execute(
            select(User.id, User.full_name, User.email).where(User.id.in_(actor_ids))
        )).all():
            names[uid] = full_name or email
    for event in page:
        event["actor_name"] = names.get(event.pop("actor_user_id") or "")

    next_cursor = Cursor(page[-1]["at"], page[-1]["id"]).encode() if more and page else None
    return {"items": page, "next_cursor": next_cursor,
            "categories": [c for c in CATEGORIES if c in categories]}


async def add_note(session: AsyncSession, *, org_id: str, member: OrganizationMember, author_id: str,
                   body: str, idempotency_key: str | None) -> MemberNote:
    if idempotency_key:
        existing = (await session.execute(select(MemberNote).where(
            MemberNote.organization_id == org_id, MemberNote.author_user_id == author_id,
            MemberNote.idempotency_key == idempotency_key,
        ))).scalar_one_or_none()
        if existing is not None:
            if existing.member_id != member.id or existing.body != body:
                raise HTTPException(status_code=409, detail="This request key was already used for a different note.")
            return existing
    note = MemberNote(organization_id=org_id, member_id=member.id, author_user_id=author_id,
                      body=body, idempotency_key=idempotency_key)
    session.add(note)
    await session.flush()
    from app.services.audit_service import record_audit

    # The note text stays out of audit metadata; the audit proves who wrote it and when.
    await record_audit(session, action="member.note_added", organization_id=org_id, actor_user_id=author_id,
                       entity_type="member", entity_id=member.id, metadata={"note_id": note.id})
    return note
