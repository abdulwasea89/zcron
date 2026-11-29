"""See every email, or send them all to yourself.

    uv run python scripts/preview_emails.py                    # writes email-previews/index.html
    uv run python scripts/preview_emails.py --send you@x.com   # delivers each one to that address

Uses sample data only. Sending uses the email provider in your settings.
"""

from __future__ import annotations

import argparse
import asyncio
import sys
from html import escape
from pathlib import Path

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app.emails import templates as t  # noqa: E402

GYM, LINK = "Iron Pulse Boxing", "https://example.com/sample-link"
SAMPLES = {
    "verification_code_account": lambda: t.verification_code("482913"),
    "verification_code_member": lambda: t.verification_code("482913", gym=GYM),
    "password_reset": lambda: t.password_reset("alex@example.com", "sample-reset-token"),
    "sign_in_link": lambda: t.sign_in_link(gym=GYM, org_code="IRON-2026", email="alex@example.com", token="sample-token"),
    "account_locked": lambda: t.account_locked("Alex Khan"),
    "gym_codes": lambda: t.gym_codes([(GYM, "IRON-2026"), ("Flex Studio", "FLEX-8821")]),
    "member_invite": lambda: t.member_invite(gym=GYM, org_code="IRON-2026", email="sara@example.com", code="AB12CD", link=LINK),
    "member_activation": lambda: t.member_activation(gym=GYM, org_code="IRON-2026", email="sara@example.com", code="AB12CD", link=LINK),
    "membership_welcome": lambda: t.membership_welcome(GYM, name="Sara Ali"),
    "workspace_welcome": lambda: t.workspace_welcome(name=GYM, org_code="IRON-2026", noun="gym"),
    "application_approved": lambda: t.application_approved(GYM),
    "application_declined": lambda: t.application_declined(GYM, "The class is full this month."),
    "payment_recorded": lambda: t.payment_recorded(gym=GYM, amount="PKR 5,000.00", active_until="30 Dec 2026"),
    "refund_processed": lambda: t.refund_processed(gym=GYM, amount="PKR 2,000.00"),
    "membership_payment_failed": lambda: t.membership_payment_failed(GYM),
    "receipt_approved": lambda: t.receipt_approved(GYM),
    "receipt_rejected": lambda: t.receipt_rejected(GYM, "The amount doesn't match."),
    "receipt_more_info": lambda: t.receipt_more_info(GYM, "Please send the bank reference number."),
    "receipt_reversed": lambda: t.receipt_reversed(GYM),
    "invoice": lambda: t.invoice(gym=GYM, number="INV-0042", billed_to="Acme Ltd", amount="25,000.00 PKR", due="2026-12-15"),
    "pay_stub_ready": lambda: t.pay_stub_ready(gym=GYM, period="1 Nov to 30 Nov 2026", link=LINK),
    "cash_discrepancy": lambda: t.cash_discrepancy(gym=GYM, staff="Bilal Ahmed", count=3, days=30),
    "subscription_renewal_due": lambda: t.subscription_renewal_due(gym=GYM, ends_on="06 Dec 2026"),
    "subscription_overdue": lambda: t.subscription_overdue(gym=GYM, pay_by="12 Dec 2026"),
    "subscription_charge_failed": lambda: t.subscription_charge_failed(gym=GYM, days_left=6),
    "class_reminder": lambda: t.class_reminder(gym=GYM, class_name="Evening Boxing", starts="Dec 02 at 18:00 PKT"),
}


async def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--send", metavar="ADDRESS", help="deliver every sample to this address")
    parser.add_argument("--out", default="email-previews", help="folder for the HTML previews")
    args = parser.parse_args()
    emails = {name: build() for name, build in SAMPLES.items()}
    out = Path(args.out)
    out.mkdir(exist_ok=True)
    for name, email in emails.items():
        (out / f"{name}.html").write_text(email.html, encoding="utf-8")
    (out / "index.html").write_text(
        "<!doctype html><meta charset='utf-8'><title>Emails</title><body style='font-family:sans-serif;max-width:700px;margin:30px auto'>"
        + "".join(f"<h3 style='margin:28px 0 8px'>{escape(e.subject)}</h3>"
                  f"<iframe src='{n}.html' style='width:100%;height:560px;border:1px solid #ccc'></iframe>"
                  for n, e in emails.items()), encoding="utf-8")
    print(f"{len(emails)} previews written. Open {out.resolve() / 'index.html'}")
    if not args.send:
        return 0

    from app.integrations.email import EmailDeliveryError, send_email

    for name, email in emails.items():
        try:
            sent = await send_email(args.send, f"[Sample] {email.subject}", email.text, html_body=email.html)
        except EmailDeliveryError as exc:
            print(f"Stopped at {name}: the provider refused it ({exc})")
            return 1
        if not sent:
            print("No email provider is configured, so nothing was sent. Set RESEND_API_KEY and EMAIL_FROM.")
            return 1
        print(f"sent  {name}")
        await asyncio.sleep(0.6)  # Resend allows only a few requests per second
    return 0


if __name__ == "__main__":
    raise SystemExit(asyncio.run(main()))
