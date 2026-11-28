# Retention API

> Generated from `backend/app/api/v1/routes/retention.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

8 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/retention/cases` | Retention Cases |
| PUT | `/api/v1/retention/cases/{member_id}` | Save Retention Case |
| GET | `/api/v1/retention/cases/{member_id}` | Open Retention Case |
| GET | `/api/v1/retention/summary` | Summary |
| GET | `/api/v1/retention/wins` | Wins |
| GET | `/api/v1/retention/at-risk` | At Risk |
| GET | `/api/v1/retention/drops` | Drops |
| GET | `/api/v1/retention/members/{member_id}` | Member Risk |

---

## GET `/api/v1/retention/cases`

**Retention Cases**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:26` |
| Operation ID | `retention_cases_api_v1_retention_cases_get` |

**Calls into**

- `backend/app/services/retention_cases_service.py:66` — `list_cases`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `include_closed` | query | `boolean` | no |  |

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

## PUT `/api/v1/retention/cases/{member_id}`

**Save Retention Case**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/retention.py:35` |
| Operation ID | `save_retention_case_api_v1_retention_cases__member_id__put` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/retention_cases_service.py:20` — `save_case`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`RetentionCaseUpdate`](#retentioncaseupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Member not found. |
| `409` | Open a case before recording its outcome.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; This member's open case changed. Reload it before saving. |
| `422` | Choose an active staff member in this gym.; Idempotency key reused with a different request body. |

## GET `/api/v1/retention/cases/{member_id}`

**Open Retention Case**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:54` |
| Operation ID | `open_retention_case_api_v1_retention_cases__member_id__get` |

**Calls into**

- `backend/app/services/retention_cases_service.py:66` — `list_cases`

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
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/retention/summary`

**Summary**

Headline retention numbers for the owner command centre. _(from `retention_service.retention_summary`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:64` |
| Operation ID | `summary_api_v1_retention_summary_get` |

**Calls into**

- `backend/app/schemas/retention.py:63` — `RetentionSummaryOut`
- `backend/app/services/retention_service.py:384` — `retention_summary`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`RetentionSummaryOut`](#retentionsummaryout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/retention/wins`

**Wins**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:72` |
| Operation ID | `wins_api_v1_retention_wins_get` |

**Calls into**

- `backend/app/services/retention_service.py:433` — `retention_wins`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`RetentionWinOut`](#retentionwinout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/retention/at-risk`

**At Risk**

Every at-risk member, highest score first. _(from `retention_service.risk_roster`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:81` |
| Operation ID | `at_risk_api_v1_retention_at_risk_get` |

**Calls into**

- `backend/app/schemas/retention.py:49` — `MemberRiskOut`
- `backend/app/services/retention_service.py:351` — `risk_roster`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `min_score` | query | `integer` | no |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberRiskOut`](#memberriskout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/retention/drops`

**Drops**

Members trending below their own attendance baseline (#33).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:94` |
| Operation ID | `drops_api_v1_retention_drops_get` |

**Calls into**

- `backend/app/schemas/retention.py:49` — `MemberRiskOut`
- `backend/app/services/retention_service.py:363` — `attendance_drops`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberRiskOut`](#memberriskout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/retention/members/{member_id}`

**Member Risk**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/retention.py:106` |
| Operation ID | `member_risk_api_v1_retention_members__member_id__get` |

**Calls into**

- `backend/app/schemas/retention.py:49` — `MemberRiskOut`
- `backend/app/services/retention_service.py:374` — `member_risk`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberRiskOut`](#memberriskout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this organization. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### MemberRiskOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string`? | no |  | Name |
| `phone` | `string`? | no |  | Phone |
| `status` | `string` | yes |  | Status |
| `score` | `integer` | yes |  | Score |
| `band` | `string` | yes |  | Band |
| `trend` | [`AttendanceTrendOut`](#attendancetrendout) | yes |  |  |
| `reasons` | [`RiskReasonOut`](#riskreasonout)[] | yes |  | Reasons |
| `days_since_last_visit` | `integer`? | no |  | Days Since Last Visit |
| `recent_weekly` | `number` | no | `0.0` | Recent Weekly |
| `baseline_weekly` | `number` | no | `0.0` | Baseline Weekly |

### RetentionCaseUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `case_id` | `string`? | no |  | Case Id |
| `next_action` | `string` | yes |  | Next Action |
| `assignee_member_id` | `string`? | no |  | Assignee Member Id |
| `due_at` | `string` (date-time)? | no |  | Due At |
| `outcome` | enum(`payment_received`, `returned`, `plan_changed`, `paused`, `declined`, `unreachable`, `completed`, `cancelled`)? | no |  | Outcome |

### RetentionSummaryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `scored` | `integer` | yes |  | Scored |
| `high` | `integer` | yes |  | High |
| `medium` | `integer` | yes |  | Medium |
| `low` | `integer` | yes |  | Low |
| `attendance_drops` | `integer` | yes |  | Attendance Drops |
| `silent` | `integer` | yes |  | Silent |
| `revenue_at_risk` | `number` | yes |  | Revenue At Risk |
| `revenue_at_risk_by_currency` | map<string, `number`> | no |  | Revenue At Risk By Currency |

### RetentionWinOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `kind` | `string` | yes |  | Kind |
| `payment_id` | `string`? | no |  | Payment Id |
| `lead_id` | `string`? | no |  | Lead Id |
| `member_id` | `string`? | yes |  | Member Id |
| `member_name` | `string` | yes |  | Member Name |
| `amount` | `number`? | no |  | Amount |
| `currency` | `string`? | no |  | Currency |
| `recovered_at` | `string` (date-time) | yes |  | Recovered At |
| `lead_source` | `string`? | no |  | Lead Source |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### AttendanceTrendOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `eligible` | `boolean` | yes |  | Eligible |
| `baseline_weekly` | `number` | yes |  | Baseline Weekly |
| `recent_weekly` | `number` | yes |  | Recent Weekly |
| `drop_ratio` | `number`? | no |  | Drop Ratio |
| `is_drop` | `boolean` | yes |  | Is Drop |
| `severity` | `string`? | no |  | Severity |
| `recent_visits` | `integer` | yes |  | Recent Visits |
| `baseline_visits` | `integer` | yes |  | Baseline Visits |
| `days_since_last_visit` | `integer`? | no |  | Days Since Last Visit |

### RiskReasonOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | yes |  | Code |
| `label` | `string` | yes |  | Label |
| `weight` | `integer` | yes |  | Weight |
