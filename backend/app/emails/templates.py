"""The wording of every transactional email, in one place.

Voice: short and plain. Say what happened, show the one thing that matters,
offer one action.

Preview them all with ``uv run python scripts/preview_emails.py``.
"""

from __future__ import annotations

from urllib.parse import urlencode

from app.core.config import settings
from app.emails.layout import BRAND, Email, compose


def _url(path: str) -> str:
    return f"{settings.frontend_url.rstrip('/')}{path}"


def _hi(name: str | None) -> str:
    parts = (name or "").split()
    return f"Hi {parts[0]}," if parts and "@" not in parts[0] else "Hi,"


# ------------------------------------------------------------------ accounts
def verification_code(code: str, *, gym: str | None = None) -> Email:
    return compose(
        f"Your {gym or BRAND} code", ["Here's your code."], code=("Verification code", code), sender=gym,
        after=[f"It expires in {settings.email_code_expire_minutes} minutes. Don't share it.",
               "Didn't ask for it? Ignore this email."],
    )


def password_reset(email: str, token: str) -> Email:
    # The token sits after '#', which browsers never send to servers or logs.
    link = _url("/forgot-password#" + urlencode({"email": email, "token": token}))
    return compose(
        "Reset your password", ["Choose a new password here."], button=("Reset password", link),
        after=[f"Reset token: {token}",
               f"The link works once and expires in {settings.password_reset_expire_minutes} minutes.",
               "Didn't ask for it? Ignore this email."],
    )


def sign_in_link(*, gym: str, org_code: str, email: str, token: str) -> Email:
    link = _url("/magic-link#" + urlencode({"org": org_code, "email": email, "token": token}))
    return compose(
        f"Sign in to {gym}", ["Here's your sign-in link."], button=("Sign in", link), sender=gym,
        after=[f"Sign-in token: {token}",
               f"It works once and expires in {settings.magic_link_expire_minutes} minutes. Don't forward it.",
               "Didn't ask for it? Ignore this email."],
    )


def account_locked(name: str | None = None) -> Email:
    return compose(
        "Your account is locked",
        [f"Too many failed sign-ins, so we locked your account for {settings.login_lockout_minutes} minutes."],
        greeting=_hi(name), button=("Reset password", _url("/forgot-password")),
        after=["Wasn't you? Reset your password now."],
    )


def gym_codes(gyms: list[tuple[str, str]]) -> Email:
    return compose("Your gym codes", ["Here are your gyms."], details=gyms, button=("Sign in", _url("/login")))


# ------------------------------------------------------------------- joining
def member_invite(*, gym: str, org_code: str, email: str, code: str, link: str, seat: bool = False) -> Email:
    return compose(
        f"Join {gym}", [f"{gym} invited you{' to take a seat' if seat else ''}."], sender=gym,
        button=("Accept invitation", link),
        after=[f"In the app, choose \"Redeem invite\":\nOrganization code: {org_code}\n"
               f"Email: {email}\nInvite code: {code}"],
    )


def member_activation(*, gym: str, org_code: str, email: str, code: str, link: str) -> Email:
    return compose(
        f"Activate your {gym} membership",
        [f"{gym} moved to a new app. Set a password to use your membership."], sender=gym,
        button=("Set password", link),
        after=[f"In the app, choose \"Redeem invite\":\nOrganization code: {org_code}\nEmail: {email}\nCode: {code}"],
    )


def membership_welcome(gym: str, *, name: str | None = None) -> Email:
    return compose(f"Welcome to {gym}", ["You're in. Your membership is active.", "See you soon."],
                   greeting=_hi(name), sender=gym, button=("Open your account", _url("/login")))


def workspace_welcome(*, name: str, org_code: str, noun: str, additional: bool = False) -> Email:
    return compose(
        f"{name} is ready", [f"Your {'new ' if additional else ''}{noun} is set up. Share this code so people can join."],
        code=("Organization code", org_code), button=("Open dashboard", _url("/app")),
    )


def application_approved(gym: str) -> Email:
    return compose("You're approved", [f"{gym} approved your application. Choose a plan to finish."],
                   sender=gym, button=("Continue", _url("/login")))


def application_declined(gym: str, reason: str | None) -> Email:
    return compose(f"Your application to {gym}", [f"{gym} couldn't approve your application."], sender=gym,
                   details=[("Reason", reason)] if reason else None,
                   after=["Questions? Contact the gym."])


# ------------------------------------------------------------------ payments
def payment_recorded(*, gym: str, amount: str, active_until: str) -> Email:
    return compose("Payment received", ["Thanks, we got your payment."], sender=gym,
                   details=[("Amount", amount), ("Active until", active_until)],
                   after=["Keep this email as your receipt."])


def refund_processed(*, gym: str, amount: str) -> Email:
    return compose("Your refund", ["Your refund is on its way."], sender=gym, details=[("Amount", amount)],
                   after=["It usually arrives within a few working days."])


def membership_payment_failed(gym: str) -> Email:
    return compose("Payment didn't go through", ["Your payment didn't go through. Please try again."],
                   sender=gym, button=("Try again", _url("/login")),
                   after=["Check your card details and balance, or pay at the front desk."])


def receipt_approved(gym: str) -> Email:
    return compose("Receipt approved", ["Your receipt is approved. Your membership is active."], sender=gym,
                   button=("Open your account", _url("/login")))


def receipt_rejected(gym: str, reason: str | None) -> Email:
    return compose("Receipt not accepted", ["We couldn't accept your receipt."], sender=gym,
                   details=[("Reason", reason or "Not specified")], button=("Upload again", _url("/login")))


def receipt_more_info(gym: str, question: str | None) -> Email:
    return compose("About your receipt", ["We need a bit more information."], sender=gym,
                   details=[("Question", question)] if question else None, button=("Reply", _url("/login")))


def receipt_reversed(gym: str) -> Email:
    return compose("Receipt reversed",
                   ["An approved receipt was reversed after a check. Please contact the gym about this payment."],
                   sender=gym)


def invoice(*, gym: str, number: str, billed_to: str, amount: str, due: str, description: str | None = None) -> Email:
    rows = [("Invoice", number), ("Billed to", billed_to), ("Amount", amount), ("Due", due)]
    if description:
        rows.insert(2, ("For", description))
    return compose(f"Invoice {number} from {gym}", ["Here's your invoice."], sender=gym, details=rows,
                   after=["Pay by bank transfer or in person. Already paid? Ignore this email."])


# ------------------------------------------------------------ staff and owner
def pay_stub_ready(*, gym: str, period: str, link: str) -> Email:
    return compose("Your pay stub is ready", ["Sign in to see it."], sender=gym, details=[("Period", period)],
                   button=("View pay stub", link))


def cash_discrepancy(*, gym: str, staff: str, count: int, days: int) -> Email:
    return compose(
        f"Check cash records at {gym}", ["Please review some repeated cash discrepancies."],
        details=[("Staff", staff), ("Count", str(count)), ("Period", f"Last {days} days")],
        button=("Review", _url("/app/cash")), after=["This isn't proof of wrongdoing."],
    )


def subscription_renewal_due(*, gym: str, ends_on: str) -> Email:
    return compose(f"Renew {gym}", [f"Your paid month for {gym} ends soon."], details=[("Paid until", ends_on)],
                   button=("Pay next month", _url("/app/billing")), after=["Nothing is charged automatically."])


def subscription_overdue(*, gym: str, pay_by: str) -> Email:
    return compose(f"Payment due for {gym}", [f"Your paid month for {gym} has ended."],
                   details=[("Pay by", pay_by)], button=("Pay now", _url("/app/billing")),
                   after=["After that date the workspace is read-only until you pay."])


def subscription_charge_failed(*, gym: str, days_left: int, retry: int = 0) -> Email:
    return compose(f"Payment failed for {gym}",
                   [f"Retry {retry} didn't go through." if retry else "We couldn't charge your card."],
                   details=[("Days before read-only", str(days_left))],
                   button=("Update card", _url("/app/billing")))


# ------------------------------------------------------------------- classes
def class_reminder(*, gym: str, class_name: str, starts: str) -> Email:
    return compose(f"{class_name} starts soon", ["Your class is coming up."], sender=gym,
                   details=[("Class", class_name), ("Starts", starts)], button=("View booking", _url("/login")),
                   after=["Can't make it? Please cancel your spot."])
