"""Member activity timeline, staff notes, and importing current memberships.

The timeline is the web member profile's single history view; the importer
brings over memberships a gym's previous system already sold, so migrated
members activate without paying twice.
"""

from __future__ import annotations

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal

import pytest
from sqlmodel import select

from app.core.constants import MemberStatus, SubscriptionStatus
from app.models.class_session import ClassBooking, ClassSession
from app.models.freeze_request import MembershipFreezeRequest
from app.models.gym_form import GymForm, GymFormAcceptance
from app.models.gym_invoice import GymInvoice
from app.models.membership import OrganizationMember
from app.models.payment import Payment
from app.models.payment_refund import PaymentRefund
from app.models.receipt import ReceiptUpload
from app.models.staff import Task
from app.models.subscription import Subscription
from app.models.user import User
from tests.helpers import latest_token_for
from tests.integration.test_attendance import _provision_front_desk
from tests.integration.test_member_detail import _member_id, _provision, _signup_and_pay

MEMBER_PWD = "M3mberStr0ng!Pwd"


def _now() -> datetime:
    return datetime.now(timezone.utc).replace(tzinfo=None)


async def _seed_history(db, org_id: str, member_id: str, user_id: str) -> None:
    """One record from every timeline source that has no simple public API path."""

    session = ClassSession(organization_id=org_id, title="6PM Boxing", starts_at=_now() + timedelta(days=1))
    db.add(session)
    await db.flush()
    db.add(ClassBooking(organization_id=org_id, class_session_id=session.id, member_id=member_id))
    payment = (await db.execute(select(Payment).where(Payment.member_id == member_id))).scalars().first()
    db.add(PaymentRefund(organization_id=org_id, payment_id=payment.id, amount=Decimal("10.00"),
                         currency="USD", source="manual", actor_user_id=user_id))
    db.add(GymInvoice(organization_id=org_id, member_id=member_id, invoice_number="INV-1",
                      description="Locker", issue_date=date.today(), due_date=date.today(),
                      subtotal=Decimal("20"), total=Decimal("20"), status="sent"))
    db.add(ReceiptUpload(organization_id=org_id, member_id=member_id, extracted_amount=149.0,
                         image_data=b"SECRET-IMAGE-BYTES"))
    db.add(MembershipFreezeRequest(organization_id=org_id, member_id=member_id, reason="Travelling abroad"))
    form = GymForm(organization_id=org_id, form_key="waiver", title="Liability waiver", form_type="waiver", created_by=user_id,
                   body="Private form text")
    db.add(form)
    await db.flush()
    db.add(GymFormAcceptance(organization_id=org_id, member_id=member_id, form_id=form.id,
                             form_title=form.title, form_type="waiver", form_version=1,
                             form_body_snapshot="Private form text", signed_by_name="Sarah",
                             recorded_at=_now(), collected_by=user_id, evidence_data=b"SECRET-PDF",
                             evidence_media_type="application/pdf", evidence_filename="w.pdf",
                             evidence_sha256="0" * 64))
    db.add(Task(organization_id=org_id, title="Retention: Sarah", category="retention",
                related_member_id=member_id, description="Call about attendance"))
    await db.commit()


@pytest.mark.asyncio
async def test_timeline_merges_every_source_without_private_content(client, db):
    org_code, plan_id, headers, org_id = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "sarah@member.com")
    member_id = await _member_id(client, headers, "sarah@member.com")
    member = await db.get(OrganizationMember, member_id)
    await _seed_history(db, org_id, member_id, member.user_id)
    note = await client.post(f"/api/v1/members/{member_id}/notes",
                             headers={**headers, "Idempotency-Key": "note-1"},
                             json={"body": "Prefers morning classes."})
    assert note.status_code == 201, note.text

    r = await client.get(f"/api/v1/members/{member_id}/activity", headers=headers)
    assert r.status_code == 200, r.text
    page = r.json()
    titles = {item["title"] for item in page["items"]}
    assert {"Booked a class", "Refund issued", "Invoice INV-1 sent", "Payment proof submitted",
            "Pause request", "Signed Liability waiver", "Retention case open", "Staff note",
            "Membership started", "Payment succeeded"} <= titles
    assert {item["category"] for item in page["items"]} >= {"classes", "billing", "membership", "notes", "staff"}
    assert any(item["detail"] == "Prefers morning classes." for item in page["items"])
    # Free text from other records and file contents never reach the timeline.
    for secret in ("Private form text", "SECRET", "Travelling abroad", "Call about attendance"):
        assert secret not in r.text
    # The note's own audit row is not shown twice.
    assert "Note added" not in titles


@pytest.mark.asyncio
async def test_timeline_filters_and_pages_without_gaps_or_repeats(client, db):
    org_code, plan_id, headers, org_id = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "page@member.com")
    member_id = await _member_id(client, headers, "page@member.com")
    member = await db.get(OrganizationMember, member_id)
    await _seed_history(db, org_id, member_id, member.user_id)
    for i in range(7):
        await client.post(f"/api/v1/members/{member_id}/notes",
                          headers={**headers, "Idempotency-Key": f"page-note-{i}"}, json={"body": f"Note {i}"})

    full = (await client.get(f"/api/v1/members/{member_id}/activity?limit=100", headers=headers)).json()["items"]
    seen, cursor = [], None
    while True:
        url = f"/api/v1/members/{member_id}/activity?limit=4" + (f"&cursor={cursor}" if cursor else "")
        body = (await client.get(url, headers=headers)).json()
        seen += [item["id"] for item in body["items"]]
        cursor = body["next_cursor"]
        if not cursor:
            break
    assert seen == [item["id"] for item in full]
    assert len(seen) == len(set(seen))

    notes = (await client.get(f"/api/v1/members/{member_id}/activity?types=notes", headers=headers)).json()
    assert notes["categories"] == ["notes"]
    assert len(notes["items"]) == 7 and {i["category"] for i in notes["items"]} == {"notes"}
    bad = await client.get(f"/api/v1/members/{member_id}/activity?types=secrets", headers=headers)
    assert bad.status_code == 422
    bad_cursor = await client.get(f"/api/v1/members/{member_id}/activity?cursor=nonsense", headers=headers)
    assert bad_cursor.status_code == 422


@pytest.mark.asyncio
async def test_notes_are_idempotent_role_gated_and_tenant_scoped(client):
    org_code, plan_id, headers, _ = await _provision(client)
    await _signup_and_pay(client, org_code, plan_id, "notes@member.com")
    member_id = await _member_id(client, headers, "notes@member.com")
    url = f"/api/v1/members/{member_id}/notes"

    first = await client.post(url, headers={**headers, "Idempotency-Key": "k1"}, json={"body": "Knee injury in 2025."})
    again = await client.post(url, headers={**headers, "Idempotency-Key": "k1"}, json={"body": "Knee injury in 2025."})
    assert first.status_code == again.status_code == 201
    assert first.json()["id"] == again.json()["id"]
    conflict = await client.post(url, headers={**headers, "Idempotency-Key": "k1"}, json={"body": "Different"})
    assert conflict.status_code == 409
    assert (await client.post(url, headers=headers, json={"body": "   "})).status_code == 422

    desk = await _provision_front_desk(client, headers, org_code, email="desk@notes.com")
    assert (await client.post(url, headers=desk, json={"body": "Hi"})).status_code == 403
    assert (await client.get(f"/api/v1/members/{member_id}/activity", headers=desk)).status_code == 403

    from tests.helpers import provision_org
    _code, other, _org = await provision_org(client, email="other-owner@g.com", name="Other Gym")
    assert (await client.get(f"/api/v1/members/{member_id}/activity", headers=other)).status_code == 404
    assert (await client.post(url, headers=other, json={"body": "x"})).status_code == 404


async def _import(client, headers, csv: str, *, key: str, fill_missing: bool = False):
    files = {"file": ("members.csv", csv.encode(), "text/csv")}
    data = {"column_mapping": "null", "fill_missing": str(fill_missing).lower()}
    return await client.post("/api/v1/members/import", headers={**headers, "Idempotency-Key": key},
                             files=files, data=data)


async def _preview(client, headers, csv: str):
    files = {"file": ("members.csv", csv.encode(), "text/csv")}
    return await client.post("/api/v1/members/import/preview", headers=headers, files=files,
                             data={"column_mapping": "null"})


@pytest.mark.asyncio
async def test_preview_matches_plans_and_explains_membership_errors(client):
    _org_code, _plan_id, headers, _ = await _provision(client)
    pack = await client.post("/api/v1/plans", headers=headers, json={
        "name": "10-pack", "price": 200.0, "billing_type": "one_time_pack", "pack_size": 10})
    await client.post(f"/api/v1/plans/{pack.json()['id']}/publish", headers=headers)
    future = (date.today() + timedelta(days=30)).isoformat()
    csv = (
        "Email,Name,Membership Plan,End Date,Classes Remaining\n"
        f"ok@m.com,Okay,monthly,{future},\n"
        f"pack@m.com,Pack,10-pack,,4\n"
        f"ghost@m.com,Ghost,Platinum,{future},\n"
        "baddate@m.com,Bad,Monthly,03/04/2026,\n"
        "noend@m.com,No End,Monthly,,\n"
        "nopack@m.com,No Pack,10-pack,,\n"
        f"orphan@m.com,Orphan,,{future},\n"
    )
    r = await _preview(client, headers, csv)
    assert r.status_code == 200, r.text
    body = r.json()
    assert body["mapping"]["plan"] == "Membership Plan" and body["mapping"]["membership_end"] == "End Date"
    rows = {row["email"]: row for row in body["rows"]}
    assert rows["ok@m.com"]["membership"] == {"plan_id": rows["ok@m.com"]["membership"]["plan_id"], "plan": "Monthly",
                                             "ends": future, "status": "active", "classes_remaining": None}
    assert rows["pack@m.com"]["membership"]["classes_remaining"] == 4
    assert "not found" in rows["ghost@m.com"]["error"]
    assert "YYYY-MM-DD" in rows["baddate@m.com"]["error"]
    assert "need a membership end date" in rows["noend@m.com"]["error"]
    assert "need classes remaining" in rows["nopack@m.com"]["error"]
    assert "needs a plan" in rows["orphan@m.com"]["error"]


@pytest.mark.asyncio
async def test_imported_membership_activates_without_payment(client, db):
    org_code, plan_id, headers, org_id = await _provision(client)
    future = (date.today() + timedelta(days=20)).isoformat()
    past = (date.today() - timedelta(days=5)).isoformat()
    csv = (
        "email,full_name,plan,membership_end\n"
        f"paid@m.com,Paid Up,Monthly,{future}\n"
        f"lapsed@m.com,Lapsed,Monthly,{past}\n"
        "plain@m.com,No Plan,,\n"
    )
    r = await _import(client, headers, csv, key="import-1")
    assert r.status_code == 201, r.text
    assert r.json()["created"] == 3 and r.json()["memberships"] == 2

    subs = {s.member_id: s for s in (await db.execute(select(Subscription).where(
        Subscription.organization_id == org_id))).scalars()}
    assert len(subs) == 2
    assert {s.status for s in subs.values()} == {SubscriptionStatus.ACTIVE, SubscriptionStatus.EXPIRED}
    assert all(not s.auto_renew and s.price_snapshot == 149.0 for s in subs.values())
    payments = (await db.execute(select(Payment).where(Payment.organization_id == org_id))).scalars().all()
    assert payments == []

    expected = {"paid@m.com": MemberStatus.ACTIVE, "lapsed@m.com": MemberStatus.EXPIRED,
                "plain@m.com": MemberStatus.PENDING_PAYMENT}
    for email, status in expected.items():
        code = latest_token_for(email, marker="Code: ")
        redeemed = await client.post("/api/v1/memberships/invite/redeem", json={
            "org_code": org_code, "email": email, "code": code, "password": MEMBER_PWD})
        assert redeemed.status_code == 200, redeemed.text
        user = (await db.execute(select(User).where(User.email == email))).scalar_one()
        member = (await db.execute(select(OrganizationMember).where(
            OrganizationMember.user_id == user.id, OrganizationMember.organization_id == org_id))).scalar_one()
        await db.refresh(member)
        assert member.member_status == status, email

    paid_id = await _member_id(client, headers, "paid@m.com")
    detail = (await client.get(f"/api/v1/members/{paid_id}", headers=headers)).json()
    assert detail["subscription"]["plan_name"] == "Monthly" and detail["subscription"]["status"] == "active"
    timeline = (await client.get(f"/api/v1/members/{paid_id}/activity", headers=headers)).json()["items"]
    assert any(item["title"] == "Membership imported" for item in timeline)


@pytest.mark.asyncio
async def test_fill_missing_adds_membership_only_to_unactivated_members(client, db):
    org_code, plan_id, headers, org_id = await _provision(client)
    await _import(client, headers, "email,full_name\nlater@m.com,Later\n", key="import-a")
    await _signup_and_pay(client, org_code, plan_id, "live@m.com")
    future = (date.today() + timedelta(days=10)).isoformat()
    csv = f"email,plan,membership_end\nlater@m.com,Monthly,{future}\nlive@m.com,Monthly,{future}\n"

    preview = (await _preview(client, headers, csv)).json()["rows"]
    assert preview[0]["fillable_fields"] == ["membership"]
    assert preview[1]["fillable_fields"] == []

    r = await _import(client, headers, csv, key="import-b", fill_missing=True)
    assert r.json()["memberships"] == 1 and r.json()["updated"] == 1 and r.json()["skipped"] == 1
    live_id = await _member_id(client, headers, "live@m.com")
    live_subs = (await db.execute(select(Subscription).where(Subscription.member_id == live_id))).scalars().all()
    assert len(live_subs) == 1  # the paid subscription is untouched
