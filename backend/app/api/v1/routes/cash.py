"""Cash payment logging & reconciliation API routes (Section 11)."""

from __future__ import annotations

import json

from fastapi import APIRouter, Depends, File, Header, Request, UploadFile
from fastapi.responses import Response
from sqlalchemy.ext.asyncio import AsyncSession
from sqlmodel import select
from sqlalchemy import or_

from app.api.deps import get_client_ip, get_session, require_capability, require_writable_org
from app.core.permissions import Capability
from app.core.tenancy import IDEMPOTENCY_HEADER, TenantContext
from app.core.constants import PaymentMethod, ReceiptStatus, Role
from app.core.security import now_utc
from app.models.receipt import ReceiptUpload
from app.models.membership import OrganizationMember
from app.models.payment import Payment
from app.models.plan import MembershipPlan
from app.models.user import User
from app.schemas.cash import (
    CashMemberOut,
    CashHistoryOut,
    CashPaymentLog,
    CashQuoteRequest,
    CashPaymentOut,
    ReconciliationOut,
    ReconciliationRequest,
)
from app.services import cash_service as cash
from app.services import idempotency_service
from app.services.pricing_service import quote_member_payment
from app.services.audit_service import record_audit
from app.schemas.promotions import PriceQuoteOut
from fastapi import HTTPException

router = APIRouter()


@router.get("/history", response_model=list[CashHistoryOut])
async def cash_history(
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    """Recent offline payments for the staff member's current organization."""
    rows = await session.execute(
        select(Payment, User.full_name, MembershipPlan.name)
        .outerjoin(OrganizationMember, Payment.member_id == OrganizationMember.id)
        .outerjoin(User, OrganizationMember.user_id == User.id)
        .outerjoin(MembershipPlan, Payment.plan_id == MembershipPlan.id)
        .where(
            Payment.organization_id == ctx.org_id,
            Payment.logged_by.is_not(None),
            Payment.method.in_([PaymentMethod.CASH, PaymentMethod.BANK_TRANSFER, PaymentMethod.MOBILE_WALLET]),
        )
        .order_by(Payment.created_at.desc())
        .limit(200)
    )
    return [CashHistoryOut(
        id=payment.id, member_name=member_name, plan_name=plan_name,
        amount=payment.amount, currency=payment.currency, method=payment.method.value,
        status=payment.status.value, paid_at=payment.paid_at,
        payer_shares=payment.payer_contributions,
    ) for payment, member_name, plan_name in rows]


def _cash_member(m, u) -> CashMemberOut:
    return CashMemberOut(
        member_id=m.id, full_name=u.full_name, email=u.email,
        member_status=m.member_status.value, role=m.role.value,
    )


@router.get("/members", response_model=list[CashMemberOut])
async def search_cash_members(
    q: str | None = None,
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    if ctx.role == Role.FRONT_DESK and len((q or "").strip()) < 2:
        return []
    rows = await cash.search_members(
        session, org_id=ctx.org_id, q=q,
        role=Role.MEMBER if ctx.role == Role.FRONT_DESK else None,
    )
    return [_cash_member(m, u) for m, u in rows]


@router.post("/log", response_model=CashPaymentOut, status_code=201, dependencies=[Depends(require_writable_org)])
async def log_cash_payment(
    data: CashPaymentLog,
    idempotency_key: str = Header(default="", alias=IDEMPOTENCY_HEADER),
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    claim = await idempotency_service.claim(
        session,
        key=idempotency_key,
        endpoint="cash.log",
        body=data.model_dump(mode="json"),
        organization_id=ctx.org_id,
        user_id=ctx.user_id,
    )
    if not claim.claimed:
        return CashPaymentOut.model_validate(json.loads(claim.cached_response or "{}"))
    payment, member, pdf_url = await cash.log_cash_payment(
        session, org_id=ctx.org_id, data=data, staff_user_id=ctx.user_id
    )
    output = CashPaymentOut(
        payment_id=payment.id, member_id=member.id, amount=payment.amount,
        method=payment.method.value, member_status=member.member_status.value,
        receipt_pdf_url=pdf_url,
    )
    await idempotency_service.complete(
        session, claim.record, code=201, body=output.model_dump_json()
    )
    return output


@router.get("/members/{member_id}/family-payers", response_model=list[CashMemberOut])
async def family_payers(
    member_id: str,
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    member = await session.get(OrganizationMember, member_id)
    if member is None or member.organization_id != ctx.org_id:
        raise HTTPException(status_code=404, detail="Member not found.")
    if member.family_owner_member_id:
        return []
    rows = (await session.execute(
        select(OrganizationMember, User).join(User, User.id == OrganizationMember.user_id).where(
            OrganizationMember.organization_id == ctx.org_id,
            OrganizationMember.role == Role.MEMBER,
            OrganizationMember.banned.is_(False),
            or_(OrganizationMember.id == member.id, OrganizationMember.family_owner_member_id == member.id),
        ).order_by(OrganizationMember.created_at)
    )).all()
    return [_cash_member(payer, user) for payer, user in rows]


@router.post("/quote", response_model=PriceQuoteOut)
async def cash_quote(
    data: CashQuoteRequest,
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    member = await session.get(OrganizationMember, data.member_id)
    plan = await session.get(MembershipPlan, data.plan_id)
    if member is None or member.organization_id != ctx.org_id:
        raise HTTPException(status_code=404, detail="Member not found.")
    if plan is None or plan.organization_id != ctx.org_id:
        raise HTTPException(status_code=404, detail="Plan not found.")
    return await quote_member_payment(session, org_id=ctx.org_id, member_id=member.id,
                                      plan=plan, promo_code=data.promo_code)


@router.get("/payments/{payment_id}/receipt")
async def cash_payment_receipt(
    payment_id: str,
    request: Request,
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    """Download the proof-of-payment receipt for an offline payment."""
    pdf_bytes, filename = await cash.render_receipt(
        session, org_id=ctx.org_id, payment_id=payment_id
    )
    await record_audit(
        session, action="cash.payment_receipt_viewed", organization_id=ctx.org_id,
        actor_user_id=ctx.user_id, entity_type="payment", entity_id=payment_id,
        ip_address=get_client_ip(request), user_agent=request.headers.get("user-agent"),
    )
    return Response(
        content=pdf_bytes,
        media_type="application/pdf",
        headers={"Content-Disposition": f'attachment; filename="{filename}"'},
    )


@router.post("/reconcile", response_model=ReconciliationOut, status_code=201, dependencies=[Depends(require_writable_org)])
async def reconcile(
    data: ReconciliationRequest,
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    rec, alert = await cash.reconcile(
        session, org_id=ctx.org_id, business_date=data.business_date,
        counted_total=data.counted_total, opening_float=data.opening_float,
        performed_by=ctx.user_id, notes=data.notes, currency=data.currency,
    )
    return ReconciliationOut(
        id=rec.id, business_date=rec.business_date, currency=rec.currency, opening_float=rec.opening_float,
        system_total=rec.system_total,
        counted_total=rec.counted_total, discrepancy=rec.discrepancy,
        performed_by=rec.performed_by, alert_triggered=alert,
    )


_EVIDENCE_MAX = 5 * 1024 * 1024
_EVIDENCE_TYPES = (
    (b"\x89PNG\r\n\x1a\n", "image/png"),
    (b"\xff\xd8\xff", "image/jpeg"),
    (b"%PDF-", "application/pdf"),
)


def _evidence_media_type(data: bytes) -> str | None:
    """Trusted type from the file's own signature, never from its name or header."""

    if data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return "image/webp"
    for magic, media in _EVIDENCE_TYPES:
        if data.startswith(magic):
            return media
    return None


@router.post("/payments/{payment_id}/evidence", status_code=201, dependencies=[Depends(require_writable_org)])
async def attach_cash_evidence(
    payment_id: str,
    request: Request,
    file: UploadFile = File(...),
    ctx: TenantContext = Depends(require_capability(Capability.LOG_CASH_PAYMENT)),
    session: AsyncSession = Depends(get_session),
):
    """Attach a photo or PDF of the receipt to an offline payment just logged.

    Stored like a reviewed receipt, so it appears in the payment's evidence
    export. One attachment per payment; card payments keep Stripe's records.
    """

    payment = await session.get(Payment, payment_id, with_for_update=True, populate_existing=True)
    if payment is None or payment.organization_id != ctx.org_id:
        raise HTTPException(status_code=404, detail="Payment not found.")
    if payment.method == PaymentMethod.CARD:
        raise HTTPException(status_code=409, detail="Card payments carry Stripe's own records.")
    if payment.member_id is None:
        raise HTTPException(status_code=409, detail="Evidence can only be attached to a member's payment.")
    if payment.receipt_id is not None:
        raise HTTPException(status_code=409, detail="This payment already has evidence attached.")

    data = await file.read(_EVIDENCE_MAX + 1)
    if not data:
        raise HTTPException(status_code=422, detail="Choose a file to attach.")
    if len(data) > _EVIDENCE_MAX:
        raise HTTPException(status_code=413, detail="Evidence must be 5MB or smaller.")
    media_type = _evidence_media_type(data)
    if media_type is None:
        raise HTTPException(status_code=415, detail="Attach a PNG, JPEG, WebP or PDF file.")

    receipt = ReceiptUpload(
        organization_id=ctx.org_id,
        member_id=payment.member_id,
        plan_id=payment.plan_id,
        image_data=data,
        image_media_type=media_type,
        extracted_amount=float(payment.amount),
        extracted_method=payment.method.value,
        status=ReceiptStatus.APPROVED,
        reviewed_by=ctx.user_id,
        review_action="staff_attached",
        reviewed_at=now_utc(),
        payment_id=payment.id,
    )
    session.add(receipt)
    await session.flush()
    payment.receipt_id = receipt.id
    session.add(payment)
    await record_audit(
        session, action="payment.evidence_attached", organization_id=ctx.org_id,
        actor_user_id=ctx.user_id, entity_type="payment", entity_id=payment.id,
        ip_address=get_client_ip(request), metadata={"media_type": media_type, "bytes": len(data)},
    )
    return {"payment_id": payment.id, "receipt_id": receipt.id}
