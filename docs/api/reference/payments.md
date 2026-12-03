# Payments API

> Generated from `backend/app/api/v1/routes/payments.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

4 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/payments/my` | My Payments |
| GET | `/api/v1/payments` | List Payments |
| POST | `/api/v1/payments/refund` | Refund Payment |
| POST | `/api/v1/payments/{payment_id}/verify` | Verify Card Payment |

---

## GET `/api/v1/payments/my`

**My Payments**

A member's own payment history (self-service, member role).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/payments.py:47` |
| Operation ID | `my_payments_api_v1_payments_my_get` |

**Calls into**

- `backend/app/services/payments_service.py:34` — `list_payments`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PaymentOut`](#paymentout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Membership not found. |

## GET `/api/v1/payments`

**List Payments**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/payments.py:63` |
| Operation ID | `list_payments_api_v1_payments_get` |

**Calls into**

- `backend/app/services/payments_service.py:34` — `list_payments`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | query | `string`? | no |  |
| `since` | query | `string` (date-time)? | no |  |
| `limit` | query | `integer`? | no | Newest N only; omit for all. |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PaymentOut`](#paymentout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/payments/refund`

**Refund Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `process_refunds` |
| Handler | `backend/app/api/v1/routes/payments.py:77` |
| Operation ID | `refund_payment_api_v1_payments_refund_post` |

**Calls into**

- `backend/app/schemas/payments.py:37` — `RefundOut`
- `backend/app/services/payments_service.py:93` — `refund`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`RefundRequest`](#refundrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`RefundOut`](#refundout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Refund failed at Stripe. |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Payment not found. |
| `409` | Cannot refund this card payment.; Payment is not refundable.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body.; Invalid refund amount.; Only member payments can be refunded here. SaaS subscription charges are managed in billing settings. |

## POST `/api/v1/payments/{payment_id}/verify`

**Verify Card Payment**

Recheck a recorded card intent without guessing an unknown outcome. _(from `payments_service.verify_card_payment`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `process_refunds` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payments.py:92` |
| Operation ID | `verify_card_payment_api_v1_payments__payment_id__verify_post` |

**Calls into**

- `backend/app/services/payments_service.py:57` — `verify_card_payment`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | path | `string` | yes |  |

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
| `404` | Payment not found. |
| `409` | The gym's payment account is unavailable.; This payment has no connected Stripe intent to check. |
| `502` | Could not verify the payment with Stripe. |
| `503` | Stripe did not return a verifiable payment. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### PaymentOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string`? | yes |  | Member Id |
| `plan_id` | `string`? | yes |  | Plan Id |
| `kind` | `string` | yes |  | Kind |
| `method` | `string` | yes |  | Method |
| `stripe_payment_method_type` | `string`? | no |  | Stripe Payment Method Type |
| `status` | `string` | yes |  | Status |
| `amount` | `number` | yes |  | Amount |
| `tax_amount` | `number` | yes |  | Tax Amount |
| `tax_included` | `boolean` | no | `False` | Tax Included |
| `plan_price_amount` | `number`? | no |  | Plan Price Amount |
| `joining_fee_amount` | `number` | no | `0.0` | Joining Fee Amount |
| `discount_amount` | `number` | no | `0.0` | Discount Amount |
| `promo_code` | `string`? | no |  | Promo Code |
| `currency` | `string` | yes |  | Currency |
| `refunded_amount` | `number` | yes |  | Refunded Amount |
| `paid_at` | `string` (date-time)? | yes |  | Paid At |
| `created_at` | `string` (date-time) | yes |  | Created At |

### RefundOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | `string` | yes |  | Payment Id |
| `status` | `string` | yes |  | Status |
| `refunded_amount` | `number` | yes |  | Refunded Amount |

### RefundRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | `string` | yes |  | Payment Id |
| `amount` | `number`? | no |  | Amount |
| `reason` | `string`? | no |  | Reason |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
