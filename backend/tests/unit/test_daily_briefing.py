"""Daily owner briefing scheduling and duplicate protection."""

from datetime import datetime, timezone

import pytest
from sqlmodel import select

from app.core.constants import Role
from app.models.membership import OrganizationMember
from app.models.notification import Notification
from app.models.organization import Organization
from app.models.user import User
from app.workers import daily_briefing


def test_schedule_includes_selected_sunday_and_retries_for_one_hour():
    member = OrganizationMember(organization_id="org", user_id="user", daily_brief_email=True,
                                daily_brief_time=540, daily_brief_days=1 << 6)
    assert daily_briefing._is_due(member, datetime(2026, 10, 25, 9, 0, tzinfo=timezone.utc))
    assert daily_briefing._is_due(member, datetime(2026, 10, 25, 9, 45, tzinfo=timezone.utc))
    assert not daily_briefing._is_due(member, datetime(2026, 10, 25, 10, 0, tzinfo=timezone.utc))
    assert not daily_briefing._is_due(member, datetime(2026, 10, 26, 9, 0, tzinfo=timezone.utc))


def test_repeating_report_uses_40_minute_slots():
    member = OrganizationMember(organization_id="org", user_id="user", daily_brief_email=True,
                                daily_brief_time=540, daily_brief_days=127, daily_brief_interval=40)
    assert daily_briefing._slot(member, datetime(2026, 10, 25, 9, 39)) == 540
    assert daily_briefing._slot(member, datetime(2026, 10, 25, 9, 40)) == 580
    assert daily_briefing._slot(member, datetime(2026, 10, 25, 10, 20)) == 620
    member.daily_brief_interval = 1
    assert daily_briefing._slot(member, datetime(2026, 10, 25, 9, 1)) == 541


@pytest.mark.asyncio
async def test_daily_owner_brief_sends_once_per_local_day(db, monkeypatch):
    async def no_realtime(*_args, **_kwargs):
        pass
    monkeypatch.setattr("app.services.notifications_service.events.notification_created", no_realtime)
    org = Organization(name="Daily Brief Gym", org_code="DAILY-BRIEF", timezone="Asia/Karachi")
    owner = User(email="brief-owner@example.com", full_name="Brief Owner", hashed_password="unused")
    owner.email_verified = True
    db.add_all([org, owner])
    await db.flush()
    db.add(OrganizationMember(
        organization_id=org.id, user_id=owner.id, role=Role.OWNER, daily_brief_email=True,
    ))
    await db.flush()

    clock = datetime(2026, 10, 24, 4, 15)
    monkeypatch.setattr(daily_briefing, "now_utc", lambda: clock)
    calls = 0

    async def briefing(*_args, **_kwargs):
        nonlocal calls
        calls += 1
        return "Two renewals need attention today."

    monkeypatch.setattr(daily_briefing.workflows, "weekly_briefing", briefing)
    emails = []

    async def send_email(to, subject, body, pdf_attachment=None, html_body=None):
        emails.append((to, subject, body, pdf_attachment))
        return True

    monkeypatch.setattr(daily_briefing, "send_email_safe", send_email)
    assert await daily_briefing.run_daily_owner_brief(db, org_id=org.id) == {
        "sent": 1, "briefing_date": "2026-10-24",
    }
    assert await daily_briefing.run_daily_owner_brief(db, org_id=org.id) == {
        "sent": 0, "reason": "already_sent",
    }
    notifications = (await db.execute(select(Notification).where(
        Notification.organization_id == org.id,
        Notification.title == "Daily owner brief",
    ))).scalars().all()
    assert len(notifications) == 1
    assert notifications[0].body == "Two renewals need attention today."
    assert emails[0][:3] == (owner.email, "Daily Brief Gym: daily owner brief", "Two renewals need attention today.")
    filename, pdf = emails[0][3]
    assert filename == "daily-brief.pdf" and pdf.startswith(b"%PDF-")
    assert b"Two renewals need attention today." in pdf
    assert calls == 1


@pytest.mark.asyncio
async def test_failed_email_is_retried_during_delivery_hour(db, monkeypatch):
    async def no_realtime(*_args, **_kwargs):
        pass
    monkeypatch.setattr("app.services.notifications_service.events.notification_created", no_realtime)
    org = Organization(name="Retry Gym", org_code="RETRY-REPORT", timezone="UTC")
    owner = User(email="retry-brief@example.com", full_name="Owner", hashed_password="unused", email_verified=True)
    db.add_all([org, owner])
    await db.flush()
    db.add(OrganizationMember(organization_id=org.id, user_id=owner.id, role=Role.OWNER, daily_brief_email=True))
    await db.flush()
    monkeypatch.setattr(daily_briefing, "now_utc", lambda: datetime(2026, 10, 25, 9, 0, tzinfo=timezone.utc))

    async def briefing(*_args, **_kwargs):
        return "Report"

    outcomes = iter([False, True])
    async def send_email(*_args, **_kwargs):
        return next(outcomes)

    monkeypatch.setattr(daily_briefing.workflows, "weekly_briefing", briefing)
    monkeypatch.setattr(daily_briefing, "send_email_safe", send_email)
    await daily_briefing.run_daily_owner_brief(db, org_id=org.id)
    await db.flush()
    await daily_briefing.run_daily_owner_brief(db, org_id=org.id)
    await db.flush()
    notifications = (await db.execute(select(Notification).where(Notification.organization_id == org.id))).scalars().all()
    assert len(notifications) == 1
    assert '"email_pending": false' in notifications[0].data
