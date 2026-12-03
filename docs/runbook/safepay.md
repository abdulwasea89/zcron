# Safepay payments

Members pay renewals into the **gym's own** Safepay account. The platform never
holds the money.

**Status:** backend and API only, built from Safepay's API reference and official
libraries and tested against a fake Safepay. **It has not yet been run against
Safepay's sandbox.** Do the checklist below before any gym uses it.

## Server setup

- `PAYMENT_ENCRYPTION_KEY` (a Fernet key) encrypts gyms' secrets. `deploy/deploy.sh secrets`
  generates it. Keep an offline copy.
- `INBOX_PUBLIC_WEBHOOK_BASE_URL` (the public API address) is used to build each
  gym's webhook URL; without it the web app's address is used.
- `SAFEPAY_ALLOW_SANDBOX=true` only on staging.
- Run `alembic upgrade head`.

## Connect a gym (owner)

In the web app: **Settings → Payments → Safepay**.

1. Choose the environment, paste the public and secret keys, and select **Connect Safepay**.
2. Copy the **Webhook URL**. In Safepay (Developers → Endpoints) add it and subscribe to
   `payment.succeeded`, `payment.failed`, `payment.refunded`, `void.succeeded`
   and `authorization.reversed`.
3. Copy Safepay's shared secret, select **Edit keys**, paste it as the webhook
   secret and save. Webhooks are refused until this is saved.

The same through the API: `PUT /api/v1/payments/providers/safepay` (secrets can be
omitted to keep the saved ones). **Turn off** (`DELETE`) stops offering Safepay;
refunds of earlier payments keep working.

## Creating a gym (your platform account)

Set `SAFEPAY_PLATFORM_*` in the server's environment (see `.env.example`) and
restart. New gyms then pay on Safepay instead of Stripe, and the workspace unlocks
only after Safepay confirms the amount. Add the endpoint
`<API address>/api/v1/webhooks/safepay-platform` in your Safepay dashboard.

### Monthly renewal

Safepay does not charge automatically. From 7 days before the paid month ends the
owner can pay the next 30 days under **Billing** (and may switch between Starter and
Pro). They get a reminder email; if the month ends unpaid the workspace is
*past due*, turns read-only after 6 days, and recovers as soon as it is paid.
The hourly Celery job `saas.enforce_lifecycle` does this, so the worker and the
scheduler must be running.

## New member signup

When the gym has Safepay connected, the web signup page (`/join/<gym code>`) sends
the new member to Safepay and activates them after confirmation.

## Member payment

1. `GET /api/v1/memberships/me/renewal` → `safepay_available`.
2. `POST /api/v1/memberships/me/renewal/safepay-checkout` `{plan_id, return_to}` →
   open `checkout_url`. The mobile app shows it inside the app in a WebView
   (`mobileapp/src/components/safepay-checkout-host.tsx`), not the browser, and
   closes it when Safepay redirects to `/checkout/return`.
3. On return (`?provider=safepay&result=…&payment_id=…`) call
   `POST /api/v1/memberships/me/renewal/safepay-confirm` `{payment_id}`.

The redirect is never trusted: the server asks Safepay, and activates only when
the payment is complete for the expected amount and currency. Webhooks and a
background sweep (every unfinished checkout older than 10 minutes) cover members
who close the page.

## Sandbox checklist

- [ ] Keys are accepted when connecting; wrong keys are refused.
- [ ] The checkout page opens, and a test card payment activates the membership.
- [ ] The webhook arrives and its signature is accepted (check the API logs).
- [ ] Closing the page after paying still activates within about 40 minutes.
- [ ] A declined card (amount `405100` in paisas) leaves the membership unchanged.
- [ ] A partial and a full refund from Acron appear in Safepay.
- [ ] A refund made in the Safepay dashboard appears in Acron once.
- [ ] The tracker lookup returns `purchase_totals`, `state` and `charge.balance`
      as assumed in `app/integrations/safepay.py`.

## Not built yet

- A web screen for members to renew (the mobile app has one).
- Saving cards and charging them automatically (`unscheduled_cof`). Confirm with
  Safepay that your account may use it.
- Mid-month plan upgrades for Safepay workspaces (the plan changes when the next month is paid).
- Raast, and chargeback notifications.
