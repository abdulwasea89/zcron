# Cash API

> Generated from `backend/app/api/v1/routes/cash.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

7 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/cash/history` | Cash History |
| GET | `/api/v1/cash/members` | Search Cash Members |
| POST | `/api/v1/cash/log` | Log Cash Payment |
| GET | `/api/v1/cash/members/{member_id}/family-payers` | Family Payers |
| POST | `/api/v1/cash/quote` | Cash Quote |
| GET | `/api/v1/cash/payments/{payment_id}/receipt` | Cash Payment Receipt |
| POST | `/api/v1/cash/reconcile` | Reconcile |

---

## GET `/api/v1/cash/history`

**Cash History**

Recent offline payments for the staff member's current organization.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Handler | `backend/app/api/v1/routes/cash.py:40` |
| Operation ID | `cash_history_api_v1_cash_history_get` |

**Calls into**

- `backend/app/schemas/cash.py:60` — `CashHistoryOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CashHistoryOut`](#cashhistoryout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/cash/members`

**Search Cash Members**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Handler | `backend/app/api/v1/routes/cash.py:74` |
| Operation ID | `search_cash_members_api_v1_cash_members_get` |

**Calls into**

- `backend/app/services/cash_service.py:282` — `search_members`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `q` | query | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CashMemberOut`](#cashmemberout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/cash/log`

**Log Cash Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/cash.py:89` |
| Operation ID | `log_cash_payment_api_v1_cash_log_post` |

**Calls into**

- `backend/app/schemas/cash.py:51` — `CashPaymentOut`
- `backend/app/services/cash_service.py:59` — `log_cash_payment`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`CashPaymentLog`](#cashpaymentlog)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`CashPaymentOut`](#cashpaymentout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/cash/members/{member_id}/family-payers`

**Family Payers**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Handler | `backend/app/api/v1/routes/cash.py:120` |
| Operation ID | `family_payers_api_v1_cash_members__member_id__family_payers_get` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CashMemberOut`](#cashmemberout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/cash/quote`

**Cash Quote**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Handler | `backend/app/api/v1/routes/cash.py:142` |
| Operation ID | `cash_quote_api_v1_cash_quote_post` |

**Calls into**

- `backend/app/services/pricing_service.py:37` — `quote_member_payment`

**Request body** (`application/json`): [`CashQuoteRequest`](#cashquoterequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PriceQuoteOut`](#pricequoteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/cash/payments/{payment_id}/receipt`

**Cash Payment Receipt**

Download the proof-of-payment receipt for an offline payment.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Handler | `backend/app/api/v1/routes/cash.py:158` |
| Operation ID | `cash_payment_receipt_api_v1_cash_payments__payment_id__receipt_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/cash_service.py:225` — `render_receipt`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/cash/reconcile`

**Reconcile**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/cash.py:181` |
| Operation ID | `reconcile_api_v1_cash_reconcile_post` |

**Calls into**

- `backend/app/schemas/cash.py:107` — `ReconciliationOut`
- `backend/app/services/cash_service.py:348` — `reconcile`

**Request body** (`application/json`): [`ReconciliationRequest`](#reconciliationrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ReconciliationOut`](#reconciliationout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

---

## Schemas

### CashHistoryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_name` | `string`? | yes |  | Member Name |
| `plan_name` | `string`? | yes |  | Plan Name |
| `amount` | `number` | yes |  | Amount |
| `currency` | `string` | yes |  | Currency |
| `method` | `string` | yes |  | Method |
| `status` | `string` | yes |  | Status |
| `paid_at` | `string` (date-time)? | yes |  | Paid At |
| `payer_shares` | [`CashPayerShare-Output`](#cashpayershare-output)[] | no | `[]` | Payer Shares |

### CashMemberOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `full_name` | `string`? | no |  | Full Name |
| `email` | `string` | yes |  | Email |
| `member_status` | `string` | yes |  | Member Status |
| `role` | `string` | yes |  | Role |

### CashPaymentLog

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `plan_id` | `string` | yes |  | Plan Id |
| `amount` | `number` | yes |  | Amount |
| `method` | [`PaymentMethod`](#paymentmethod) | no | `'cash'` |  |
| `note` | `string`? | no |  | Note |
| `promo_code` | `string`? | no |  | Promo Code |
| `payer_shares` | [`CashPayerShare-Input`](#cashpayershare-input)[] | no |  | Payer Shares |
| `confirm_duplicate` | `boolean` | no | `False` | Confirm Duplicate |

### CashPaymentOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | `string` | yes |  | Payment Id |
| `member_id` | `string` | yes |  | Member Id |
| `amount` | `number` | yes |  | Amount |
| `method` | `string` | yes |  | Method |
| `member_status` | `string` | yes |  | Member Status |
| `receipt_pdf_url` | `string`? | no |  | Receipt Pdf Url |

### CashQuoteRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `plan_id` | `string` | yes |  | Plan Id |
| `promo_code` | `string`? | no |  | Promo Code |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### PriceQuoteOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `tax_included` | `boolean` | no | `False` | Tax Included |
| `plan_price` | `number` | yes |  | Plan Price |
| `joining_fee` | `number` | yes |  | Joining Fee |
| `discount_amount` | `number` | yes |  | Discount Amount |
| `tax_amount` | `number` | yes |  | Tax Amount |
| `total` | `number` | yes |  | Total |
| `currency` | `string` | yes |  | Currency |
| `promo_code` | `string`? | yes |  | Promo Code |
| `first_purchase` | `boolean` | yes |  | First Purchase |

### ReconciliationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `business_date` | `string` (date) | yes |  | Business Date |
| `currency` | `string` | yes |  | Currency |
| `opening_float` | `number` | yes |  | Opening Float |
| `system_total` | `number` | yes |  | System Total |
| `counted_total` | `number` | yes |  | Counted Total |
| `discrepancy` | `number` | yes |  | Discrepancy |
| `performed_by` | `string` | yes |  | Performed By |
| `alert_triggered` | `boolean` | no | `False` | Alert Triggered |

### ReconciliationRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `business_date` | `string` (date) | yes |  | Business Date |
| `currency` | `string`? | no |  | Currency |
| `opening_float` | `number` | no | `0` | Opening Float |
| `counted_total` | `number` | yes |  | Counted Total |
| `notes` | `string`? | no |  | Notes |

### CashPayerShare-Output

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `amount` | `string` | yes |  | Amount |

### CashPayerShare-Input

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `amount` | `number` \| `string` | yes |  | Amount |

### PaymentMethod

Allowed values: `card`, `cash`, `bank_transfer`, `mobile_wallet`, `invoice`

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
