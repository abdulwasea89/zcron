"""Deliver one daily owner briefing through the existing in-app feed."""

from __future__ import annotations

import json
from datetime import timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError

from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.agent import workflows
from app.core.constants import NotificationKind, Role
from app.core.security import now_utc
from app.integrations.email import send_email_safe
from app.models.membership import OrganizationMember
from app.models.notification import Notification
from app.models.organization import Organization
from app.models.user import User
from app.services.notifications_service import create_notification
from app.utils.pdf import render_briefing_pdf
from app.utils.briefing_format import briefing_html


def _slot(member: OrganizationMember, local_now) -> int | None:
    minute = local_now.hour * 60 + local_now.minute
    scheduled = member.daily_brief_time if member.daily_brief_email else 540
    if not member.daily_brief_days & (1 << local_now.weekday()) or minute < scheduled:
        return None
    interval = member.daily_brief_interval if member.daily_brief_email else 0
    if interval:
        return scheduled + ((minute - scheduled) // interval) * interval
    return scheduled if minute < min(1440, scheduled + 60) else None


def _is_due(member: OrganizationMember, local_now) -> bool:
    return _slot(member, local_now) is not None


async def run_daily_owner_brief(session: AsyncSession, *, org_id: str) -> dict:
    org = (await session.execute(select(Organization).where(
        Organization.id == org_id,
    ).with_for_update())).scalar_one_or_none()
    if org is None:
        return {"sent": 0, "reason": "organization_not_found"}

    current = now_utc()
    if current.tzinfo is None:
        current = current.replace(tzinfo=timezone.utc)
    try:
        local_now = current.astimezone(ZoneInfo(org.timezone or "UTC"))
    except (ZoneInfoNotFoundError, ValueError):
        local_now = current.astimezone(timezone.utc)
    admins = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id,
        OrganizationMember.role.in_([Role.OWNER, Role.MANAGER]),
        OrganizationMember.banned.is_(False),
    ))).scalars().all()
    admins = [member for member in admins if _is_due(member, local_now)]
    if not admins:
        return {"sent": 0, "reason": "outside_delivery_window"}

    key = {"briefing_date": local_now.date().isoformat()}
    existing = (await session.execute(select(
        Notification,
    ).where(
        Notification.organization_id == org_id,
        Notification.title == "Daily owner brief",
        Notification.data.contains(key["briefing_date"]),
        Notification.recipient_user_id.in_([admin.user_id for admin in admins]),
    ))).scalars().all()
    today = {}
    for notification in existing:
        try:
            data = json.loads(notification.data or "{}")
        except (TypeError, ValueError):
            continue
        if data.get("briefing_date") == key["briefing_date"]:
            today[(notification.recipient_user_id, data.get("briefing_slot", 540))] = (notification, data)
    recipients = [admin for admin in admins if (admin.user_id, _slot(admin, local_now)) not in today]
    retries = [admin for admin in admins if admin.daily_brief_email
               and (admin.user_id, _slot(admin, local_now)) in today
               and today[(admin.user_id, _slot(admin, local_now))][1].get("email_pending")]
    if not recipients and not retries:
        return {"sent": 0, "reason": "already_sent"}

    bodies = {}
    for role in {member.role for member in recipients}:
        bodies[role] = await workflows.weekly_briefing(session, org_id=org_id, role=role)
    for member in recipients:
        user = await session.get(User, member.user_id)
        data = {**key, "briefing_slot": _slot(member, local_now), "email_pending": bool(member.daily_brief_email and user and user.email_verified)}
        notification = await create_notification(
            session, org_id=org_id, recipient_user_id=member.user_id,
            category=NotificationKind.SYSTEM, title="Daily owner brief",
            body=bodies[member.role], data=data,
        )
        today[(member.user_id, _slot(member, local_now))] = (notification, data)
    for member in [*recipients, *retries]:
        notification, data = today[(member.user_id, _slot(member, local_now))]
        if not data.get("email_pending"):
            continue
        user = await session.get(User, member.user_id)
        if user and user.email_verified:
            pdf = render_briefing_pdf(f"{org.name}: daily owner brief", notification.body)
            html = briefing_html(org.name, notification.body)
            if await send_email_safe(user.email, f"{org.name}: daily owner brief", notification.body,
                                     pdf_attachment=("daily-brief.pdf", pdf), html_body=html):
                data["email_pending"] = False
                notification.data = json.dumps(data)
                session.add(notification)
    return {"sent": len(recipients), "briefing_date": key["briefing_date"]}
