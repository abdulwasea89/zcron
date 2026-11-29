# Safepay API

> Generated from `backend/app/api/v1/routes/safepay.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

16 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/payments/providers/safepay` | Safepay Status |
| PUT | `/api/v1/payments/providers/safepay` | Connect Safepay |
| DELETE | `/api/v1/payments/providers/safepay` | Disable Safepay |
| POST | `/api/v1/memberships/me/renewal/safepay-checkout` | Start Safepay Checkout |
| GET | `/api/v1/memberships/signup/payment-providers` | Signup Payment Providers |
| POST | `/api/v1/memberships/signup/safepay-checkout` | Start Public Signup Checkout |
| POST | `/api/v1/memberships/signup/safepay-confirm` | Confirm Public Signup Checkout |
| GET | `/api/v1/memberships/me/payment-providers` | Payment Providers |
| POST | `/api/v1/memberships/me/signup/safepay-checkout` | Start Safepay Signup Checkout |
| POST | `/api/v1/memberships/me/renewal/safepay-confirm` | Confirm Safepay Checkout |
| POST | `/api/v1/memberships/me/signup/safepay-confirm` | Confirm Safepay Checkout |
| GET | `/api/v1/saas-billing/safepay` | Workspace Safepay Billing |
| POST | `/api/v1/saas-billing/safepay/checkout` | Start Workspace Renewal |
| POST | `/api/v1/saas-billing/safepay/confirm` | Confirm Workspace Renewal |
| POST | `/api/v1/webhooks/safepay-platform` | Safepay Platform Webhook |
| POST | `/api/v1/webhooks/safepay/{token}` | Safepay Webhook |

---

## GET `/api/v1/payments/providers/safepay`

**Safepay Status**

Whether the gym's Safepay account is connected, and the webhook URL to register in Safepay. Never returns secrets.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/safepay.py:98` |
| Operation ID | `safepay_status_api_v1_payments_providers_safepay_get` |

**Calls into**

- `backend/app/services/safepay_service.py:103` — `describe`
- `backend/app/services/safepay_service.py:91` — `get_account`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## PUT `/api/v1/payments/providers/safepay`

**Connect Safepay**

Save the gym's Safepay keys (encrypted) after checking them with Safepay. Owner only.

The webhook secret can be added later: Safepay only shows it after the
webhook URL returned here has been registered.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/safepay.py:108` |
| Operation ID | `connect_safepay_api_v1_payments_providers_safepay_put` |

**Calls into**

- `backend/app/services/safepay_service.py:103` — `describe`
- `backend/app/services/safepay_service.py:126` — `connect`

**Request body** (`application/json`): [`SafepayCredentials`](#safepaycredentials)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `422` | Enter your Safepay secret key.; Safepay rejected these keys. Check the environment and secret key.; Sandbox keys can't take payments here. Enter your live Safepay keys. |
| `502` | Could not reach Safepay to check the keys. Try again. |
| `503` | Payment credential encryption is misconfigured.; Payment credential encryption is not configured.; Saved payment credentials cannot be read. Connect Safepay again. |

## DELETE `/api/v1/payments/providers/safepay`

**Disable Safepay**

Stop offering Safepay to members. Keys are kept so earlier payments can still be refunded.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/safepay.py:124` |
| Operation ID | `disable_safepay_api_v1_payments_providers_safepay_delete` |

**Calls into**

- `backend/app/services/safepay_service.py:103` — `describe`
- `backend/app/services/safepay_service.py:166` — `disable`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Safepay is not connected. |

## POST `/api/v1/memberships/me/renewal/safepay-checkout`

**Start Safepay Checkout**

Start paying for the next membership term on the gym's Safepay account. Redirect the member to `checkout_url`.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/safepay.py:134` |
| Operation ID | `start_safepay_checkout_api_v1_memberships_me_renewal_safepay_checkout_post` |

**Calls into**

- `backend/app/services/safepay_service.py:230` — `start_renewal_checkout`

**Request body** (`application/json`): [`SafepayCheckoutIn`](#safepaycheckoutin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Member account not found.; This plan is not available for renewal. |
| `409` | Online payment isn't available in ….; This account cannot renew a membership here. Contact your gym.; This gym does not take online payments yet. Pay at the front desk or upload a receipt. |
| `422` | This plan has nothing to pay. Ask your gym to renew it for you. |
| `502` | Could not start the secure payment. Try again. |

## GET `/api/v1/memberships/signup/payment-providers`

**Signup Payment Providers**

Which online payment providers a gym offers to people joining it.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/safepay.py:162` |
| Operation ID | `signup_payment_providers_api_v1_memberships_signup_payment_providers_get` |

**Calls into**

- `backend/app/services/memberships_service.py:81` — `_org_by_code`
- `backend/app/services/safepay_service.py:97` — `is_available`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_code` | query | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | Invalid org code. |

## POST `/api/v1/memberships/signup/safepay-checkout`

**Start Public Signup Checkout**

First payment for someone who hasn't logged in yet; the signup token says who they are.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/safepay.py:170` |
| Operation ID | `start_public_signup_checkout_api_v1_memberships_signup_safepay_checkout_post` |

**Calls into**

- `backend/app/db/rls.py:9` — `set_rls_context`
- `backend/app/services/memberships_service.py:115` — `require_signup_token`
- `backend/app/services/memberships_service.py:81` — `_org_by_code`
- `backend/app/services/safepay_service.py:323` — `start_signup_checkout`

**Request body** (`application/json`): [`SafepayPublicCheckoutIn`](#safepaypubliccheckoutin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Your signup session expired. Please start again. |
| `402` | This gym has reached its member capacity. Please contact the gym. |
| `403` | Your application is waiting for gym approval. |
| `404` | Invalid org code.; Member account not found.; Membership plan not found. |
| `409` | Online payment isn't available in ….; This account can't join online. Contact the gym.; This account is not waiting for a signup payment.; This gym does not take online payments yet. Pay at the front desk.; This plan is not available for public signup. |
| `422` | This plan has nothing to pay online. |
| `502` | Could not start the secure payment. Try again. |

## POST `/api/v1/memberships/signup/safepay-confirm`

**Confirm Public Signup Checkout**

Signs the new member in, but only once Safepay confirms their payment.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/safepay.py:183` |
| Operation ID | `confirm_public_signup_checkout_api_v1_memberships_signup_safepay_confirm_post` |

**Calls into**

- `backend/app/db/rls.py:9` — `set_rls_context`
- `backend/app/services/memberships_service.py:115` — `require_signup_token`
- `backend/app/services/memberships_service.py:81` — `_org_by_code`
- `backend/app/services/safepay_service.py:640` — `confirm_signup_and_sign_in`

**Request body** (`application/json`): [`SafepayPublicConfirmIn`](#safepaypublicconfirmin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Your signup session expired. Please start again. |
| `404` | Invalid org code.; Payment not found. |
| `409` | Please log in to manage this membership. |
| `502` | Could not check the payment yet. Try again shortly. |

## GET `/api/v1/memberships/me/payment-providers`

**Payment Providers**

Which online payment providers this gym offers to the signed-in member.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/safepay.py:199` |
| Operation ID | `payment_providers_api_v1_memberships_me_payment_providers_get` |

**Calls into**

- `backend/app/services/safepay_service.py:97` — `is_available`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |

## POST `/api/v1/memberships/me/signup/safepay-checkout`

**Start Safepay Signup Checkout**

A new member's first payment, on the gym's Safepay account. Redirect the member to `checkout_url`.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/safepay.py:210` |
| Operation ID | `start_safepay_signup_checkout_api_v1_memberships_me_signup_safepay_checkout_post` |

**Calls into**

- `backend/app/services/safepay_service.py:323` — `start_signup_checkout`

**Request body** (`application/json`): [`SafepaySignupIn`](#safepaysignupin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | This gym has reached its member capacity. Please contact the gym. |
| `403` | Member access required.; No access to organization; Your application is waiting for gym approval. |
| `404` | Member account not found.; Membership plan not found. |
| `409` | Online payment isn't available in ….; This account can't join online. Contact the gym.; This account is not waiting for a signup payment.; This gym does not take online payments yet. Pay at the front desk.; This plan is not available for public signup. |
| `422` | This plan has nothing to pay online. |
| `502` | Could not start the secure payment. Try again. |

## POST `/api/v1/memberships/me/renewal/safepay-confirm`

**Confirm Safepay Checkout**

Check with Safepay whether the member's payment went through, and activate the membership if so.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/safepay.py:225` |
| Operation ID | `confirm_safepay_checkout_api_v1_memberships_me_renewal_safepay_confirm_post` |

**Calls into**

- `backend/app/services/safepay_service.py:617` — `confirm_checkout`

**Request body** (`application/json`): [`SafepayConfirmIn`](#safepayconfirmin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Payment not found. |
| `409` | The payment doesn't match what was expected. Contact your gym. |
| `502` | Could not check the payment yet. Try again shortly. |

## POST `/api/v1/memberships/me/signup/safepay-confirm`

**Confirm Safepay Checkout**

Check with Safepay whether the member's payment went through, and activate the membership if so.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/safepay.py:225` |
| Operation ID | `confirm_safepay_checkout_api_v1_memberships_me_signup_safepay_confirm_post` |

**Calls into**

- `backend/app/services/safepay_service.py:617` — `confirm_checkout`

**Request body** (`application/json`): [`SafepayConfirmIn`](#safepayconfirmin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Payment not found. |
| `409` | The payment doesn't match what was expected. Contact your gym. |
| `502` | Could not check the payment yet. Try again shortly. |

## GET `/api/v1/saas-billing/safepay`

**Workspace Safepay Billing**

Whether this workspace pays monthly through Safepay, whether the next month can be paid now, and the prices.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/safepay.py:57` |
| Operation ID | `workspace_safepay_billing_api_v1_saas_billing_safepay_get` |

**Calls into**

- `backend/app/services/safepay_service.py:446` — `workspace_billing`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Insufficient role; No access to organization |
| `422` | This plan requires a custom contract. |
| `503` | The price for this plan isn't configured yet. |

## POST `/api/v1/saas-billing/safepay/checkout`

**Start Workspace Renewal**

Pay the next month of the workspace subscription. Redirect the owner to `checkout_url`.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/safepay.py:69` |
| Operation ID | `start_workspace_renewal_api_v1_saas_billing_safepay_checkout_post` |

**Calls into**

- `backend/app/services/safepay_service.py:463` — `start_saas_renewal`

**Request body** (`application/json`): [`SafepayRenewalIn`](#safepayrenewalin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Insufficient role; No access to organization |
| `409` | Renewal opens on ….; This plan allows … members; you have ….; This workspace is archived. Contact support to restore it.; This workspace is not billed through Safepay. |
| `422` | This plan requires a custom contract. |
| `502` | Could not start the secure payment. Try again. |
| `503` | Online workspace billing is not configured.; The price for this plan isn't configured yet.; Workspace billing is not available right now. |

## POST `/api/v1/saas-billing/safepay/confirm`

**Confirm Workspace Renewal**

Ask Safepay whether the renewal was paid; the month is added only then.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/safepay.py:81` |
| Operation ID | `confirm_workspace_renewal_api_v1_saas_billing_safepay_confirm_post` |

**Calls into**

- `backend/app/services/safepay_service.py:410` — `confirm_saas_checkout`

**Request body** (`application/json`): [`SafepayRenewalConfirmIn`](#safepayrenewalconfirmin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Checkout session does not match this workspace. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Safepay has not confirmed the payment yet. |
| `403` | Insufficient role; No access to organization |
| `409` | The payment doesn't match what was expected. Contact your gym. |
| `502` | Could not check the payment yet. Try again shortly. |
| `503` | Online workspace billing is not configured. |

## POST `/api/v1/webhooks/safepay-platform`

**Safepay Platform Webhook**

Safepay events for the platform's own account (workspace fees).

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/safepay.py:240` |
| Operation ID | `safepay_platform_webhook_api_v1_webhooks_safepay_platform_post` |

**Calls into**

- `backend/app/services/safepay_service.py:768` — `handle_platform_webhook`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `X-SFPY-SIGNATURE` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid webhook signature.; Malformed webhook. |
| `404` | Unknown webhook. |
| `413` | Webhook too large. |
| `502` | Could not verify the payment yet.; Safepay did not report the refunded amount. |
| `503` | Online workspace billing is not configured. |

## POST `/api/v1/webhooks/safepay/{token}`

**Safepay Webhook**

Safepay events for one gym. Verified by HMAC signature, then re-checked with Safepay before anything changes.

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/safepay.py:254` |
| Operation ID | `safepay_webhook_api_v1_webhooks_safepay__token__post` |

**Calls into**

- `backend/app/services/safepay_service.py:752` — `handle_webhook`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `token` | path | `string` | yes |  |
| `X-SFPY-SIGNATURE` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid webhook signature.; Malformed webhook. |
| `404` | Unknown webhook. |
| `413` | Webhook too large. |
| `502` | Could not verify the payment yet.; Safepay did not report the refunded amount. |
| `503` | Saved payment credentials cannot be read. Connect Safepay again. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### SafepayCheckoutIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |
| `return_to` | enum(`web`, `mobile`) | no | `'web'` | Return To |

### SafepayConfirmIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | `string` | yes |  | Payment Id |

### SafepayCredentials

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `environment` | enum(`sandbox`, `production`) | yes |  | Environment |
| `public_key` | `string` | yes |  | Public Key |
| `secret_key` | `string`? | no |  | Secret Key |
| `webhook_secret` | `string`? | no |  | Webhook Secret |

### SafepayPublicCheckoutIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `signup_token` | `string` | yes |  | Signup Token |
| `plan_id` | `string` | yes |  | Plan Id |
| `promo_code` | `string`? | no |  | Promo Code |

### SafepayPublicConfirmIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `signup_token` | `string` | yes |  | Signup Token |
| `payment_id` | `string` | yes |  | Payment Id |

### SafepayRenewalConfirmIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `reference` | `string` | yes |  | Reference |

### SafepayRenewalIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `tier` | [`SaasTier`](#saastier) | yes |  |  |

### SafepaySignupIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |
| `return_to` | enum(`web`, `mobile`) | no | `'web'` | Return To |
| `promo_code` | `string`? | no |  | Promo Code |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### SaasTier

Allowed values: `starter`, `pro`, `enterprise`
