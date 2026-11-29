"""Payroll run lifecycle service (Section 15.2-15.6).

Sequence: draft (auto-generated) -> owner review (adjust bonus/deductions with a
mandatory note) -> lock -> finalize (generate pay stubs, email trainers) -> pay.
Once locked, entries cannot be edited. Advances are requested by staff, approved
by the owner with a repayment schedule, and auto-deducted by the runner engine.

Payroll is owner-only and web-only (Security Rule #7, Section 16).
"""

from __future__ import annotations

from decimal import Decimal

from fastapi import HTTPException
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select

from app.emails import templates as emails
from app.core.config import settings
from app.core.constants import AdvanceStatus, PayoutMethod, PayrollStatus, Role
from app.core.payroll_encryption import decrypt_bank_details, encrypt_bank_details
from app.core.security import now_utc
from app.integrations.email import send_email_safe as send_email
from app.models.membership import OrganizationMember
from app.models.organization import Organization
from app.models.payroll import PayAdvance, PayrollEntry, PayrollRun, StaffBankAccount
from app.models.user import User
from app.schemas.payroll import AdvanceRequest, EntryAdjust, PayrollRunCreate, PayoutReconcile, StaffBankAccountIn
from app.services.audit_service import record_audit
from app.utils.pdf import render_pay_stub_pdf
from app.workers import payroll_runner

_money = payroll_runner._money


async def _get_run(session: AsyncSession, org_id: str, run_id: str) -> PayrollRun:
    run = await session.get(PayrollRun, run_id)
    if run is None or run.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Payroll run not found.")
    return run


async def _recompute_totals(session: AsyncSession, run: PayrollRun) -> None:
    entries = await list_entries(session, org_id=run.organization_id, run_id=run.id)
    run.total_gross = _money(sum((e.fixed + e.hourly_amount + e.class_amount + e.commission_amount + e.bonus
                                  for e in entries), Decimal("0.00")))
    run.total_deductions = _money(sum((e.deductions + e.advance_repayment for e in entries), Decimal("0.00")))
    run.total_net = _money(sum((e.net for e in entries), Decimal("0.00")))
    session.add(run)


async def create_draft(
    session: AsyncSession, *, org_id: str, data: PayrollRunCreate, actor_id: str
) -> PayrollRun:
    if data.period_end < data.period_start:
        raise HTTPException(status_code=422, detail="period_end before period_start.")
    run = PayrollRun(
        organization_id=org_id, period_start=data.period_start, period_end=data.period_end,
        status=PayrollStatus.DRAFT, created_by=actor_id,
    )
    session.add(run)
    await session.flush()
    entries = await payroll_runner.generate_entries(
        session, org_id=org_id, run_id=run.id,
        period_start=data.period_start, period_end=data.period_end,
    )
    for e in entries:
        e.net = _money(e.fixed + e.hourly_amount + e.class_amount + e.commission_amount
                       + e.bonus - e.deductions - e.advance_repayment)
        session.add(e)
    await _recompute_totals(session, run)
    await record_audit(session, action="payroll.draft_created", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="payroll_run", entity_id=run.id,
                       metadata={"entries": len(entries)})
    return run


async def list_runs(session: AsyncSession, *, org_id: str) -> list[PayrollRun]:
    return list(
        (
            await session.execute(
                select(PayrollRun).where(PayrollRun.organization_id == org_id)
                .order_by(PayrollRun.period_start.desc())
            )
        ).scalars()
    )


async def list_entries(session: AsyncSession, *, org_id: str, run_id: str) -> list[PayrollEntry]:
    return list(
        (
            await session.execute(
                select(PayrollEntry).where(
                    PayrollEntry.organization_id == org_id,
                    PayrollEntry.payroll_run_id == run_id,
                )
            )
        ).scalars()
    )


async def adjust_entry(
    session: AsyncSession, *, org_id: str, run_id: str, entry_id: str, data: EntryAdjust, actor_id: str
) -> PayrollEntry:
    run = await _get_run(session, org_id, run_id)
    if run.status != PayrollStatus.DRAFT:
        raise HTTPException(status_code=409, detail="Payroll is locked; cannot edit.")
    entry = await session.get(PayrollEntry, entry_id)
    if entry is None or entry.payroll_run_id != run_id:
        raise HTTPException(status_code=404, detail="Entry not found.")
    if not data.note.strip():
        raise HTTPException(status_code=422, detail="A note is required for manual changes.")

    old = {"bonus": entry.bonus, "deductions": entry.deductions, "payout_method": entry.payout_method.value}
    if data.bonus is not None:
        entry.bonus = data.bonus
    if data.deductions is not None:
        entry.deductions = data.deductions
    if data.payout_method is not None:
        entry.payout_method = data.payout_method
    entry.notes = data.note
    entry.net = _money(entry.fixed + entry.hourly_amount + entry.class_amount + entry.commission_amount
                       + entry.bonus - entry.deductions - entry.advance_repayment)
    session.add(entry)
    await _recompute_totals(session, run)
    await record_audit(session, action="payroll.entry_adjusted", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="payroll_entry", entity_id=entry.id,
                       old_values=old, new_values={"bonus": entry.bonus, "deductions": entry.deductions,
                                                   "payout_method": entry.payout_method.value},
                       metadata={"note": data.note})
    return entry


async def lock(session: AsyncSession, *, org_id: str, run_id: str, actor_id: str) -> PayrollRun:
    run = await _get_run(session, org_id, run_id)
    if run.status != PayrollStatus.DRAFT:
        raise HTTPException(status_code=409, detail="Only a draft can be locked.")
    run.status = PayrollStatus.LOCKED
    run.locked_at = now_utc()
    session.add(run)
    await record_audit(session, action="payroll.locked", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="payroll_run", entity_id=run.id)
    return run


async def finalize(session: AsyncSession, *, org_id: str, run_id: str, actor_id: str) -> PayrollRun:
    """Lock if needed, generate pay stubs, email trainers, mark finalized."""

    run = await _get_run(session, org_id, run_id)
    if run.status not in {PayrollStatus.DRAFT, PayrollStatus.LOCKED}:
        raise HTTPException(status_code=409, detail="Payroll already finalized.")
    if run.status == PayrollStatus.DRAFT:
        run.status = PayrollStatus.LOCKED
        run.locked_at = now_utc()

    entries = await list_entries(session, org_id=org_id, run_id=run_id)
    org = await session.get(Organization, org_id)
    my_pay = f"{settings.frontend_url.rstrip('/')}/app/my-pay"
    for entry in entries:
        staff = await session.get(OrganizationMember, entry.staff_member_id)
        user = await session.get(User, staff.user_id) if staff else None
        # Entries are immutable once finalized, so the stub is rendered on
        # demand from them rather than stored as a second copy of pay data.
        entry.pay_stub_url = f"/payroll/me/{run.id}/stub"
        session.add(entry)
        # Apply advance repayment now that the run is finalized.
        if entry.advance_repayment > 0:
            advance = await payroll_runner._outstanding_advance(
                session, org_id=org_id, staff_member_id=entry.staff_member_id
            )
            if advance is not None:
                advance.repaid_amount = _money(advance.repaid_amount + entry.advance_repayment)
                if advance.repaid_amount >= advance.amount - Decimal("0.01"):
                    advance.status = AdvanceStatus.REPAID
                session.add(advance)
        if user is not None:
            # Pay figures stay out of email; staff sign in to read and download the stub.
            message = emails.pay_stub_ready(gym=org.name if org else "your gym", link=my_pay,
                                            period=f"{run.period_start} to {run.period_end}")
            await send_email(user.email, message.subject, message.text, html_body=message.html)

    run.status = PayrollStatus.FINALIZED
    run.finalized_at = now_utc()
    session.add(run)
    await record_audit(session, action="payroll.finalized", organization_id=org_id, actor_user_id=actor_id,
                       entity_type="payroll_run", entity_id=run.id,
                       metadata={"total_net": run.total_net})
    return run


async def mark_paid(session: AsyncSession, *, org_id: str, run_id: str, actor_id: str) -> PayrollRun:
    raise HTTPException(status_code=409, detail="Record and reconcile each staff payout before the run can be marked paid.")


async def reconcile_entry(
    session: AsyncSession, *, org_id: str, run_id: str, entry_id: str,
    actor_id: str, data: PayoutReconcile,
) -> PayrollRun:
    run = (await session.execute(select(PayrollRun).where(
        PayrollRun.id == run_id, PayrollRun.organization_id == org_id,
    ).with_for_update())).scalar_one_or_none()
    if run is None:
        raise HTTPException(status_code=404, detail="Payroll run not found.")
    if run.status not in {PayrollStatus.FINALIZED, PayrollStatus.PAID}:
        raise HTTPException(status_code=409, detail="Finalize payroll before reconciling payouts.")
    entry = (await session.execute(select(PayrollEntry).where(
        PayrollEntry.id == entry_id,
        PayrollEntry.payroll_run_id == run.id,
        PayrollEntry.organization_id == org_id,
    ).with_for_update())).scalar_one_or_none()
    if entry is None:
        raise HTTPException(status_code=404, detail="Payroll entry not found.")
    if entry.paid_at is not None:
        if entry.payout_reference == data.payout_reference and entry.paid_amount == data.paid_amount:
            return run
        raise HTTPException(status_code=409, detail="This staff payout has already been reconciled.")
    if data.paid_amount != entry.net:
        raise HTTPException(status_code=409, detail=f"Payout amount must match net pay ({entry.net:.2f}).")

    entry.paid_at = now_utc()
    entry.paid_amount = data.paid_amount
    entry.payout_reference = data.payout_reference
    session.add(entry)
    await session.flush()
    entries = list((await session.execute(select(PayrollEntry).where(
        PayrollEntry.payroll_run_id == run.id,
        PayrollEntry.organization_id == org_id,
    ).with_for_update())).scalars())
    if not entries:
        raise HTTPException(status_code=409, detail="Payroll run has no staff payouts to reconcile.")
    if all(item.paid_at is not None for item in entries):
        run.status = PayrollStatus.PAID
        run.paid_at = now_utc()
        session.add(run)
    await record_audit(session, action="payroll.payout_reconciled", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="payroll_entry", entity_id=entry.id,
                       new_values={"paid_amount": entry.paid_amount, "payout_reference": entry.payout_reference})
    return run


# ----------------------------------------------------------------- advances
async def request_advance(
    session: AsyncSession, *, org_id: str, user_id: str, data: AdvanceRequest
) -> PayAdvance:
    member = (
        await session.execute(
            select(OrganizationMember).where(
                OrganizationMember.organization_id == org_id,
                OrganizationMember.user_id == user_id,
            )
        )
    ).scalar_one_or_none()
    if member is None:
        raise HTTPException(status_code=404, detail="Membership not found.")
    if member.role == Role.MEMBER or member.banned:
        raise HTTPException(status_code=403, detail="Only active staff can request a pay advance.")
    if data.amount <= 0 or data.repayment_per_period <= 0:
        raise HTTPException(status_code=422, detail="Amount and repayment must be positive.")
    if data.repayment_per_period > data.amount:
        raise HTTPException(status_code=422, detail="Repayment per pay period cannot exceed the advance.")
    waiting = (await session.execute(select(PayAdvance.id).where(
        PayAdvance.organization_id == org_id, PayAdvance.staff_member_id == member.id,
        PayAdvance.status == AdvanceStatus.REQUESTED,
    ))).first()
    if waiting is not None:
        raise HTTPException(status_code=409, detail="You already have an advance request waiting for review.")
    advance = PayAdvance(
        organization_id=org_id, staff_member_id=member.id, amount=data.amount,
        status=AdvanceStatus.REQUESTED, repayment_per_period=data.repayment_per_period, note=data.reason,
    )
    session.add(advance)
    await session.flush()
    await record_audit(session, action="advance.requested", organization_id=org_id, actor_user_id=user_id,
                       entity_type="pay_advance", entity_id=advance.id)
    # Tell the owners/managers there's a request waiting on them.
    from app.core.constants import NotificationKind
    from app.services.notifications_service import notify_org_owners

    user = await session.get(User, user_id)
    name = member.display_name or (user.full_name if user else None) or "A staff member"
    org = await session.get(Organization, org_id)
    currency = (org.default_currency if org else "USD").upper()
    await notify_org_owners(
        session, org_id=org_id, category=NotificationKind.SYSTEM,
        title="Pay advance requested",
        body=f"{name} asked for a {currency} {data.amount:,.2f} advance"
             f"{f' ({data.reason})' if data.reason else ''}. Review it in Payroll.",
        data={"advance_id": advance.id, "member_id": member.id},
    )
    return advance


async def decide_advance(
    session: AsyncSession, *, org_id: str, advance_id: str, approve: bool,
    repayment_per_period: Decimal | None, actor_id: str,
) -> PayAdvance:
    advance = await session.get(PayAdvance, advance_id)
    if advance is None or advance.organization_id != org_id:
        raise HTTPException(status_code=404, detail="Advance not found.")
    if advance.status != AdvanceStatus.REQUESTED:
        raise HTTPException(status_code=409, detail="Advance already decided.")
    if approve:
        if repayment_per_period is not None:
            if repayment_per_period > advance.amount:
                raise HTTPException(status_code=422, detail="Repayment per pay period cannot exceed the advance.")
            advance.repayment_per_period = repayment_per_period
        advance.status = AdvanceStatus.APPROVED
        advance.approved_by = actor_id
    else:
        advance.status = AdvanceStatus.REJECTED
    session.add(advance)
    await record_audit(session, action=f"advance.{'approved' if approve else 'rejected'}",
                       organization_id=org_id, actor_user_id=actor_id,
                       entity_type="pay_advance", entity_id=advance.id)
    # Let the staff member know the outcome.
    from app.core.constants import NotificationKind
    from app.services.notifications_service import create_notification

    staff = await session.get(OrganizationMember, advance.staff_member_id)
    if staff is not None:
        await create_notification(
            session, org_id=org_id, recipient_user_id=staff.user_id, category=NotificationKind.SYSTEM,
            title="Pay advance approved" if approve else "Pay advance declined",
            body=(f"Your advance of {advance.amount:,.2f} was approved. "
                  f"{advance.repayment_per_period:,.2f} comes off each payslip until it's repaid."
                  if approve else f"Your advance request of {advance.amount:,.2f} was declined."),
            data={"advance_id": advance.id},
        )
    return advance


async def list_advances(session: AsyncSession, *, org_id: str) -> list[PayAdvance]:
    return list(
        (
            await session.execute(
                select(PayAdvance).where(PayAdvance.organization_id == org_id)
                .order_by(PayAdvance.created_at.desc())
            )
        ).scalars()
    )


async def list_my_advances(session: AsyncSession, *, org_id: str, user_id: str) -> list[PayAdvance]:
    member_id = (await session.execute(select(OrganizationMember.id).where(
        OrganizationMember.organization_id == org_id, OrganizationMember.user_id == user_id,
    ))).scalar_one_or_none()
    if member_id is None:
        return []
    return list((await session.execute(select(PayAdvance).where(
        PayAdvance.organization_id == org_id, PayAdvance.staff_member_id == member_id,
    ).order_by(PayAdvance.created_at.desc()))).scalars())


async def staff_names(session: AsyncSession, *, org_id: str, member_ids: set[str]) -> dict[str, str]:
    if not member_ids:
        return {}
    rows = (await session.execute(
        select(OrganizationMember.id, OrganizationMember.display_name, User.full_name, User.email)
        .join(User, User.id == OrganizationMember.user_id)
        .where(OrganizationMember.organization_id == org_id, OrganizationMember.id.in_(member_ids))
    )).all()
    return {mid: display or full or email for mid, display, full, email in rows}


# ---------------------------------------------------------------- pay stubs
_METHOD_LABEL = {PayoutMethod.BANK_TRANSFER: "Bank transfer", PayoutMethod.CASH: "Cash",
                 PayoutMethod.MOBILE_WALLET: "Mobile wallet"}


async def pay_stub(session: AsyncSession, *, org_id: str, run: PayrollRun, entry: PayrollEntry) -> tuple[bytes, str]:
    """Render the stub for one finalized entry. Returns (pdf_bytes, filename)."""

    if run.status not in {PayrollStatus.FINALIZED, PayrollStatus.PAID}:
        raise HTTPException(status_code=409, detail="Pay stubs are available after payroll is finalized.")
    org = await session.get(Organization, org_id)
    staff = await session.get(OrganizationMember, entry.staff_member_id)
    user = await session.get(User, staff.user_id) if staff else None
    name = (staff.display_name if staff else None) or (user.full_name or user.email if user else "Staff member")
    earnings = [
        ("Fixed pay", "", float(entry.fixed)),
        ("Hourly pay", f"{entry.hours_worked:g} h", float(entry.hourly_amount)),
        ("Class pay", f"{entry.classes_taught} classes", float(entry.class_amount)),
        ("Commission", "", float(entry.commission_amount)),
        ("Bonus", "", float(entry.bonus)),
    ]
    earnings = [row for row in earnings if row[2] or row[1] not in {"", "0 h", "0 classes"}] or earnings[:1]
    deductions = [(label, float(amount)) for label, amount in (
        ("Deductions", entry.deductions), ("Advance repayment", entry.advance_repayment)) if amount]
    gross = entry.fixed + entry.hourly_amount + entry.class_amount + entry.commission_amount + entry.bonus
    if entry.paid_at:
        status = "Paid"
        method = f"{_METHOD_LABEL[entry.payout_method]} · ref {entry.payout_reference}"
    else:
        status = "Awaiting payout"
        method = _METHOD_LABEL[entry.payout_method]
    pdf = render_pay_stub_pdf(
        gym_name=org.name if org else "Gym", gym_address=org.address if org else None,
        staff_name=name, staff_email=user.email if user else None,
        period=f"{run.period_start.isoformat()} to {run.period_end.isoformat()}",
        stub_no=entry.id[:8].upper(), currency=(org.default_currency if org else "USD"),
        earnings=earnings, deductions=deductions, gross=float(gross),
        total_deductions=float(entry.deductions + entry.advance_repayment), net=float(entry.net),
        payout_method=method, payout_status=status,
    )
    return pdf, f"pay-stub-{run.period_start.isoformat()}-{run.period_end.isoformat()}.pdf"


# ------------------------------------------------------------ bank accounts
async def _staff_member(session: AsyncSession, org_id: str, member_id: str) -> OrganizationMember:
    member = await session.get(OrganizationMember, member_id)
    if member is None or member.organization_id != org_id or member.role in {Role.MEMBER, Role.OWNER}:
        raise HTTPException(status_code=404, detail="Staff member not found.")
    return member


async def list_bank_accounts(session: AsyncSession, *, org_id: str) -> list[StaffBankAccount]:
    return list((await session.execute(select(StaffBankAccount).where(
        StaffBankAccount.organization_id == org_id))).scalars())


async def set_bank_account(session: AsyncSession, *, org_id: str, member_id: str,
                           data: StaffBankAccountIn, actor_id: str) -> StaffBankAccount:
    await _staff_member(session, org_id, member_id)
    account = (await session.execute(select(StaffBankAccount).where(
        StaffBankAccount.organization_id == org_id, StaffBankAccount.staff_member_id == member_id,
    ))).scalar_one_or_none()
    created = account is None
    if account is None:
        account = StaffBankAccount(organization_id=org_id, staff_member_id=member_id,
                                   account_holder="", bank_name="", account_last4="", encrypted_details="")
    account.account_holder = data.account_holder
    account.bank_name = data.bank_name
    account.account_last4 = data.account_number[-4:]
    account.encrypted_details = encrypt_bank_details(
        {"account_number": data.account_number, "routing_code": data.routing_code})
    account.updated_by = actor_id
    account.updated_at = now_utc()
    session.add(account)
    await session.flush()
    # Only the masked digits reach the audit log.
    await record_audit(session, action="payroll.bank_account_added" if created else "payroll.bank_account_changed",
                       organization_id=org_id, actor_user_id=actor_id, entity_type="member",
                       entity_id=member_id, metadata={"account_last4": account.account_last4})
    return account


async def delete_bank_account(session: AsyncSession, *, org_id: str, member_id: str, actor_id: str) -> None:
    account = (await session.execute(select(StaffBankAccount).where(
        StaffBankAccount.organization_id == org_id, StaffBankAccount.staff_member_id == member_id,
    ))).scalar_one_or_none()
    if account is None:
        raise HTTPException(status_code=404, detail="No bank account on file.")
    await session.delete(account)
    await record_audit(session, action="payroll.bank_account_removed", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="member", entity_id=member_id)


# ---------------------------------------------------------- bank export file
BANK_EXPORT_HEADER = ["Payee name", "Account holder", "Bank", "Account number / IBAN", "Routing / SWIFT",
                      "Amount", "Currency", "Payment reference", "Email", "Status"]


async def bank_export_rows(session: AsyncSession, *, org_id: str, run_id: str,
                           actor_id: str) -> tuple[list[list[str]], str]:
    """Unpaid bank-transfer payouts of a finalized run, for the bank's bulk upload.

    Every export decrypts account numbers, so it is audited with its counts.
    Staff without saved bank details are still listed and flagged so no
    payout silently drops out of the file.
    """

    run = await _get_run(session, org_id, run_id)
    if run.status != PayrollStatus.FINALIZED:
        raise HTTPException(status_code=409, detail="Export the bank file after finalizing and before all payouts are recorded.")
    org = await session.get(Organization, org_id)
    currency = org.default_currency if org else "USD"
    entries = [e for e in await list_entries(session, org_id=org_id, run_id=run_id)
               if e.payout_method == PayoutMethod.BANK_TRANSFER and e.paid_at is None and e.net > 0]
    accounts = {a.staff_member_id: a for a in await list_bank_accounts(session, org_id=org_id)}
    names = await staff_names(session, org_id=org_id, member_ids={e.staff_member_id for e in entries})
    emails = dict((await session.execute(
        select(OrganizationMember.id, User.email).join(User, User.id == OrganizationMember.user_id)
        .where(OrganizationMember.organization_id == org_id,
               OrganizationMember.id.in_({e.staff_member_id for e in entries} or {""}))
    )).all())
    reference = f"PAY {run.period_start:%Y%m%d}-{run.period_end:%Y%m%d}"
    rows, missing = [], 0
    for entry in sorted(entries, key=lambda e: names.get(e.staff_member_id, "").casefold()):
        account = accounts.get(entry.staff_member_id)
        details = decrypt_bank_details(account.encrypted_details) if account else {}
        if account is None:
            missing += 1
        rows.append([
            names.get(entry.staff_member_id, "Staff member"),
            account.account_holder if account else "", account.bank_name if account else "",
            details.get("account_number") or "", details.get("routing_code") or "",
            format(entry.net, ".2f"), currency, reference, emails.get(entry.staff_member_id, ""),
            "Ready" if account else "Missing bank details",
        ])
    await record_audit(session, action="payroll.bank_file_exported", organization_id=org_id,
                       actor_user_id=actor_id, entity_type="payroll_run", entity_id=run.id,
                       metadata={"payouts": len(rows), "missing_bank_details": missing})
    return rows, f"payroll-bank-transfers-{run.period_start.isoformat()}-{run.period_end.isoformat()}.csv"
