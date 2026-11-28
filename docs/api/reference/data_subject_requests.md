# Data Subject Requests API

> Generated from `backend/app/api/v1/routes/data_subject_requests.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

7 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/privacy/data-requests` | List Data Requests |
| POST | `/api/v1/privacy/data-requests` | Create Data Request |
| PUT | `/api/v1/privacy/data-requests/{request_id}/review` | Record Privacy Review |
| POST | `/api/v1/privacy/data-requests/{request_id}/decision` | Decide Data Request |
| GET | `/api/v1/privacy/members/{member_id}/consent` | Get Member Marketing Consent |
| PUT | `/api/v1/privacy/members/{member_id}/consent` | Update Member Marketing Consent |
| GET | `/api/v1/privacy/members/{member_id}/export` | Export Member Data |

---

## GET `/api/v1/privacy/data-requests`

**List Data Requests**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:65` |
| Operation ID | `list_data_requests_api_v1_privacy_data_requests_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`DataSubjectRequestOut`](#datasubjectrequestout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/privacy/data-requests`

**Create Data Request**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:79` |
| Operation ID | `create_data_request_api_v1_privacy_data_requests_post` |

**Calls into**

- `backend/app/models/data_subject_request.py:13` — `DataSubjectRequest`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`DataSubjectRequestCreate`](#datasubjectrequestcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`DataSubjectRequestOut`](#datasubjectrequestout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member account not found.; Member not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## PUT `/api/v1/privacy/data-requests/{request_id}/review`

**Record Privacy Review**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:119` |
| Operation ID | `record_privacy_review_api_v1_privacy_data_requests__request_id__review_put` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`PrivacyReviewUpdate`](#privacyreviewupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`DataSubjectRequestOut`](#datasubjectrequestout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Data request not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; This request is already closed. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/privacy/data-requests/{request_id}/decision`

**Decide Data Request**

Redact tenant profile data and revoke access while retaining ledger rows. _(from `privacy_service.erase_member_from_workspace`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:151` |
| Operation ID | `decide_data_request_api_v1_privacy_data_requests__request_id__decision_post` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/privacy_service.py:34` — `erase_member_from_workspace`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`DataSubjectRequestDecision`](#datasubjectrequestdecision)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`DataSubjectRequestOut`](#datasubjectrequestout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Data request not found.; Member account not found.; Member not found. |
| `409` | Begin erasure review and redact the workspace profile before closing this request.; Record linked-record, processor, and retention/backup review before closing erasure.; Record verified requester identity and authority before erasure.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; Staff accounts require a separate access and employment-record review.; This request is already closed. |
| `422` | Idempotency key reused with a different request body. |

## GET `/api/v1/privacy/members/{member_id}/consent`

**Get Member Marketing Consent**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:214` |
| Operation ID | `get_member_marketing_consent_api_v1_privacy_members__member_id__consent_get` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberMarketingConsentOut`](#membermarketingconsentout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found. |

## PUT `/api/v1/privacy/members/{member_id}/consent`

**Update Member Marketing Consent**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:229` |
| Operation ID | `update_member_marketing_consent_api_v1_privacy_members__member_id__consent_put` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`MemberMarketingConsentUpdate`](#membermarketingconsentupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberMarketingConsentOut`](#membermarketingconsentout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## GET `/api/v1/privacy/members/{member_id}/export`

**Export Member Data**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/data_subject_requests.py:278` |
| Operation ID | `export_member_data_api_v1_privacy_members__member_id__export_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only owners and managers can export member data.; This action is not permitted for your role. |
| `404` | Member account not found.; Member not found. |

---

## Schemas

### DataSubjectRequestCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `request_type` | enum(`access`, `export`, `correction`, `erasure`) | yes |  | Request Type |
| `note` | `string`? | no |  | Note |

### DataSubjectRequestDecision

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `status` | enum(`in_review`, `completed`, `rejected`) | yes |  | Status |
| `resolution_note` | `string`? | no |  | Resolution Note |

### DataSubjectRequestOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string` | yes |  | Member Name |
| `member_email` | `string` | yes |  | Member Email |
| `request_type` | `string` | yes |  | Request Type |
| `status` | `string` | yes |  | Status |
| `note` | `string`? | yes |  | Note |
| `resolution_note` | `string`? | yes |  | Resolution Note |
| `erasure_redacted_at` | `string` (date-time)? | yes |  | Erasure Redacted At |
| `review_checks` | object | no |  | Review Checks |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `resolved_at` | `string` (date-time)? | yes |  | Resolved At |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### MemberMarketingConsentOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `email` | `boolean` | yes |  | Email |
| `email_updated_at` | `string` (date-time)? | yes |  | Email Updated At |
| `sms` | `boolean` | yes |  | Sms |
| `sms_updated_at` | `string` (date-time)? | yes |  | Sms Updated At |
| `in_app` | `boolean` | yes |  | In App |
| `in_app_updated_at` | `string` (date-time)? | yes |  | In App Updated At |
| `whatsapp` | `boolean` | no | `False` | Whatsapp |
| `whatsapp_updated_at` | `string` (date-time)? | no |  | Whatsapp Updated At |

### MemberMarketingConsentUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `boolean` | yes |  | Email |
| `sms` | `boolean` | yes |  | Sms |
| `in_app` | `boolean` | yes |  | In App |
| `whatsapp` | `boolean`? | no |  | Whatsapp |

### PrivacyReviewUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `item` | enum(`identity`, `linked_records`, `processors`, `retention_backups`) | yes |  | Item |
| `outcome` | enum(`verified`, `not_applicable`) | yes |  | Outcome |
| `note` | `string` | yes |  | Note |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
