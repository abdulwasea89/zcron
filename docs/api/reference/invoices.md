# Invoices API

> Generated from `backend/app/api/v1/routes/invoices.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

9 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/invoices` | List Invoices |
| GET | `/api/v1/invoices/my-company` | My Company Invoices |
| GET | `/api/v1/invoices/{invoice_id}` | Get Invoice |
| GET | `/api/v1/invoices/{invoice_id}/payments` | Invoice Payments |
| POST | `/api/v1/invoices/issue` | Issue Next |
| POST | `/api/v1/invoices/{invoice_id}/send` | Send Invoice |
| POST | `/api/v1/invoices/{invoice_id}/record-payment` | Record Payment |
| POST | `/api/v1/invoices/{invoice_id}/void` | Void Invoice |
| POST | `/api/v1/invoices/{invoice_id}/reopen` | Reopen Invoice |

---

## GET `/api/v1/invoices`

**List Invoices**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Handler | `backend/app/api/v1/routes/invoices.py:68` |
| Operation ID | `list_invoices_api_v1_invoices_get` |

**Calls into**

- `backend/app/services/invoices_service.py:193` — `list_invoices`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `status` | query | `string`? | no |  |
| `company_id` | query | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/invoices/my-company`

**My Company Invoices**

A seat-holder's company dues (self-service; read-only, money stays on web).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/invoices.py:79` |
| Operation ID | `my_company_invoices_api_v1_invoices_my_company_get` |

**Calls into**

- `backend/app/services/invoices_service.py:208` — `my_company_invoices`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## GET `/api/v1/invoices/{invoice_id}`

**Get Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Handler | `backend/app/api/v1/routes/invoices.py:89` |
| Operation ID | `get_invoice_api_v1_invoices__invoice_id__get` |

**Calls into**

- `backend/app/services/invoices_service.py:173` — `get_owned_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Invoice not found. |

## GET `/api/v1/invoices/{invoice_id}/payments`

**Invoice Payments**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Handler | `backend/app/api/v1/routes/invoices.py:99` |
| Operation ID | `invoice_payments_api_v1_invoices__invoice_id__payments_get` |

**Calls into**

- `backend/app/schemas/invoices.py:56` — `InvoicePaymentOut`
- `backend/app/services/invoices_service.py:173` — `get_owned_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`InvoicePaymentOut`](#invoicepaymentout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Invoice not found. |

## POST `/api/v1/invoices/issue`

**Issue Next**

Draw the next term's invoice for a contract (renewal).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/invoices.py:123` |
| Operation ID | `issue_next_api_v1_invoices_issue_post` |

**Calls into**

- `backend/app/services/invoices_service.py:142` — `issue_next`

**Request body** (`application/json`): [`InvoiceIssue`](#invoiceissue)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Contract not found.; Space plan not found. |
| `409` | An invoice for this contract is still open.; Contract is not active. |

## POST `/api/v1/invoices/{invoice_id}/send`

**Send Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/invoices.py:136` |
| Operation ID | `send_invoice_api_v1_invoices__invoice_id__send_post` |

**Calls into**

- `backend/app/services/invoices_service.py:233` — `send_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Company not found.; Invoice not found. |
| `409` | Only draft invoices can be sent. |
| `422` | Company has no billing email on file. Set one before sending. |

## POST `/api/v1/invoices/{invoice_id}/record-payment`

**Record Payment**

Settle an invoice offline (bank transfer / cash) — idempotent.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/invoices.py:148` |
| Operation ID | `record_payment_api_v1_invoices__invoice_id__record_payment_post` |

**Calls into**

- `backend/app/services/invoices_service.py:267` — `record_payment`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`InvoiceRecordPayment`](#invoicerecordpayment)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Invoice not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/invoices/{invoice_id}/void`

**Void Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/invoices.py:166` |
| Operation ID | `void_invoice_api_v1_invoices__invoice_id__void_post` |

**Calls into**

- `backend/app/services/invoices_service.py:357` — `void_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Invoice not found. |
| `409` | Invoice has payments. Record a refund instead.; Only open invoices can be voided. |

## POST `/api/v1/invoices/{invoice_id}/reopen`

**Reopen Invoice**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `issue_invoices` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/invoices.py:178` |
| Operation ID | `reopen_invoice_api_v1_invoices__invoice_id__reopen_post` |

**Calls into**

- `backend/app/services/invoices_service.py:373` — `reopen_invoice`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__invoices__InvoiceOut`](#app-schemas-invoices-invoiceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Invoice not found. |
| `409` | Only voided invoices can be reopened. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### InvoiceIssue

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `contract_id` | `string` | yes |  | Contract Id |

### InvoicePaymentOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `invoice_id` | `string` | yes |  | Invoice Id |
| `method` | `string` | yes |  | Method |
| `amount` | `number` | yes |  | Amount |
| `currency` | `string` | yes |  | Currency |
| `note` | `string`? | yes |  | Note |
| `paid_at` | `string` (date-time) | yes |  | Paid At |

### InvoiceRecordPayment

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `method` | `string` | yes |  | Method |
| `amount` | `number`? | no |  | Amount |
| `note` | `string`? | no |  | Note |
| `paid_on` | `string` (date)? | no |  | Paid On |

### app__schemas__invoices__InvoiceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `invoice_number` | `string` | yes |  | Invoice Number |
| `company_id` | `string` | yes |  | Company Id |
| `company_name` | `string`? | no |  | Company Name |
| `contract_id` | `string`? | yes |  | Contract Id |
| `issue_date` | `string` (date) | yes |  | Issue Date |
| `due_date` | `string` (date) | yes |  | Due Date |
| `status` | `string` | yes |  | Status |
| `subtotal` | `number` | yes |  | Subtotal |
| `tax_amount` | `number` | yes |  | Tax Amount |
| `total` | `number` | yes |  | Total |
| `currency` | `string` | yes |  | Currency |
| `line_items` | object[] | no | `[]` | Line Items |
| `notes` | `string`? | yes |  | Notes |
| `paid_amount` | `number` | no | `0.0` | Paid Amount |
| `paid_at` | `string` (date-time)? | yes |  | Paid At |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
