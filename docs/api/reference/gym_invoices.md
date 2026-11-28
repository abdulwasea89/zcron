# Gym Invoices API

> Generated from `backend/app/api/v1/routes/gym_invoices.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

5 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/gym-invoices` | List Invoices |
| POST | `/api/v1/gym-invoices` | Create Invoice |
| POST | `/api/v1/gym-invoices/{invoice_id}/send` | Send Invoice |
| POST | `/api/v1/gym-invoices/{invoice_id}/payments` | Record Payment |
| POST | `/api/v1/gym-invoices/{invoice_id}/void` | Void Invoice |

---

## GET `/api/v1/gym-invoices`

**List Invoices**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_gym_invoices` |
| Handler | `backend/app/api/v1/routes/gym_invoices.py:53` |
| Operation ID | `list_invoices_api_v1_gym_invoices_get` |

**Calls into**

- `backend/app/schemas/gym_invoices.py:43` — `GymInvoiceOut`
- `backend/app/services/gym_invoices_service.py:46` — `list_invoices`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymInvoiceOut`](#gyminvoiceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/gym-invoices`

**Create Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_gym_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_invoices.py:63` |
| Operation ID | `create_invoice_api_v1_gym_invoices_post` |

**Calls into**

- `backend/app/services/gym_invoices_service.py:87` — `create_invoice`

**Request body** (`application/json`): [`GymInvoiceCreate`](#gyminvoicecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`GymInvoiceOut`](#gyminvoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Gym member not found. |
| `422` | Currency must be a three-letter code.; Due date must be today or later. |

## POST `/api/v1/gym-invoices/{invoice_id}/send`

**Send Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_gym_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_invoices.py:75` |
| Operation ID | `send_invoice_api_v1_gym_invoices__invoice_id__send_post` |

**Calls into**

- `backend/app/services/gym_invoices_service.py:143` — `send_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymInvoiceOut`](#gyminvoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Invoice not found.; Invoice recipient not found. |
| `409` | Only draft invoices can be sent. |

## POST `/api/v1/gym-invoices/{invoice_id}/payments`

**Record Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_gym_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_invoices.py:87` |
| Operation ID | `record_payment_api_v1_gym_invoices__invoice_id__payments_post` |

**Calls into**

- `backend/app/services/gym_invoices_service.py:166` — `record_payment`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`GymInvoicePaymentCreate`](#gyminvoicepaymentcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymInvoiceOut`](#gyminvoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Invoice not found. |
| `409` | Invoice is not open for payment.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body.; Payment must not exceed the balance due.; Unsupported payment method. |

## POST `/api/v1/gym-invoices/{invoice_id}/void`

**Void Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_gym_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_invoices.py:105` |
| Operation ID | `void_invoice_api_v1_gym_invoices__invoice_id__void_post` |

**Calls into**

- `backend/app/services/gym_invoices_service.py:212` — `void_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`GymInvoiceVoid`](#gyminvoicevoid)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymInvoiceOut`](#gyminvoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Invoice not found. |
| `409` | Only unpaid draft or sent invoices can be voided. |

---

## Schemas

### GymInvoiceCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `description` | `string` | yes |  | Description |
| `subtotal` | `number` \| `string` | yes |  | Subtotal |
| `tax_amount` | `number` \| `string` | no | `'0.00'` | Tax Amount |
| `currency` | `string`? | no |  | Currency |
| `due_date` | `string` (date) | yes |  | Due Date |
| `notes` | `string`? | no |  | Notes |

### GymInvoiceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `invoice_number` | `string` | yes |  | Invoice Number |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `member_email` | `string`? | no |  | Member Email |
| `description` | `string` | yes |  | Description |
| `issue_date` | `string` (date) | yes |  | Issue Date |
| `due_date` | `string` (date) | yes |  | Due Date |
| `status` | `string` | yes |  | Status |
| `subtotal` | `string` | yes |  | Subtotal |
| `tax_amount` | `string` | yes |  | Tax Amount |
| `total` | `string` | yes |  | Total |
| `paid_amount` | `string` | yes |  | Paid Amount |
| `balance_due` | `string` | yes |  | Balance Due |
| `currency` | `string` | yes |  | Currency |
| `notes` | `string`? | yes |  | Notes |
| `email_accepted` | `boolean` | yes |  | Email Accepted |

### GymInvoicePaymentCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `amount` | `number` \| `string`? | no |  | Amount |
| `method` | `string` | yes |  | Method |
| `note` | `string`? | no |  | Note |
| `paid_on` | `string` (date)? | no |  | Paid On |

### GymInvoiceVoid

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `reason` | `string` | yes |  | Reason |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
