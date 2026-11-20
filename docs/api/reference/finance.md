# Finance API

> Generated from `backend/app/api/v1/routes/finance.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

7 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/finance/operating-report` | Operating Report |
| GET | `/api/v1/finance/disputes` | List Disputes |
| POST | `/api/v1/finance/disputes/{dispute_id}/evidence` | Submit Dispute Evidence |
| POST | `/api/v1/finance/disputes/{dispute_id}/evidence-file` | Upload Dispute Evidence File |
| GET | `/api/v1/finance/payments.csv` | Export Payments |
| GET | `/api/v1/finance/refunds.csv` | Export Refunds |
| GET | `/api/v1/finance/payments/{payment_id}/evidence.zip` | Payment Evidence |

---

## GET `/api/v1/finance/operating-report`

**Operating Report**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/finance.py:83` |
| Operation ID | `operating_report_api_v1_finance_operating_report_get` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date) | yes |  |
| `date_to` | query | `string` (date) | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/finance/disputes`

**List Disputes**

List recent disputes from the gym's own Stripe Connect account.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/finance.py:138` |
| Operation ID | `list_disputes_api_v1_finance_disputes_get` |

**Calls into**

- `backend/app/integrations/stripe_connect.py:231` — `StripeConnect.list_disputes`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/finance/disputes/{dispute_id}/evidence`

**Submit Dispute Evidence**

Stage or submit evidence to Stripe from the gym's Connect account.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `process_refunds` |
| Handler | `backend/app/api/v1/routes/finance.py:183` |
| Operation ID | `submit_dispute_evidence_api_v1_finance_disputes__dispute_id__evidence_post` |

**Calls into**

- `backend/app/integrations/stripe_connect.py:238` — `StripeConnect.retrieve_dispute`
- `backend/app/integrations/stripe_connect.py:244` — `StripeConnect.submit_dispute_evidence`
- `backend/app/integrations/stripe_connect.py:270` — `StripeConnect.retrieve_dispute_evidence_file`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:126` — `fail`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `dispute_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`DisputeEvidenceRequest`](#disputeevidencerequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/finance/disputes/{dispute_id}/evidence-file`

**Upload Dispute Evidence File**

Upload one PDF or image to the gym's connected Stripe account.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `process_refunds` |
| Handler | `backend/app/api/v1/routes/finance.py:263` |
| Operation ID | `upload_dispute_evidence_file_api_v1_finance_disputes__dispute_id__evidence_file_post` |

**Calls into**

- `backend/app/integrations/stripe_connect.py:238` — `StripeConnect.retrieve_dispute`
- `backend/app/integrations/stripe_connect.py:257` — `StripeConnect.upload_dispute_evidence_file`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `dispute_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`multipart/form-data`): [`Body_upload_dispute_evidence_file_api_v1_finance_disputes__dispute_id__evidence_file_post`](#body-upload-dispute-evidence-file-api-v1-finance-disputes-dispute-id-evidence-file-post)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/finance/payments.csv`

**Export Payments**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/finance.py:340` |
| Operation ID | `export_payments_api_v1_finance_payments_csv_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date) | yes |  |
| `date_to` | query | `string` (date) | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/finance/refunds.csv`

**Export Refunds**

Export dated refund movements for bookkeeping reconciliation.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/finance.py:380` |
| Operation ID | `export_refunds_api_v1_finance_refunds_csv_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date) | yes |  |
| `date_to` | query | `string` (date) | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/finance/payments/{payment_id}/evidence.zip`

**Payment Evidence**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/finance.py:423` |
| Operation ID | `payment_evidence_api_v1_finance_payments__payment_id__evidence_zip_get` |

**Calls into**

- `backend/app/core/security.py:65` — `now_utc`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

---

## Schemas

### Body_upload_dispute_evidence_file_api_v1_finance_disputes__dispute_id__evidence_file_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `file` | `string` | yes |  | File |

### DisputeEvidenceRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `customer_name` | `string`? | no |  | Customer Name |
| `customer_email_address` | `string`? | no |  | Customer Email Address |
| `customer_communication` | `string`? | no |  | Customer Communication |
| `product_description` | `string`? | no |  | Product Description |
| `service_date` | `string`? | no |  | Service Date |
| `access_activity_log` | `string`? | no |  | Access Activity Log |
| `refund_policy` | `string`? | no |  | Refund Policy |
| `refund_policy_disclosure` | `string`? | no |  | Refund Policy Disclosure |
| `cancellation_policy` | `string`? | no |  | Cancellation Policy |
| `cancellation_policy_disclosure` | `string`? | no |  | Cancellation Policy Disclosure |
| `uncategorized_text` | `string`? | no |  | Uncategorized Text |
| `uncategorized_file` | `string`? | no |  | Uncategorized File |
| `submit` | `boolean` | no | `False` | Submit |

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
