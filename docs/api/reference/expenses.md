# Expenses API

> Generated from `backend/app/api/v1/routes/expenses.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

6 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/expenses` | List Expenses |
| GET | `/api/v1/expenses/export.csv` | Export Expenses |
| POST | `/api/v1/expenses` | Create Expense |
| POST | `/api/v1/expenses/{expense_id}/receipt` | Attach Receipt |
| GET | `/api/v1/expenses/{expense_id}/receipt` | Download Receipt |
| POST | `/api/v1/expenses/{expense_id}/void` | Void Expense |

---

## GET `/api/v1/expenses`

**List Expenses**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Handler | `backend/app/api/v1/routes/expenses.py:41` |
| Operation ID | `list_expenses_api_v1_expenses_get` |

**Calls into**

- `backend/app/schemas/expenses.py:83` — `ExpenseListOut`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date)? | no |  |
| `date_to` | query | `string` (date)? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ExpenseListOut`](#expenselistout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `422` | End date must be on or after start date. |

## GET `/api/v1/expenses/export.csv`

**Export Expenses**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Handler | `backend/app/api/v1/routes/expenses.py:84` |
| Operation ID | `export_expenses_api_v1_expenses_export_csv_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date)? | no |  |
| `date_to` | query | `string` (date)? | no |  |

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
| `422` | End date must be on or after start date. |

## POST `/api/v1/expenses`

**Create Expense**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/expenses.py:131` |
| Operation ID | `create_expense_api_v1_expenses_post` |

**Calls into**

- `backend/app/models/operating_expense.py:14` — `OperatingExpense`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`ExpenseCreate`](#expensecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ExpenseOut`](#expenseout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Workspace not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/expenses/{expense_id}/receipt`

**Attach Receipt**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/expenses.py:174` |
| Operation ID | `attach_receipt_api_v1_expenses__expense_id__receipt_post` |

**Calls into**

- `backend/app/models/expense_receipt.py:11` — `ExpenseReceipt`
- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `expense_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`multipart/form-data`): [`Body_attach_receipt_api_v1_expenses__expense_id__receipt_post`](#body-attach-receipt-api-v1-expenses-expense-id-receipt-post)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Expense not found.; Receipt evidence not found. |
| `409` | Receipt evidence cannot be added to a voided expense.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; This expense already has receipt evidence. Original evidence cannot be overwritten. |
| `413` | Expense receipts must be 5MB or smaller. |
| `422` | Choose a receipt image.; Idempotency key reused with a different request body. |

## GET `/api/v1/expenses/{expense_id}/receipt`

**Download Receipt**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Handler | `backend/app/api/v1/routes/expenses.py:224` |
| Operation ID | `download_receipt_api_v1_expenses__expense_id__receipt_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `expense_id` | path | `string` | yes |  |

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
| `404` | Expense not found.; Receipt evidence not found. |

## POST `/api/v1/expenses/{expense_id}/void`

**Void Expense**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/expenses.py:250` |
| Operation ID | `void_expense_api_v1_expenses__expense_id__void_post` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `expense_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`ExpenseVoid`](#expensevoid)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Expense not found. |
| `409` | Expense is already voided.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

---

## Schemas

### Body_attach_receipt_api_v1_expenses__expense_id__receipt_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `file` | `string` | yes |  | File |

### ExpenseCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `category` | enum(`rent`, `payroll`, `utilities`, `equipment`, `marketing`, `maintenance`, `supplies`, `other`) | yes |  | Category |
| `description` | `string` | yes |  | Description |
| `vendor` | `string`? | no |  | Vendor |
| `amount` | `number` \| `string` | yes |  | Amount |
| `currency` | `string`? | no |  | Currency |
| `incurred_on` | `string` (date) | yes |  | Incurred On |

### ExpenseListOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | [`ExpenseOut`](#expenseout)[] | yes |  | Items |
| `totals_by_currency` | map<string, `string`> | yes |  | Totals By Currency |

### ExpenseOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `category` | `string` | yes |  | Category |
| `description` | `string` | yes |  | Description |
| `vendor` | `string`? | yes |  | Vendor |
| `amount` | `string` | yes |  | Amount |
| `currency` | `string` | yes |  | Currency |
| `incurred_on` | `string` (date) | yes |  | Incurred On |
| `created_by` | `string` | yes |  | Created By |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `voided_at` | `string` (date-time)? | yes |  | Voided At |
| `void_reason` | `string`? | yes |  | Void Reason |
| `has_receipt` | `boolean` | no | `False` | Has Receipt |

### ExpenseVoid

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `reason` | `string` | yes |  | Reason |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
