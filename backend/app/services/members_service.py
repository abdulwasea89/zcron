"""Admin member directory & lifecycle management (Sections 8.3, 9.3, 7.6).

Admins (owner/manager) view the member directory, change member status
(ban/unban/freeze/cancel), work the approved-enrollment approval queue, and send
invite-only invitations tied to a single-use code. All actions are audited.
"""

from __future__ import annotations

import csv
import io
import re
import secrets
import zipfile
from datetime import date, datetime, time, timedelta, timezone
from zoneinfo import ZoneInfo, ZoneInfoNotFoundError
from urllib.parse import quote

from fastapi import HTTPException
from openpyxl import load_workbook
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.emails import templates as emails
from app.core.constants import (
    MemberStatus,
    NotificationKind,
    PaymentStatus,
    PlanBillingType,
    PlanStatus,
    Role,
    SubscriptionStatus,
    VerificationPurpose,
)
from app.core.config import settings
from app.core.industry import MoneyMode, get_industry
from app.core.security import hash_password, now_utc
from app.integrations.email import EmailDeliveryError, send_email, send_email_safe
from app.models.membership import OrganizationMember
from app.models.freeze_request import MembershipFreezeRequest
from app.models.organization import Organization
from app.models.payment import Payment
from app.models.plan import MembershipPlan
from app.models.subscription import Subscription
from app.models.user import User
from app.schemas.members import FreezeRequestCreate, MemberProfileUpdate, PendingPaymentItem
from app.services import auth_service
from app.services import verification_service as verif
from app.services.audit_service import record_audit
from app.services.notifications_service import create_notification
from app.services.notifications_service import notify_org_owners
from app.models.base import utcnow


async def directory(
    session: AsyncSession, *, org_id: str, status: MemberStatus | None = None,
    role: Role | None = None, q: str | None = None, ids: list[str] | None = None,
    limit: int | None = None, offset: int = 0,
) -> list[tuple[OrganizationMember, User]]:
    """Members of a gym. Without `limit` every row is returned (web portal);
    the mobile app pages with `limit`/`offset` and searches with `q`."""
    from sqlalchemy import or_

    stmt = (
        select(OrganizationMember, User)
        .join(User, User.id == OrganizationMember.user_id)
        .where(OrganizationMember.organization_id == org_id)
    )
    if status is not None:
        stmt = stmt.where(OrganizationMember.member_status == status)
    if role is not None:
        stmt = stmt.where(OrganizationMember.role == role)
    if ids is not None:
        stmt = stmt.where(OrganizationMember.id.in_(ids))
    if q:
        term = f"%{q.strip()}%"
        stmt = stmt.where(or_(
            OrganizationMember.display_name.ilike(term), User.full_name.ilike(term),
            User.email.ilike(term), OrganizationMember.phone.ilike(term),
        ))
    stmt = stmt.order_by(OrganizationMember.created_at.desc() if limit is not None else OrganizationMember.created_at)
    if limit is not None:
        stmt = stmt.limit(limit).offset(offset)
    rows = (await session.execute(stmt)).all()
    return [(m, u) for m, u in rows]


async def status_counts(session: AsyncSession, *, org_id: str, role: Role | None = None) -> dict[str, int]:
    """member_status -> how many, counted in the database."""
    from sqlalchemy import func

    stmt = select(OrganizationMember.member_status, func.count()).where(OrganizationMember.organization_id == org_id)
    if role is not None:
        stmt = stmt.where(OrganizationMember.role == role)
    rows = (await session.execute(stmt.group_by(OrganizationMember.member_status))).all()
    return {getattr(s, "value", s): n for s, n in rows}


async def _get_member(session: AsyncSession, org_id: str, member_id: str) -> OrganizationMember:
    member = await session.get(OrganizationMember, member_id)
    if member is None or member.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Member not found.")
    return member


async def update_member_profile(
    session: AsyncSession, *, org_id: str, member_id: str,
    data: MemberProfileUpdate, actor_id: str,
) -> OrganizationMember:
    member = await _get_member(session, org_id, member_id)
    changed: list[str] = []
    for field in data.model_fields_set:
        value = getattr(data, field)
        if getattr(member, field) != value:
            setattr(member, field, value)
            changed.append(field)
    if changed:
        session.add(member)
        # Profile fields may contain sensitive health information or ID metadata.
        # Record which fields changed, never their values.
        await record_audit(
            session, action="member.profile_updated", organization_id=org_id,
            actor_user_id=actor_id, entity_type="member", entity_id=member.id,
            metadata={"fields": sorted(changed)},
        )
    return member


def profile_summary(
    member: OrganizationMember, plan: MembershipPlan | None, *, include_private: bool = False,
) -> str:
    """Readable summary of current structured facts; no AI or health-note inference."""
    parts = [f"{member.member_status.value.replace('_', ' ').capitalize()} member"]
    if plan:
        parts.append(f"on {plan.name}")
    summary = " ".join(parts) + "."
    if member.goals:
        summary += f" Goal: {member.goals[:160]}{'…' if len(member.goals) > 160 else ''}."
    if member.emergency_contact:
        summary += " Emergency contact recorded."
    if include_private and member.health_notes:
        summary += " Private health notes recorded."
    return summary


async def change_status(
    session: AsyncSession, *, org_id: str, member_id: str, action: str, reason: str | None,
    actor_id: str,
) -> OrganizationMember:
    member = await _get_member(session, org_id, member_id)
    if member.role == Role.OWNER:
        raise HTTPException(status_code=403, detail="Cannot change the owner's status.")

    action = action.lower()
    if action == "ban":
        member.banned = True
        member.member_status = MemberStatus.BANNED
    elif action == "unban":
        member.banned = False
        member.member_status = MemberStatus.EXPIRED
    elif action == "freeze":
        if member.member_status not in {MemberStatus.ACTIVE, MemberStatus.GRACE}:
            raise HTTPException(status_code=409, detail="Only active memberships can be frozen.")
        await _freeze_member(session, member, frozen_until=None)
    elif action == "unfreeze":
        if member.member_status != MemberStatus.FROZEN:
            raise HTTPException(status_code=409, detail="Member is not frozen.")
        await _unfreeze_member(session, member)
    elif action == "cancel":
        member.member_status = MemberStatus.CANCELLED
    else:
        raise HTTPException(status_code=422, detail="Invalid status action.")

    session.add(member)
    from app.services.family_service import sync_family_status

    await sync_family_status(session, org_id, member.id, member.member_status)
    await record_audit(session, action=f"member.{action}", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id, metadata={"reason": reason})
    return member


async def _freeze_member(
    session: AsyncSession, member: OrganizationMember, *, frozen_until: datetime | None,
) -> None:
    member.status_before_freeze = member.member_status
    member.member_status = MemberStatus.FROZEN
    session.add(member)
    subs = (await session.execute(
        select(Subscription).where(
            Subscription.organization_id == member.organization_id,
            Subscription.member_id == member.id,
            Subscription.status.in_([SubscriptionStatus.ACTIVE, SubscriptionStatus.GRACE]),
        ).order_by(Subscription.started_at.desc())
    )).scalars().all()
    for sub in subs:
        sub.status_before_freeze = sub.status
        sub.status = SubscriptionStatus.FROZEN
        sub.frozen_at = utcnow()
        sub.frozen_until = frozen_until
        session.add(sub)


async def _unfreeze_member(
    session: AsyncSession, member: OrganizationMember, *, resumed_at: datetime | None = None,
) -> None:
    member.member_status = member.status_before_freeze or MemberStatus.ACTIVE
    member.status_before_freeze = None
    session.add(member)
    subs = (await session.execute(
        select(Subscription).where(
            Subscription.organization_id == member.organization_id,
            Subscription.member_id == member.id,
            Subscription.status == SubscriptionStatus.FROZEN,
        )
    )).scalars().all()
    now = resumed_at or utcnow()
    for sub in subs:
        effective_resume = min(now, sub.frozen_until) if sub.frozen_until else now
        if sub.frozen_at and sub.current_period_end:
            frozen_duration = effective_resume - sub.frozen_at
            if frozen_duration.total_seconds() > 0:
                sub.current_period_end += frozen_duration
        sub.status = sub.status_before_freeze or SubscriptionStatus.ACTIVE
        sub.status_before_freeze = None
        sub.frozen_at = None
        sub.frozen_until = None
        session.add(sub)


async def create_freeze_request(
    session: AsyncSession, *, org_id: str, user_id: str, data: FreezeRequestCreate,
) -> MembershipFreezeRequest:
    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id,
        OrganizationMember.user_id == user_id,
        OrganizationMember.role == Role.MEMBER,
    ))).scalar_one_or_none()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found.")
    if member.member_status not in {MemberStatus.ACTIVE, MemberStatus.GRACE}:
        raise HTTPException(status_code=409, detail="Only active memberships can request a pause.")
    pending = (await session.execute(select(MembershipFreezeRequest).where(
        MembershipFreezeRequest.organization_id == org_id,
        MembershipFreezeRequest.member_id == member.id,
        MembershipFreezeRequest.status == "pending",
    ))).scalar_one_or_none()
    if pending:
        raise HTTPException(status_code=409, detail="You already have a pause request awaiting review.")
    until = data.requested_until
    if until is not None:
        if until.tzinfo is not None:
            until = until.astimezone(timezone.utc).replace(tzinfo=None)
        now = utcnow()
        if until <= now or until > now + timedelta(days=365):
            raise HTTPException(status_code=422, detail="Choose an end date within the next 12 months.")
    request = MembershipFreezeRequest(
        organization_id=org_id, member_id=member.id, reason=data.reason.strip(),
        requested_until=until, source="member", status="pending",
    )
    session.add(request)
    await session.flush()
    name = member.display_name or "A member"
    await notify_org_owners(
        session, org_id=org_id, category=NotificationKind.MEMBERSHIP,
        title="Membership pause requested", body=f"{name} asked to pause their membership.",
        data={"freeze_request_id": request.id, "member_id": member.id},
    )
    await record_audit(session, action="member.freeze_requested", organization_id=org_id,
                       actor_user_id=user_id, entity_type="member", entity_id=member.id,
                       metadata={"freeze_request_id": request.id, "source": "member"})
    return request


async def detect_freeze_request_from_message(
    session: AsyncSession, *, org_id: str, member_id: str | None, body: str,
) -> MembershipFreezeRequest | None:
    """Create a review-only request for clear inbound membership-pause language."""
    if not member_id or not re.search(
        r"\b(?:freeze|pause|put\s+on\s+hold)\b.{0,50}\b(?:my\s+)?membership\b|"
        r"\b(?:membership)\b.{0,50}\b(?:freeze|pause|hold)\b",
        body, flags=re.IGNORECASE | re.DOTALL,
    ):
        return None
    member = await _get_member(session, org_id, member_id)
    if member.role != Role.MEMBER or member.member_status not in {MemberStatus.ACTIVE, MemberStatus.GRACE}:
        return None
    pending = (await session.execute(select(MembershipFreezeRequest).where(
        MembershipFreezeRequest.organization_id == org_id,
        MembershipFreezeRequest.member_id == member.id,
        MembershipFreezeRequest.status == "pending",
    ))).scalar_one_or_none()
    if pending:
        return None
    request = MembershipFreezeRequest(
        organization_id=org_id, member_id=member.id,
        reason="A message appears to request a membership pause. Review the inbox conversation before deciding.",
        source="inbox", status="pending",
    )
    session.add(request)
    await session.flush()
    await notify_org_owners(
        session, org_id=org_id, category=NotificationKind.MEMBERSHIP,
        title="Possible membership pause request",
        body=f"A message from {member.display_name or 'a member'} may be asking to pause their membership.",
        data={"freeze_request_id": request.id, "member_id": member.id},
    )
    await record_audit(session, action="member.freeze_request_detected", organization_id=org_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"freeze_request_id": request.id, "source": "inbox"})
    return request


async def member_freeze_requests(
    session: AsyncSession, *, org_id: str, user_id: str,
) -> list[MembershipFreezeRequest]:
    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id,
        OrganizationMember.user_id == user_id,
    ))).scalar_one_or_none()
    if member is None:
        raise HTTPException(status_code=404, detail="Member not found.")
    return list((await session.execute(select(MembershipFreezeRequest).where(
        MembershipFreezeRequest.organization_id == org_id,
        MembershipFreezeRequest.member_id == member.id,
    ).order_by(MembershipFreezeRequest.created_at.desc()))).scalars().all())


async def cancel_freeze_request(
    session: AsyncSession, *, org_id: str, user_id: str, request_id: str,
) -> MembershipFreezeRequest:
    member = (await session.execute(select(OrganizationMember).where(
        OrganizationMember.organization_id == org_id,
        OrganizationMember.user_id == user_id,
    ))).scalar_one_or_none()
    request = await session.get(MembershipFreezeRequest, request_id)
    if member is None or request is None or request.organization_id != org_id or request.member_id != member.id:
        raise HTTPException(status_code=404, detail="Pause request not found.")
    if request.status != "pending":
        raise HTTPException(status_code=409, detail="Only pending pause requests can be withdrawn.")
    request.status = "cancelled"
    session.add(request)
    await record_audit(session, action="member.freeze_request_cancelled", organization_id=org_id,
                       actor_user_id=user_id, entity_type="member", entity_id=member.id,
                       metadata={"freeze_request_id": request.id})
    return request


async def freeze_request_queue(
    session: AsyncSession, *, org_id: str, status: str = "pending",
) -> list[tuple[MembershipFreezeRequest, OrganizationMember, User]]:
    rows = (await session.execute(
        select(MembershipFreezeRequest, OrganizationMember, User)
        .join(OrganizationMember, OrganizationMember.id == MembershipFreezeRequest.member_id)
        .join(User, User.id == OrganizationMember.user_id)
        .where(MembershipFreezeRequest.organization_id == org_id,
               MembershipFreezeRequest.status == status)
        .order_by(MembershipFreezeRequest.created_at.asc())
    )).all()
    return list(rows)


async def decide_freeze_request(
    session: AsyncSession, *, org_id: str, request_id: str, approve: bool,
    note: str | None, actor_id: str,
) -> MembershipFreezeRequest:
    request = await session.get(MembershipFreezeRequest, request_id)
    if request is None or request.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Pause request not found.")
    if request.status != "pending":
        raise HTTPException(status_code=409, detail="Pause request has already been reviewed.")
    member = await _get_member(session, org_id, request.member_id)
    if approve:
        if member.member_status not in {MemberStatus.ACTIVE, MemberStatus.GRACE}:
            raise HTTPException(status_code=409, detail="This membership can no longer be paused.")
        await _freeze_member(session, member, frozen_until=request.requested_until)
    request.status = "approved" if approve else "rejected"
    request.reviewed_by = actor_id
    request.reviewed_at = utcnow()
    request.decision_note = note.strip() if note else None
    session.add(request)
    await create_notification(
        session, org_id=org_id, recipient_user_id=member.user_id,
        category=NotificationKind.MEMBERSHIP,
        title="Membership pause approved" if approve else "Membership pause declined",
        body=("Your membership is now paused." if approve else
              f"Your pause request was declined.{f' Note: {request.decision_note}' if request.decision_note else ''}"),
        data={"freeze_request_id": request.id, "status": request.status},
    )
    await record_audit(session, action=f"member.freeze_request_{request.status}",
                       organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"freeze_request_id": request.id, "note": request.decision_note})
    return request


async def change_role(
    session: AsyncSession, *, org_id: str, member_id: str, new_role: str, actor_id: str, actor_role: Role
) -> OrganizationMember:
    member = await _get_member(session, org_id, member_id)
    if actor_role != Role.OWNER:
        raise HTTPException(status_code=403, detail="Only owners can change roles.")
    if member.role == Role.OWNER:
        raise HTTPException(status_code=403, detail="Cannot change the owner's role.")
    try:
        parsed = Role(new_role)
    except ValueError:
        raise HTTPException(status_code=422, detail=f"Invalid role: {new_role}")
    if parsed not in {Role.MANAGER, Role.TRAINER, Role.FRONT_DESK, Role.MEMBER}:
        raise HTTPException(status_code=422, detail="Invalid role.")
    if parsed != Role.MEMBER:
        from app.services.family_service import family_members

        if member.family_owner_member_id or await family_members(session, org_id, member.id):
            raise HTTPException(status_code=409, detail="Remove family-plan links before changing this member's role.")
    old_role = member.role
    member.role = parsed
    session.add(member)
    await record_audit(session, action="member.role_changed", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"old_role": old_role.value, "new_role": parsed.value})
    return member


async def update_email(
    session: AsyncSession, *, org_id: str, member_id: str, new_email: str, actor_id: str
) -> OrganizationMember:
    member = await _get_member(session, org_id, member_id)
    user = await session.get(User, member.user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")
    # The login email belongs to a global account shared across gyms and is
    # the password-reset channel. A gym may only correct it on an invite it
    # sent that nobody has claimed yet (unverified, no other gym), and never
    # on the owner. Everyone else changes their own email.
    other_org = (await session.execute(select(OrganizationMember.id).where(
        OrganizationMember.user_id == user.id, OrganizationMember.organization_id != org_id,
    ).limit(1))).first()
    if member.role == Role.OWNER or user.email_verified or other_org is not None:
        raise HTTPException(
            status_code=409,
            detail="This person manages their own login email. Ask them to change it in their account.",
        )
    new_email = new_email.lower().strip()
    taken = (await session.execute(select(User.id).where(User.email == new_email, User.id != user.id))).first()
    if taken is not None:
        raise HTTPException(status_code=409, detail="That email is already in use.")
    user.email = new_email
    session.add(user)
    await auth_service.revoke_all_sessions(session, user_id=user.id)
    await record_audit(session, action="member.email_updated", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"new_email": new_email})
    return member


# ------------------------------------------------------- approval queue
async def approval_queue(session: AsyncSession, *, org_id: str) -> list[tuple[OrganizationMember, User]]:
    return await directory(session, org_id=org_id, status=MemberStatus.PENDING_APPROVAL)


async def decide_approval(
    session: AsyncSession, *, org_id: str, member_id: str, approve: bool, reason: str | None,
    actor_id: str,
) -> OrganizationMember:
    """Approve -> member proceeds to payment; reject -> notified with reason (Section 8.3)."""

    member = await _get_member(session, org_id, member_id)
    if member.member_status != MemberStatus.PENDING_APPROVAL:
        raise HTTPException(status_code=409, detail="Member is not awaiting approval.")
    user = await session.get(User, member.user_id)

    if approve:
        member.member_status = MemberStatus.PENDING_PAYMENT
        if user is not None:
            org = await session.get(Organization, org_id)
            message = emails.application_approved(org.name)
            await send_email_safe(user.email, message.subject, message.text, html_body=message.html)
    else:
        member.member_status = MemberStatus.CANCELLED
        if user is not None:
            org = await session.get(Organization, org_id)
            message = emails.application_declined(org.name, reason)
            await send_email_safe(user.email, message.subject, message.text, html_body=message.html)
    session.add(member)

    # In-app alert for the applicant mirrors the email (Section 8.3).
    if user is not None:
        await create_notification(
            session, org_id=org_id, recipient_user_id=user.id, category=NotificationKind.APPROVAL,
            title="Application approved" if approve else "Application declined",
            body=("Your application was approved. You can now proceed to payment."
                  if approve else
                  f"Your application was declined. Reason: {reason or 'not specified'}."),
            data={"member_id": member.id, "approve": approve},
        )
    await record_audit(session, action=f"member.approval_{'approved' if approve else 'rejected'}",
                       organization_id=org_id, actor_user_id=actor_id, entity_type="member",
                       entity_id=member.id, metadata={"reason": reason})
    return member


# ------------------------------------------------------- invite-only invite
async def _send_invite_email(
    email: str, org_name: str, code: str, *, org_code: str, office: bool = False
) -> bool:
    """Send an invite email. Returns True only if a real provider accepted it.

    The invite email IS the deliverable — if the provider rejects it (e.g. an
    unverified Resend sender domain), the caller must learn that instead of the
    UI falsely reporting "invite sent". The return value is the *actual* send
    outcome, not a config check, so the API never claims delivery it cannot
    prove (stub mode -> False -> the code is returned for manual sharing).

    Redeeming takes org code + email + invite code, so all three appear in the
    email, and the web link pre-fills them (the path least likely to fail on a
    phone).
    """

    link = (
        f"{settings.frontend_url.rstrip('/')}/redeem/member"
        f"?org_code={quote(org_code)}&email={quote(email)}&code={quote(code)}"
    )
    message = emails.member_invite(gym=org_name, org_code=org_code, email=email, code=code, link=link, seat=office)
    try:
        return await send_email(email, message.subject, message.text, html_body=message.html)
    except EmailDeliveryError as exc:
        raise HTTPException(
            status_code=502,
            detail=f"Could not deliver the invite email: {exc}",
        ) from exc


def _is_b2b_office(org: Organization) -> bool:
    """True when the org is an office vertical (money settles by B2B invoice)."""
    try:
        return get_industry(org.industry or "gym").money == MoneyMode.B2B_INVOICE
    except (KeyError, ValueError):
        return False


async def invite_member(
    session: AsyncSession, *, org_id: str, email: str, actor_id: str,
    company_id: str | None = None,
) -> tuple[OrganizationMember, str, bool]:
    """Create a pending member + single-use invite code tied to the email (Section 8.4).

    Returns ``(member, code, email_delivered)``. For office orgs ``company_id``
    binds the seat-holder to a tenant company and the invite email carries the org
    code, because office onboarding is invite-only (no public join-with-code + pay).
    """

    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")
    office = _is_b2b_office(org)

    user = (
        await session.execute(select(User).where(User.email == email.lower()))
    ).scalar_one_or_none()
    if user is not None:
        existing = (
            await session.execute(
                select(OrganizationMember).where(
                    OrganizationMember.organization_id == org_id,
                    OrganizationMember.user_id == user.id,
                )
            )
        ).scalar_one_or_none()
        if existing is not None:
            raise HTTPException(status_code=409, detail="Already a member of this org.")

    if user is None:
        # Create a shell user; password set when they claim the invite.
        user = User(email=email.lower(), hashed_password=hash_password(secrets.token_urlsafe(16)),
                    email_verified=False)
        session.add(user)
        await session.flush()

    member = OrganizationMember(
        organization_id=org_id, user_id=user.id, role=Role.MEMBER,
        member_status=MemberStatus.PENDING_ACTIVATION,
        company_id=company_id if office else None,
    )
    session.add(member)
    try:
        await session.flush()
    except IntegrityError as exc:
        # Lost the check-then-insert race (concurrent invite/signup): the unique
        # (org, user) constraint caught it. Surface the same 409 the guard would.
        await session.rollback()
        raise HTTPException(status_code=409, detail="Already a member of this org.") from exc

    code = await verif.issue_link_token(
        session, email=email, purpose=VerificationPurpose.MEMBER_INVITE,
        organization_id=org_id, user_id=user.id,
    )
    delivered = await _send_invite_email(
        email, org.name, code, org_code=org.org_code, office=office
    )
    await record_audit(session, action="member.invited", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"company_id": company_id, "office": office,
                                 "email_delivered": delivered})
    return member, code, delivered


async def resend_invite(
    session: AsyncSession, *, org_id: str, member_id: str, actor_id: str
) -> tuple[OrganizationMember, str, bool]:
    """Re-send the invite email for a pending member (Section 8.4).

    Returns (member, code, email_delivered). The caller exposes the code only
    when delivery did not actually happen."""

    member = await _get_member(session, org_id, member_id)
    if member.member_status not in (MemberStatus.PENDING_ACTIVATION, MemberStatus.EXPIRED,
                                     MemberStatus.CANCELLED):
        raise HTTPException(status_code=422, detail="Member is not in a resendable state.")

    user = await session.get(User, member.user_id)
    if user is None:
        raise HTTPException(status_code=404, detail="User not found.")

    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")

    code = await verif.issue_link_token(
        session, email=user.email, purpose=VerificationPurpose.MEMBER_INVITE,
        organization_id=org_id, user_id=user.id,
    )
    delivered = await _send_invite_email(
        user.email, org.name, code, org_code=org.org_code, office=_is_b2b_office(org)
    )
    await record_audit(session, action="member.invite_resent", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"email_delivered": delivered})
    return member, code, delivered


# --------------------------------------------------- member spreadsheet import
def xlsx_as_csv(xlsx_bytes: bytes) -> bytes:
    """Read the first worksheet, bounded by file expansion and row/column size."""

    try:
        with zipfile.ZipFile(io.BytesIO(xlsx_bytes)) as archive:
            entries = archive.infolist()
            if len(entries) > 100 or sum(item.file_size for item in entries) > 20_000_000:
                raise HTTPException(status_code=413, detail="Excel workbook expands beyond the 20 MB import limit.")
        workbook = load_workbook(io.BytesIO(xlsx_bytes), read_only=True, data_only=True)
        try:
            sheet = workbook.worksheets[0] if workbook.worksheets else None
            if sheet is None:
                raise HTTPException(status_code=422, detail="Excel workbook has no active worksheet.")
            if (sheet.max_row or 0) > 10_001 or (sheet.max_column or 0) > 50:
                raise HTTPException(status_code=413, detail="Excel imports support up to 10,000 rows and 50 columns.")
            output = io.StringIO(newline="")
            writer = csv.writer(output)
            for row in sheet.iter_rows(values_only=True):
                writer.writerow(["" if value is None else str(value) for value in row])
            return output.getvalue().encode("utf-8")
        finally:
            workbook.close()
    except HTTPException:
        raise
    except Exception as exc:
        raise HTTPException(status_code=422, detail="Upload a valid .xlsx workbook.") from exc


# ------------------------------------------------------- CSV bulk import
IMPORT_FIELDS = {"email", "full_name", "first_name", "last_name", "phone", "plan", "membership_end", "classes_remaining"}


def _import_header_map(fieldnames: list[str | None]) -> dict[str, str]:
    aliases = {
        "email": ("email", "email address", "member email", "e-mail"),
        "full_name": ("full_name", "full name", "member name", "name"),
        "first_name": ("first_name", "first name", "given name"),
        "last_name": ("last_name", "last name", "surname", "family name"),
        "phone": ("phone", "phone number", "mobile", "mobile number", "telephone", "cell phone"),
        "plan": ("plan", "plan name", "membership plan", "membership"),
        "membership_end": ("membership_end", "membership end", "end date", "expiry date", "expiration date",
                           "expires", "valid until", "paid until", "membership expiry"),
        "classes_remaining": ("classes_remaining", "classes remaining", "credits remaining", "sessions remaining",
                              "visits remaining"),
    }
    normalized: dict[str, str] = {}
    for name in fieldnames:
        if name:
            normalized.setdefault(re.sub(r"[^a-z0-9]", "", name.casefold()), name)
    columns = {}
    for canonical, choices in aliases.items():
        for alias in choices:
            source = normalized.get(re.sub(r"[^a-z0-9]", "", alias))
            if source is not None and source not in columns.values():
                columns[canonical] = source
                break
    return columns


def _import_date(raw: str) -> date | None:
    """ISO dates only: day/month order is ambiguous across the countries gyms run in.

    Excel cells arrive as ``YYYY-MM-DD 00:00:00`` after ``xlsx_as_csv``.
    """

    match = re.fullmatch(r"(\d{4}-\d{2}-\d{2})(?:[ T]00:00(?::00)?)?", raw)
    if not match:
        raise ValueError
    return date.fromisoformat(match.group(1))


def parse_import_csv(content: bytes, column_map: dict[str, str] | None = None, *, allow_unmapped=False):
    try:
        reader = csv.DictReader(io.StringIO(content.decode("utf-8-sig")))
        headers = reader.fieldnames or []
        if not headers or any(not name.strip() for name in headers) or len(headers) > 50 or len(set(headers)) != len(headers):
            raise HTTPException(status_code=422, detail="Use 1–50 uniquely named column headers.")
        mapping = _import_header_map(headers) if column_map is None else column_map
        if allow_unmapped and column_map is None and "email" not in mapping:
            return headers, mapping, []
        if (not isinstance(mapping, dict) or set(mapping) - IMPORT_FIELDS
                or any(not isinstance(source, str) or source not in headers for source in mapping.values())
                or "email" not in mapping or len(set(mapping.values())) != len(mapping)):
            raise HTTPException(status_code=422, detail="Map email and each optional field to a different file column.")
        rows, seen = [], set()
        for number, source in enumerate(reader, 2):
            if number > 10_001:
                raise HTTPException(status_code=413, detail="Imports support up to 10,000 data rows.")
            def value(field):
                return (source.get(mapping.get(field, "")) or "").strip()
            email = value("email").lower()
            name = value("full_name") or " ".join(filter(None, [value("first_name"), value("last_name")]))
            phone = value("phone")
            plan_name, end_raw, classes_raw = value("plan"), value("membership_end"), value("classes_remaining")
            membership_end: date | None = None
            classes_remaining: int | None = None
            error = None
            if None in source:
                error = "row has more cells than column headers"
            elif len(email) > 254 or not re.fullmatch(r"[^\s@]+@[^\s@]+\.[^\s@]+", email):
                error = "invalid or missing email"
            elif len(name) > 120 or len(phone) > 40:
                error = "name exceeds 120 characters or phone exceeds 40 characters"
            elif email in seen:
                error = "duplicate email in this file; keep one row"
            elif len(plan_name) > 120:
                error = "plan name exceeds 120 characters"
            elif (end_raw or classes_raw) and not plan_name:
                error = "membership end or classes remaining needs a plan in the same row"
            if error is None and end_raw:
                try:
                    membership_end = _import_date(end_raw)
                except ValueError:
                    error = "membership end must be a date written as YYYY-MM-DD"
            if error is None and classes_raw:
                if not re.fullmatch(r"\d{1,5}", classes_raw):
                    error = "classes remaining must be a whole number from 0 to 99999"
                else:
                    classes_remaining = int(classes_raw)
            seen.add(email)
            rows.append({"row": number, "email": email, "full_name": name or None, "phone": phone or None,
                         "plan_name": plan_name or None, "membership_end": membership_end,
                         "classes_remaining": classes_remaining, "error": error})
        return headers, mapping, rows
    except (UnicodeDecodeError, csv.Error) as exc:
        raise HTTPException(status_code=422, detail="Upload a valid UTF-8 CSV file.") from exc


def _end_of_local_day(day: date, tz_name: str | None) -> datetime:
    """The last second of ``day`` in the gym's time zone, as naive UTC."""

    try:
        zone = ZoneInfo(tz_name or "UTC")
    except (ZoneInfoNotFoundError, ValueError):
        zone = ZoneInfo("UTC")
    local = datetime.combine(day, time(23, 59, 59), tzinfo=zone)
    return local.astimezone(timezone.utc).replace(tzinfo=None)


async def _resolve_import_memberships(session: AsyncSession, org: Organization, rows: list[dict]) -> None:
    """Match each row's plan and decide the imported membership, or set ``error``.

    An imported membership records what the member already paid the gym's
    previous system for; it creates no payment and is never renewed
    automatically.
    """

    wanted = [row for row in rows if row["plan_name"] and not row["error"]]
    if not wanted:
        return
    plans = (await session.execute(select(MembershipPlan).where(
        MembershipPlan.organization_id == org.id, MembershipPlan.status != PlanStatus.ARCHIVED,
    ))).scalars().all()
    by_name: dict[str, list[MembershipPlan]] = {}
    for plan in plans:
        by_name.setdefault(plan.name.strip().casefold(), []).append(plan)
    today = now_utc()
    for row in wanted:
        matches = by_name.get(row["plan_name"].casefold(), [])
        if not matches:
            row["error"] = f"plan “{row['plan_name']}” not found; create it before importing"
            continue
        if len(matches) > 1:
            row["error"] = f"more than one active plan is named “{row['plan_name']}”; rename one first"
            continue
        plan = matches[0]
        if plan.billing_type == PlanBillingType.DROP_IN:
            row["error"] = "drop-in plans cannot be imported as a current membership"
            continue
        if plan.billing_type == PlanBillingType.RECURRING and row["membership_end"] is None:
            row["error"] = "recurring plans need a membership end date"
            continue
        if plan.billing_type == PlanBillingType.ONE_TIME_PACK and row["classes_remaining"] is None:
            row["error"] = "class-pack plans need classes remaining"
            continue
        period_end = _end_of_local_day(row["membership_end"], org.timezone) if row["membership_end"] else None
        if plan.billing_type == PlanBillingType.ONE_TIME_PACK:
            classes, allowance = row["classes_remaining"], plan.pack_size
        else:
            classes, allowance = plan.included_credits, plan.included_credits
        expired = (period_end is not None and period_end < today) or classes == 0
        row["membership"] = {
            "plan_id": plan.id, "plan": plan.name, "ends": row["membership_end"].isoformat() if row["membership_end"] else None,
            "status": "expired" if expired else "active", "classes_remaining": classes,
            "_period_end": period_end, "_allowance": allowance, "_price": plan.price, "_currency": plan.currency,
        }


def _public_membership(row: dict) -> dict | None:
    membership = row.get("membership")
    return {k: v for k, v in membership.items() if not k.startswith("_")} if membership else None


async def _import_subscription(session: AsyncSession, *, org_id: str, member: OrganizationMember,
                               membership: dict, actor_id: str) -> Subscription:
    active = membership["status"] == "active"
    sub = Subscription(
        organization_id=org_id, member_id=member.id, plan_id=membership["plan_id"],
        status=SubscriptionStatus.ACTIVE if active else SubscriptionStatus.EXPIRED,
        price_snapshot=membership["_price"], currency=membership["_currency"],
        current_period_end=membership["_period_end"], classes_remaining=membership["classes_remaining"],
        credits_allowance=membership["_allowance"], auto_renew=False,
    )
    session.add(sub)
    await session.flush()
    await record_audit(session, action="member.membership_imported", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"subscription_id": sub.id, "plan_id": membership["plan_id"],
                                 "status": membership["status"], "ends": membership["ends"]})
    return sub


async def _subscribed_member_ids(session: AsyncSession, org_id: str, member_ids: list[str]) -> set[str]:
    found: set[str] = set()
    for start in range(0, len(member_ids), 500):
        found.update((await session.execute(select(Subscription.member_id).where(
            Subscription.organization_id == org_id, Subscription.member_id.in_(member_ids[start:start + 500]),
        ))).scalars().all())
    return found


def _can_fill_membership(member: OrganizationMember, subscribed: set[str]) -> bool:
    # Only members who have never activated or bought anything here: a live
    # member's billing history must not be overwritten by a spreadsheet.
    return (member.role == Role.MEMBER and member.member_status == MemberStatus.PENDING_ACTIVATION
            and member.id not in subscribed)


async def preview_import(session: AsyncSession, *, org_id: str, csv_bytes: bytes, column_map=None):
    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")
    headers, mapping, rows = parse_import_csv(csv_bytes, column_map, allow_unmapped=True)
    await _resolve_import_memberships(session, org, rows)
    emails = list({row["email"] for row in rows if not row["error"]})
    existing = {}
    for start in range(0, len(emails), 500):
        matches = (await session.execute(select(OrganizationMember, User.email).join(
            User, User.id == OrganizationMember.user_id,
        ).where(OrganizationMember.organization_id == org_id, User.email.in_(emails[start:start + 500])))).all()
        existing.update({email: member for member, email in matches})
    subscribed = await _subscribed_member_ids(session, org_id, [m.id for m in existing.values()])
    out = []
    for row in rows:
        member = existing.get(row["email"])
        fields = []
        if member and member.role == Role.MEMBER:
            if not member.display_name and row["full_name"]:
                fields.append("display_name")
            if not member.phone and row["phone"]:
                fields.append("phone")
            if row.get("membership") and _can_fill_membership(member, subscribed):
                fields.append("membership")
        out.append({
            "row": row["row"], "email": row["email"], "error": row["error"],
            "action": "error" if row["error"] else "existing" if member else "add",
            "fillable_fields": fields, "membership": _public_membership(row),
        })
    return {"headers": headers, "mapping": mapping, "rows": out}


async def bulk_import_csv(
    session: AsyncSession, *, org_id: str, csv_bytes: bytes, actor_id: str,
    column_map: dict[str, str] | None = None, fill_missing: bool = False,
) -> dict:
    """Import members from a CSV or Excel sheet (Section 9.9, web-only owner action).

    Each new row creates a shell user (if new) and a ``pending_activation``
    membership, then emails an activation link. A row with a plan also gets the
    membership the member already holds, so paid-up members do not pay again
    when they activate. Existing members are skipped, or have blank profile
    fields and a missing membership filled when ``fill_missing`` is set.
    """

    org = await session.get(Organization, org_id)
    if org is None:
        raise HTTPException(status_code=404, detail="Organization not found.")

    _headers, _mapping, rows = parse_import_csv(csv_bytes, column_map)
    await _resolve_import_memberships(session, org, rows)
    created = skipped = updated = memberships = 0
    errors: list[dict] = []
    for row in rows:
        i = row["row"]
        if row.get("error"):
            errors.append({"row": i, "error": row["error"]})
            continue
        email, full_name, phone = row["email"], row["full_name"], row["phone"]
        membership = row.get("membership")

        user = (
            await session.execute(select(User).where(User.email == email))
        ).scalar_one_or_none()
        if user is not None:
            existing = (
                await session.execute(
                    select(OrganizationMember).where(
                        OrganizationMember.organization_id == org_id,
                        OrganizationMember.user_id == user.id,
                    )
                )
            ).scalar_one_or_none()
            if existing is not None:
                if fill_missing and existing.role == Role.MEMBER:
                    changes = {}
                    if not existing.display_name and full_name:
                        changes["display_name"] = full_name
                    if not existing.phone and phone:
                        changes["phone"] = phone
                    if changes:
                        for field, value in changes.items():
                            setattr(existing, field, value)
                        session.add(existing)
                        await record_audit(session, action="member.import_fields_filled", organization_id=org_id,
                                           actor_user_id=actor_id, entity_type="member", entity_id=existing.id,
                                           metadata={"fields": sorted(changes)})
                    filled_membership = False
                    if membership and _can_fill_membership(
                            existing, await _subscribed_member_ids(session, org_id, [existing.id])):
                        await _import_subscription(session, org_id=org_id, member=existing,
                                                   membership=membership, actor_id=actor_id)
                        memberships += 1
                        filled_membership = True
                    if changes or filled_membership:
                        updated += 1
                        continue
                skipped += 1
                continue
        try:
            async with session.begin_nested():
                if user is None:
                    user = User(email=email, full_name=full_name,
                                hashed_password=hash_password(secrets.token_urlsafe(16)), email_verified=False)
                    session.add(user)
                    await session.flush()
                member = OrganizationMember(
                    organization_id=org_id, user_id=user.id, role=Role.MEMBER,
                    member_status=MemberStatus.PENDING_ACTIVATION, phone=phone, display_name=full_name,
                )
                session.add(member)
                await session.flush()
                if membership:
                    await _import_subscription(session, org_id=org_id, member=member,
                                               membership=membership, actor_id=actor_id)
        except IntegrityError:
            skipped += 1
            continue
        if membership:
            memberships += 1
        code = await verif.issue_link_token(
            session, email=email, purpose=VerificationPurpose.MEMBER_ACTIVATION,
            organization_id=org_id, user_id=user.id,
        )
        # Best-effort per row: a bad recipient / provider reject must not abort
        # the whole import. Track undelivered rows so the caller can report them.
        message = _activation_email(org, email, code)
        delivered = await send_email_safe(email, message.subject, message.text, html_body=message.html)
        if not delivered:
            errors.append({"row": i, "error": "member created but activation email not delivered"})
        created += 1

    await record_audit(session, action="member.bulk_imported", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="organization", entity_id=org_id,
                       metadata={"created": created, "updated": updated, "skipped": skipped,
                                 "memberships": memberships, "errors": len(errors)})
    return {"created": created, "updated": updated, "skipped": skipped, "memberships": memberships, "errors": errors}


def _activation_email(org: Organization, email: str, code: str):
    query = f"org_code={quote(org.org_code)}&email={quote(email)}&code={quote(code)}"
    link = f"{settings.frontend_url.rstrip('/')}/redeem/member?{query}"
    return emails.member_activation(gym=org.name, org_code=org.org_code, email=email, code=code, link=link)


async def delete_member(
    session: AsyncSession, *, org_id: str, member_id: str, actor_user_id: str, actor_role: Role,
) -> None:
    if actor_role != Role.OWNER:
        raise HTTPException(status_code=403, detail="Only the owner can delete a member.")
    member = await session.get(OrganizationMember, member_id)
    if member is None or member.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Member not found.")
    if member.role == Role.OWNER:
        raise HTTPException(status_code=422, detail="Cannot delete the owner.")
    if member.user_id == actor_user_id:
        raise HTTPException(status_code=422, detail="Cannot delete yourself.")
    from app.services.family_service import family_members, set_family_member

    for dependent in await family_members(session, org_id, member.id):
        await set_family_member(
            session, org_id=org_id, owner_id=member.id,
            dependent_id=dependent.id, attach=False, actor_id=actor_user_id,
        )
    await record_audit(session, action="member.deleted", organization_id=org_id, actor_user_id=actor_user_id,
                       entity_type="member", entity_id=member.id,
                       metadata={"deleted_user_id": member.user_id, "deleted_role": member.role.value})
    await session.delete(member)


# ------------------------------------------------------- member detail
async def member_detail(
    session: AsyncSession, *, org_id: str, member_id: str,
) -> dict:
    """Aggregate a member's detail for the web member profile page.

    Returns the member + user, their latest subscription (joined with the plan),
    full payment history, and derived pending payments (Section 9.3):
      - ``first_payment``  — member is pending_payment; the plan isn't chosen
        until payment, so the amount is unknown.
      - ``renewal``        — latest subscription is grace/expired: the snapshot
        price is still owed.
      - ``pending_attempt`` / ``failed_attempt`` — payment rows not yet settled.
    """

    member = await _get_member(session, org_id, member_id)
    user = await session.get(User, member.user_id)

    subscription = (
        await session.execute(
            select(Subscription)
            .where(
                Subscription.organization_id == org_id,
                Subscription.member_id == member.id,
            )
            .order_by(Subscription.created_at.desc())
        )
    ).scalars().first()
    if member.family_owner_member_id and member.family_billing_mode == "shared_plan":
        from app.services.family_service import covered_subscription

        subscription = await covered_subscription(session, org_id, member)
    plan = None
    if subscription is not None:
        plan = await session.get(MembershipPlan, subscription.plan_id)

    payments = (
        await session.execute(
            select(Payment)
            .where(
                Payment.organization_id == org_id,
                Payment.member_id == member.id,
            )
            .order_by(Payment.created_at.desc())
        )
    ).scalars().all()

    pending: list[PendingPaymentItem] = []

    if member.member_status == MemberStatus.PENDING_PAYMENT:
        pending.append(PendingPaymentItem(
            kind="first_payment",
            label="First membership payment — awaiting payment",
            amount=None,
        ))

    if subscription is not None and subscription.status in {
        SubscriptionStatus.GRACE, SubscriptionStatus.EXPIRED,
    }:
        pending.append(PendingPaymentItem(
            kind="renewal",
            label=f"Renewal due — {plan.name if plan else 'membership plan'}",
            amount=subscription.price_snapshot,
            currency=subscription.currency,
            due_at=subscription.current_period_end,
            payment_id=subscription.id,
        ))

    for p in payments:
        if p.status == PaymentStatus.FAILED:
            pending.append(PendingPaymentItem(
                kind="failed_attempt",
                label="Failed payment attempt",
                amount=p.amount,
                currency=p.currency,
                due_at=p.created_at,
                payment_id=p.id,
            ))
        elif p.status == PaymentStatus.PENDING:
            pending.append(PendingPaymentItem(
                kind="pending_attempt",
                label="Payment pending settlement",
                amount=p.amount,
                currency=p.currency,
                due_at=p.created_at,
                payment_id=p.id,
            ))

    return {
        "member": member,
        "user": user,
        "subscription": subscription,
        "plan": plan,
        "payments": list(payments),
        "pending_payments": pending,
    }
