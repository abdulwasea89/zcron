# Receipts API

> Generated from `backend/app/api/v1/routes/receipts.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

6 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| POST | `/api/v1/receipts/upload` | Upload Receipt |
| GET | `/api/v1/receipts/review-queue` | Review Queue |
| GET | `/api/v1/receipts/{receipt_id}/image` | Receipt Image |
| POST | `/api/v1/receipts/{receipt_id}/review` | Review Receipt |
| POST | `/api/v1/receipts/{receipt_id}/reverse` | Reverse Receipt |
| POST | `/api/v1/receipts/spot-audit/run` | Run Spot Audit |

---

## POST `/api/v1/receipts/upload`

**Upload Receipt**

Persist the upload, run the pipeline inline, return the scored receipt. _(from `receipts_service.upload_receipt`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `upload_receipt` |
| Handler | `backend/app/api/v1/routes/receipts.py:39` |
| Operation ID | `upload_receipt_api_v1_receipts_upload_post` |

**Calls into**

- `backend/app/services/receipts_service.py:45` — `upload_receipt`

**Request body** (`multipart/form-data`): [`Body_upload_receipt_api_v1_receipts_upload_post`](#body-upload-receipt-api-v1-receipts-upload-post)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ReceiptOut`](#receiptout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Membership not found.; Plan not found. |
| `413` | Image exceeds 10MB limit. |
| `422` | Empty image. |

## GET `/api/v1/receipts/review-queue`

**Review Queue**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `approve_cash_receipts` |
| Handler | `backend/app/api/v1/routes/receipts.py:54` |
| Operation ID | `review_queue_api_v1_receipts_review_queue_get` |

**Calls into**

- `backend/app/schemas/receipts.py:23` — `ReceiptReviewItem`
- `backend/app/services/receipts_service.py:87` — `flags_of`
- `backend/app/services/receipts_service.py:96` — `review_queue`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReceiptReviewItem`](#receiptreviewitem)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/receipts/{receipt_id}/image`

**Receipt Image**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `approve_cash_receipts` |
| Handler | `backend/app/api/v1/routes/receipts.py:83` |
| Operation ID | `receipt_image_api_v1_receipts__receipt_id__image_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `receipt_id` | path | `string` | yes |  |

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
| `404` | Receipt image not found. |

## POST `/api/v1/receipts/{receipt_id}/review`

**Review Receipt**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `approve_cash_receipts` |
| Handler | `backend/app/api/v1/routes/receipts.py:115` |
| Operation ID | `review_receipt_api_v1_receipts__receipt_id__review_post` |

**Calls into**

- `backend/app/services/receipts_service.py:109` — `review`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `receipt_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`ReceiptReviewAction`](#receiptreviewaction)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReceiptOut`](#receiptout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this workspace.; Plan not found.; Receipt not found.; Workspace not found. |
| `409` | Receipt is not awaiting review.; The receipt plan is unavailable in this workspace. |
| `422` | Confirm that funds settled in the bank or wallet before approving.; Enter the settled amount in the bank or wallet, with at most two decimal places.; Invalid action.; Plan pricing is invalid.; Promo code is invalid or expired.; The settled amount must match the current quote: … …. |

## POST `/api/v1/receipts/{receipt_id}/reverse`

**Reverse Receipt**

Admin reverses an auto-approval found bad on audit (Section 10.5/10.7). _(from `receipts_service.reverse_auto_approval`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `approve_cash_receipts` |
| Handler | `backend/app/api/v1/routes/receipts.py:131` |
| Operation ID | `reverse_receipt_api_v1_receipts__receipt_id__reverse_post` |

**Calls into**

- `backend/app/services/receipts_service.py:175` — `reverse_auto_approval`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `receipt_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`ReceiptReviewAction`](#receiptreviewaction)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReceiptOut`](#receiptout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Receipt not found. |
| `409` | Receipt was not auto-approved. |

## POST `/api/v1/receipts/spot-audit/run`

**Run Spot Audit**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/receipts.py:145` |
| Operation ID | `run_spot_audit_api_v1_receipts_spot_audit_run_post` |

**Calls into**

- `backend/app/workers/spot_audit.py:67` — `run_spot_audit`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | object |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

---

## Schemas

### Body_upload_receipt_api_v1_receipts_upload_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `file` | `string` | yes |  | File |
| `plan_id` | `string`? | no |  | Plan Id |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### ReceiptOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `plan_id` | `string`? | yes |  | Plan Id |
| `status` | `string` | yes |  | Status |
| `confidence_score` | `number`? | yes |  | Confidence Score |
| `auto_approved` | `boolean` | yes |  | Auto Approved |
| `is_duplicate` | `boolean` | yes |  | Is Duplicate |
| `extracted_amount` | `number`? | yes |  | Extracted Amount |
| `extracted_date` | `string`? | yes |  | Extracted Date |
| `extracted_payee` | `string`? | yes |  | Extracted Payee |
| `flags` | `string`[] | no | `[]` | Flags |
| `member_message` | `string` | yes |  | Member Message |

### ReceiptReviewAction

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `action` | `string` | yes |  | Action |
| `reason` | `string`? | no |  | Reason |
| `settlement_confirmed` | `boolean` | no | `False` | Settlement Confirmed |
| `verified_amount` | `number`? | no |  | Verified Amount |

### ReceiptReviewItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `plan_id` | `string`? | yes |  | Plan Id |
| `status` | `string` | yes |  | Status |
| `confidence_score` | `number`? | yes |  | Confidence Score |
| `extracted_amount` | `number`? | yes |  | Extracted Amount |
| `extracted_date` | `string`? | yes |  | Extracted Date |
| `extracted_payer` | `string`? | yes |  | Extracted Payer |
| `extracted_payee` | `string`? | yes |  | Extracted Payee |
| `extracted_txn_id` | `string`? | yes |  | Extracted Txn Id |
| `extracted_method` | `string`? | yes |  | Extracted Method |
| `is_duplicate` | `boolean` | yes |  | Is Duplicate |
| `flags` | `string`[] | no | `[]` | Flags |
| `original_image_url` | `string`? | yes |  | Original Image Url |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
