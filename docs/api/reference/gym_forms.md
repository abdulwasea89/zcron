# Gym Forms API

> Generated from `backend/app/api/v1/routes/gym_forms.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

8 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/gym-forms/forms` | List Forms |
| POST | `/api/v1/gym-forms/forms` | Create Form |
| POST | `/api/v1/gym-forms/forms/{form_id}/versions` | Create Form Version |
| POST | `/api/v1/gym-forms/forms/{form_id}/archive` | Archive Form |
| GET | `/api/v1/gym-forms/collection-forms` | Collection Forms |
| POST | `/api/v1/gym-forms/members/{member_id}/acceptances` | Record Acceptance |
| GET | `/api/v1/gym-forms/members/{member_id}/acceptances` | Member Acceptances |
| GET | `/api/v1/gym-forms/acceptances/{acceptance_id}/evidence` | Acceptance Evidence |

---

## GET `/api/v1/gym-forms/forms`

**List Forms**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/gym_forms.py:41` |
| Operation ID | `list_forms_api_v1_gym_forms_forms_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymFormOut`](#gymformout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/gym-forms/forms`

**Create Form**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_forms.py:52` |
| Operation ID | `create_form_api_v1_gym_forms_forms_post` |

**Calls into**

- `backend/app/models/gym_form.py:13` — `GymForm`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Request body** (`application/json`): [`GymFormCreate`](#gymformcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`GymFormOut`](#gymformout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |

## POST `/api/v1/gym-forms/forms/{form_id}/versions`

**Create Form Version**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_forms.py:75` |
| Operation ID | `create_form_version_api_v1_gym_forms_forms__form_id__versions_post` |

**Calls into**

- `backend/app/models/gym_form.py:13` — `GymForm`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `form_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`GymFormCreate`](#gymformcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`GymFormOut`](#gymformout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Active form not found. |

## POST `/api/v1/gym-forms/forms/{form_id}/archive`

**Archive Form**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_forms.py:109` |
| Operation ID | `archive_form_api_v1_gym_forms_forms__form_id__archive_post` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `form_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymFormOut`](#gymformout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Active form not found. |

## GET `/api/v1/gym-forms/collection-forms`

**Collection Forms**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `collect_member_forms` |
| Handler | `backend/app/api/v1/routes/gym_forms.py:132` |
| Operation ID | `collection_forms_api_v1_gym_forms_collection_forms_get` |

**Calls into**

- `backend/app/schemas/gym_forms.py:38` — `GymFormOption`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymFormOption`](#gymformoption)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/gym-forms/members/{member_id}/acceptances`

**Record Acceptance**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `collect_member_forms` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/gym_forms.py:144` |
| Operation ID | `record_acceptance_api_v1_gym_forms_members__member_id__acceptances_post` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/models/gym_form.py:29` — `GymFormAcceptance`
- `backend/app/schemas/gym_forms.py:45` — `GymFormAcceptanceOut`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`multipart/form-data`): [`Body_record_acceptance_api_v1_gym_forms_members__member_id__acceptances_post`](#body-record-acceptance-api-v1-gym-forms-members-member-id-acceptances-post)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`GymFormAcceptanceOut`](#gymformacceptanceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Active form not found.; Member not found. |
| `409` | This member already has a signed copy of this form version. |
| `413` | Signed evidence must be 10MB or smaller. |
| `422` | Attach the signed form evidence.; Enter the name shown on the signed document.; Upload a valid PDF, PNG, JPEG, or WebP signed document. |

## GET `/api/v1/gym-forms/members/{member_id}/acceptances`

**Member Acceptances**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/gym_forms.py:215` |
| Operation ID | `member_acceptances_api_v1_gym_forms_members__member_id__acceptances_get` |

**Calls into**

- `backend/app/schemas/gym_forms.py:45` — `GymFormAcceptanceOut`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`GymFormAcceptanceOut`](#gymformacceptanceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found. |

## GET `/api/v1/gym-forms/acceptances/{acceptance_id}/evidence`

**Acceptance Evidence**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/gym_forms.py:246` |
| Operation ID | `acceptance_evidence_api_v1_gym_forms_acceptances__acceptance_id__evidence_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `acceptance_id` | path | `string` | yes |  |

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
| `404` | Signed evidence not found. |

---

## Schemas

### Body_record_acceptance_api_v1_gym_forms_members__member_id__acceptances_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `form_id` | `string` | yes |  | Form Id |
| `signed_by_name` | `string` | yes |  | Signed By Name |
| `file` | `string` | yes |  | File |

### GymFormAcceptanceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `form_title` | `string` | yes |  | Form Title |
| `form_type` | `string` | yes |  | Form Type |
| `form_version` | `integer` | yes |  | Form Version |
| `signed_by_name` | `string` | yes |  | Signed By Name |
| `recorded_at` | `string` (date-time) | yes |  | Recorded At |
| `collected_by` | `string` | yes |  | Collected By |
| `evidence_filename` | `string` | yes |  | Evidence Filename |
| `evidence_media_type` | `string` | yes |  | Evidence Media Type |
| `evidence_sha256` | `string` | yes |  | Evidence Sha256 |

### GymFormCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  | Title |
| `form_type` | enum(`waiver`, `health`) | yes |  | Form Type |
| `body` | `string` | yes |  | Body |

### GymFormOption

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `form_type` | `string` | yes |  | Form Type |
| `version` | `integer` | yes |  | Version |

### GymFormOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `form_key` | `string` | yes |  | Form Key |
| `title` | `string` | yes |  | Title |
| `form_type` | `string` | yes |  | Form Type |
| `version` | `integer` | yes |  | Version |
| `body` | `string` | yes |  | Body |
| `active` | `boolean` | yes |  | Active |
| `created_at` | `string` (date-time) | yes |  | Created At |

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
