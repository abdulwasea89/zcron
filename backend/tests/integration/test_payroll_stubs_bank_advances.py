"""Pay stub PDFs, encrypted staff bank accounts, the bank-transfer file, and advances."""

from __future__ import annotations

import csv
import io
from datetime import date
from decimal import Decimal

import pytest
from sqlmodel import select

from app.core.constants import PayoutMethod, PayrollStatus
from app.integrations.email import outbox
from app.models.audit_log import AuditLog
from app.models.payroll import PayrollEntry, PayrollRun, StaffBankAccount
from tests.helpers import provision_org
from tests.integration.test_attendance import _provision_front_desk


async def _gym(client, monkeypatch, email="pay-owner@example.com"):
    from app.services import organizations_service

    monkeypatch.setattr(organizations_service.platform_stripe, "live", False)
    org_code, headers, org_id = await provision_org(client, email=email, name="Pay Gym")
    return org_code, headers, org_id


async def _staff(client, headers, org_code, email):
    staff_headers = await _provision_front_desk(client, headers, org_code, email=email)
    member_id = (await client.get("/api/v1/auth/me", headers=staff_headers)).json()["member_id"]
    return staff_headers, member_id


async def _run(db, org_id, entries, status=PayrollStatus.FINALIZED):
    run = PayrollRun(organization_id=org_id, period_start=date(2026, 10, 1), period_end=date(2026, 10, 31),
                     status=status)
    db.add(run)
    await db.flush()
    rows = [PayrollEntry(organization_id=org_id, payroll_run_id=run.id, **values) for values in entries]
    db.add_all(rows)
    await db.commit()
    return run, rows


@pytest.mark.asyncio
async def test_pay_stub_downloads_are_scoped_and_render_the_entry(client, db, monkeypatch):
    org_code, headers, org_id = await _gym(client, monkeypatch)
    dana, dana_id = await _staff(client, headers, org_code, "dana@pay.com")
    sam, _sam_id = await _staff(client, headers, org_code, "sam@pay.com")
    run, (entry,) = await _run(db, org_id, [dict(
        staff_member_id=dana_id, fixed=Decimal("1500.00"), hourly_amount=Decimal("250.00"), hours_worked=10,
        class_amount=Decimal("90.00"), classes_taught=3, deductions=Decimal("40.00"),
        advance_repayment=Decimal("100.00"), net=Decimal("1700.00"))])

    mine = await client.get(f"/api/v1/payroll/me/{run.id}/stub", headers=dana)
    assert mine.status_code == 200, mine.text
    assert mine.headers["content-type"] == "application/pdf"
    assert mine.content.startswith(b"%PDF")
    assert b"PAY STUB" in mine.content and b"1700.00" in mine.content and b"Advance repayment" in mine.content
    assert b"Awaiting payout" in mine.content.replace(b"AWAITING PAYOUT", b"Awaiting payout")

    # Another staff member cannot read Dana's stub, and owners use the audited route.
    assert (await client.get(f"/api/v1/payroll/me/{run.id}/stub", headers=sam)).status_code == 404
    owner = await client.get(f"/api/v1/payroll/runs/{run.id}/entries/{entry.id}/stub", headers=headers)
    assert owner.status_code == 200
    assert (await db.execute(select(AuditLog).where(AuditLog.action == "payroll.stub_downloaded"))).scalars().first()
    assert (await client.get(f"/api/v1/payroll/runs/{run.id}/entries/{entry.id}/stub", headers=dana)).status_code == 403

    _code, other, _org = await provision_org(client, email="other-pay@example.com", name="Other")
    assert (await client.get(f"/api/v1/payroll/runs/{run.id}/entries/{entry.id}/stub", headers=other)).status_code == 404

    draft, (draft_entry,) = await _run(db, org_id, [dict(staff_member_id=dana_id, net=Decimal("10.00"))],
                                       status=PayrollStatus.DRAFT)
    blocked = await client.get(f"/api/v1/payroll/runs/{draft.id}/entries/{draft_entry.id}/stub", headers=headers)
    assert blocked.status_code == 409


@pytest.mark.asyncio
async def test_finalize_links_stub_and_keeps_pay_out_of_email(client, db, monkeypatch):
    org_code, headers, org_id = await _gym(client, monkeypatch)
    _dana, dana_id = await _staff(client, headers, org_code, "final@pay.com")
    run, (entry,) = await _run(db, org_id, [dict(staff_member_id=dana_id, fixed=Decimal("1234.56"),
                                                 net=Decimal("1234.56"))], status=PayrollStatus.LOCKED)
    outbox.clear()
    r = await client.post(f"/api/v1/payroll/runs/{run.id}/finalize", headers=headers)
    assert r.status_code == 200, r.text
    assert r.json()["entries"][0]["pay_stub_url"] == f"/payroll/me/{run.id}/stub"
    mail = next(m for m in outbox if m.to == "final@pay.com")
    assert "/app/my-pay" in mail.body and "1234.56" not in mail.body


@pytest.mark.asyncio
async def test_bank_accounts_are_encrypted_masked_and_owner_only(client, db, monkeypatch):
    org_code, headers, org_id = await _gym(client, monkeypatch)
    desk, desk_id = await _staff(client, headers, org_code, "bank@pay.com")
    owner_member = (await client.get("/api/v1/auth/me", headers=headers)).json()["member_id"]
    body = {"account_holder": "Dana  Desk", "bank_name": "First Bank", "account_number": "GB29 NWBK 6016 1331 9268 19",
            "routing_code": "nwbkgb2l"}

    r = await client.put(f"/api/v1/payroll/bank-accounts/{desk_id}", headers=headers, json=body)
    assert r.status_code == 200, r.text
    assert r.json()["account_last4"] == "6819" and r.json()["account_holder"] == "Dana Desk"
    assert "GB29" not in r.text
    stored = (await db.execute(select(StaffBankAccount).where(StaffBankAccount.staff_member_id == desk_id))).scalar_one()
    assert "GB29NWBK" not in stored.encrypted_details and stored.encrypted_details.startswith("enc:v1:")
    audit = (await db.execute(select(AuditLog).where(AuditLog.action == "payroll.bank_account_added"))).scalar_one()
    assert "GB29" not in (audit.metadata_json or "")

    listed = await client.get("/api/v1/payroll/bank-accounts", headers=headers)
    assert [a["account_last4"] for a in listed.json()] == ["6819"] and "GB29" not in listed.text
    assert (await client.get("/api/v1/payroll/bank-accounts", headers=desk)).status_code == 403
    assert (await client.put(f"/api/v1/payroll/bank-accounts/{desk_id}", headers=desk, json=body)).status_code == 403
    assert (await client.put(f"/api/v1/payroll/bank-accounts/{owner_member}", headers=headers, json=body)).status_code == 404
    bad = {**body, "account_number": "12;DROP"}
    assert (await client.put(f"/api/v1/payroll/bank-accounts/{desk_id}", headers=headers, json=bad)).status_code == 422

    assert (await client.delete(f"/api/v1/payroll/bank-accounts/{desk_id}", headers=headers)).status_code == 200
    assert (await client.get("/api/v1/payroll/bank-accounts", headers=headers)).json() == []


@pytest.mark.asyncio
async def test_bank_file_lists_unpaid_transfers_with_details_and_flags_gaps(client, db, monkeypatch):
    org_code, headers, org_id = await _gym(client, monkeypatch)
    _a, a_id = await _staff(client, headers, org_code, "alpha@pay.com")
    _b, b_id = await _staff(client, headers, org_code, "beta@pay.com")
    _c, c_id = await _staff(client, headers, org_code, "cash@pay.com")
    await client.put(f"/api/v1/payroll/bank-accounts/{a_id}", headers=headers, json={
        "account_holder": "=HYPERLINK(\"x\")", "bank_name": "First Bank", "account_number": "12345678",
        "routing_code": "021000021"})
    run, _rows = await _run(db, org_id, [
        dict(staff_member_id=a_id, net=Decimal("500.00")),
        dict(staff_member_id=b_id, net=Decimal("300.00")),
        dict(staff_member_id=c_id, net=Decimal("200.00"), payout_method=PayoutMethod.CASH),
    ])

    r = await client.get(f"/api/v1/payroll/runs/{run.id}/bank-transfers.csv", headers=headers)
    assert r.status_code == 200, r.text
    assert r.headers["content-type"].startswith("text/csv")
    rows = list(csv.reader(io.StringIO(r.text)))
    assert rows[0][:6] == ["Payee name", "Account holder", "Bank", "Account number / IBAN", "Routing / SWIFT", "Amount"]
    by_amount = {row[5]: row for row in rows[1:]}
    assert set(by_amount) == {"500.00", "300.00"}  # the cash payout is not in the bank file
    assert by_amount["500.00"][3] == "12345678" and by_amount["500.00"][4] == "021000021"
    assert by_amount["500.00"][1].startswith("'=")  # spreadsheet formula neutralized
    assert by_amount["500.00"][7] == "PAY 20261001-20261031" and by_amount["500.00"][9] == "Ready"
    assert by_amount["300.00"][3] == "" and by_amount["300.00"][9] == "Missing bank details"
    audit = (await db.execute(select(AuditLog).where(AuditLog.action == "payroll.bank_file_exported"))).scalar_one()
    assert "12345678" not in (audit.metadata_json or "")

    draft, _ = await _run(db, org_id, [dict(staff_member_id=a_id, net=Decimal("1.00"))], status=PayrollStatus.DRAFT)
    assert (await client.get(f"/api/v1/payroll/runs/{draft.id}/bank-transfers.csv", headers=headers)).status_code == 409


@pytest.mark.asyncio
async def test_advance_request_review_and_staff_view(client, monkeypatch):
    org_code, headers, _org_id = await _gym(client, monkeypatch)
    desk, desk_id = await _staff(client, headers, org_code, "advance@pay.com")
    payload = {"amount": "300.00", "repayment_per_period": "100.00", "reason": "Car repair"}

    first = await client.post("/api/v1/payroll/advances", headers={**desk, "Idempotency-Key": "adv-1"}, json=payload)
    again = await client.post("/api/v1/payroll/advances", headers={**desk, "Idempotency-Key": "adv-1"}, json=payload)
    assert first.status_code == again.status_code == 201, first.text
    assert first.json()["id"] == again.json()["id"]
    too_fast = {**payload, "repayment_per_period": "400.00"}
    assert (await client.post("/api/v1/payroll/advances", headers={**desk, "Idempotency-Key": "adv-2"},
                              json=too_fast)).status_code == 422
    assert (await client.post("/api/v1/payroll/advances", headers=desk, json=payload)).status_code == 400
    second = await client.post("/api/v1/payroll/advances", headers={**desk, "Idempotency-Key": "adv-3"}, json=payload)
    assert second.status_code == 409  # one request waiting for review at a time

    queue = (await client.get("/api/v1/payroll/advances", headers=headers)).json()
    assert len(queue) == 1
    assert queue[0]["staff_name"] == "Dana Desk" and queue[0]["reason"] == "Car repair"
    assert queue[0]["remaining"] == 300.0 and queue[0]["staff_member_id"] == desk_id
    assert (await client.get("/api/v1/payroll/advances", headers=desk)).status_code == 403
    owner_alerts = (await client.get("/api/v1/notifications", headers=headers)).json()
    assert any(n["title"] == "Pay advance requested" and "Dana Desk" in n["body"] for n in owner_alerts)

    advance_id = queue[0]["id"]
    over = await client.post(f"/api/v1/payroll/advances/{advance_id}/decide", headers=headers,
                             json={"approve": True, "repayment_per_period": "301.00"})
    assert over.status_code == 422
    ok = await client.post(f"/api/v1/payroll/advances/{advance_id}/decide", headers=headers,
                           json={"approve": True, "repayment_per_period": "150.00"})
    assert ok.status_code == 200 and ok.json()["status"] == "approved" and ok.json()["repayment_per_period"] == 150.0
    assert (await client.post(f"/api/v1/payroll/advances/{advance_id}/decide", headers=headers,
                              json={"approve": False})).status_code == 409

    mine = (await client.get("/api/v1/payroll/advances/me", headers=desk)).json()
    assert [(a["status"], a["repayment_per_period"]) for a in mine] == [("approved", 150.0)]
    desk_alerts = (await client.get("/api/v1/notifications", headers=desk)).json()
    assert any(n["title"] == "Pay advance approved" for n in desk_alerts)
