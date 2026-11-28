# Onboarding API

> Generated from `backend/app/api/v1/routes/onboarding.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

7 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/onboarding/me` | My Journey |
| POST | `/api/v1/onboarding/me/milestones/complete` | Complete My Milestone |
| GET | `/api/v1/onboarding/summary` | Summary |
| GET | `/api/v1/onboarding/members` | List Journeys |
| GET | `/api/v1/onboarding/members/{member_id}` | Member Journey |
| POST | `/api/v1/onboarding/members/{member_id}/milestones/complete` | Complete Member Milestone |
| POST | `/api/v1/onboarding/members/{member_id}/status` | Set Status |

---

## GET `/api/v1/onboarding/me`

**My Journey**

The current user's onboarding journey.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/onboarding.py:46` |
| Operation ID | `my_journey_api_v1_onboarding_me_get` |

**Calls into**

- `backend/app/schemas/onboarding.py:21` — `JourneyOut`
- `backend/app/services/onboarding_service.py:542` — `member_journey_payload`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneyOut`](#journeyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | This member has no onboarding journey.; You are not a member of this gym. |

## POST `/api/v1/onboarding/me/milestones/complete`

**Complete My Milestone**

Mark one of the current user's own milestones complete.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/onboarding.py:59` |
| Operation ID | `complete_my_milestone_api_v1_onboarding_me_milestones_complete_post` |

**Calls into**

- `backend/app/schemas/onboarding.py:21` — `JourneyOut`
- `backend/app/services/onboarding_service.py:445` — `complete_milestone`
- `backend/app/services/onboarding_service.py:542` — `member_journey_payload`

**Request body** (`application/json`): [`CompleteMilestoneIn`](#completemilestonein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneyOut`](#journeyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | That milestone has not been reached yet.; This member has no onboarding journey.; Unknown milestone.; You are not a member of this gym. |

## GET `/api/v1/onboarding/summary`

**Summary**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/onboarding.py:83` |
| Operation ID | `summary_api_v1_onboarding_summary_get` |

**Calls into**

- `backend/app/schemas/onboarding.py:41` — `JourneySummaryOut`
- `backend/app/services/onboarding_service.py:588` — `journey_summary`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneySummaryOut`](#journeysummaryout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/onboarding/members`

**List Journeys**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/onboarding.py:91` |
| Operation ID | `list_journeys_api_v1_onboarding_members_get` |

**Calls into**

- `backend/app/schemas/onboarding.py:21` — `JourneyOut`
- `backend/app/services/onboarding_service.py:570` — `list_journeys`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneyOut`](#journeyout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/onboarding/members/{member_id}`

**Member Journey**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/onboarding.py:100` |
| Operation ID | `member_journey_api_v1_onboarding_members__member_id__get` |

**Calls into**

- `backend/app/schemas/onboarding.py:21` — `JourneyOut`
- `backend/app/services/onboarding_service.py:542` — `member_journey_payload`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneyOut`](#journeyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | This member has no onboarding journey. |

## POST `/api/v1/onboarding/members/{member_id}/milestones/complete`

**Complete Member Milestone**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/onboarding.py:111` |
| Operation ID | `complete_member_milestone_api_v1_onboarding_members__member_id__milestones_complete_post` |

**Calls into**

- `backend/app/schemas/onboarding.py:21` — `JourneyOut`
- `backend/app/services/onboarding_service.py:445` — `complete_milestone`
- `backend/app/services/onboarding_service.py:542` — `member_journey_payload`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`CompleteMilestoneIn`](#completemilestonein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneyOut`](#journeyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | That milestone has not been reached yet.; This member has no onboarding journey.; Unknown milestone.; You are not a member of this gym. |

## POST `/api/v1/onboarding/members/{member_id}/status`

**Set Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/onboarding.py:133` |
| Operation ID | `set_status_api_v1_onboarding_members__member_id__status_post` |

**Calls into**

- `backend/app/schemas/onboarding.py:21` — `JourneyOut`
- `backend/app/services/onboarding_service.py:489` — `set_journey_status`
- `backend/app/services/onboarding_service.py:542` — `member_journey_payload`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`SetJourneyStatusIn`](#setjourneystatusin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`JourneyOut`](#journeyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | This member has no onboarding journey. |

---

## Schemas

### CompleteMilestoneIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | yes |  | Code |
| `notes` | `string`? | no |  | Notes |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### JourneyOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `status` | `string` | yes |  | Status |
| `started_at` | `string` (date-time) | yes |  | Started At |
| `completed_at` | `string` (date-time)? | no |  | Completed At |
| `current_day` | `integer` | yes |  | Current Day |
| `total_days` | `integer` | yes |  | Total Days |
| `assigned_trainer_id` | `string`? | no |  | Assigned Trainer Id |
| `visits_total` | `integer` | no | `0` | Visits Total |
| `visits_last_7d` | `integer` | no | `0` | Visits Last 7D |
| `classes_attended` | `integer` | no | `0` | Classes Attended |
| `at_risk` | `boolean` | no | `False` | At Risk |
| `note` | `string`? | no |  | Note |
| `milestones` | [`MilestoneOut`](#milestoneout)[] | no |  | Milestones |

### JourneySummaryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `total` | `integer` | yes |  | Total |
| `active` | `integer` | yes |  | Active |
| `completed` | `integer` | yes |  | Completed |
| `paused` | `integer` | yes |  | Paused |
| `at_risk` | `integer` | yes |  | At Risk |

### SetJourneyStatusIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `pause` | `boolean` | yes |  | Pause |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### MilestoneOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `day` | `integer` | yes |  | Day |
| `code` | `string` | yes |  | Code |
| `title` | `string` | yes |  | Title |
| `member_action` | `string`? | no |  | Member Action |
| `staff_action` | `string`? | no |  | Staff Action |
| `status` | `string` | yes |  | Status |
| `completed_at` | `string` (date-time)? | no |  | Completed At |
| `notes` | `string`? | no |  | Notes |
