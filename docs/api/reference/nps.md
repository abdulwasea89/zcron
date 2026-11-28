# Nps API

> Generated from `backend/app/api/v1/routes/nps.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

6 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/nps/me` | My Surveys |
| POST | `/api/v1/nps/me/{survey_id}/respond` | Respond |
| GET | `/api/v1/nps/summary` | Summary |
| GET | `/api/v1/nps/responses` | Responses |
| GET | `/api/v1/nps/clusters` | Clusters |
| GET | `/api/v1/nps/members/{member_id}` | Member Surveys |

---

## GET `/api/v1/nps/me`

**My Surveys**

The current user's NPS surveys, open ones first.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/nps.py:48` |
| Operation ID | `my_surveys_api_v1_nps_me_get` |

**Calls into**

- `backend/app/schemas/nps.py:22` — `NpsMemberPayloadOut`
- `backend/app/services/nps_service.py:283` — `member_payload`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NpsMemberPayloadOut`](#npsmemberpayloadout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Member not found in this organization.; You are not a member of this gym. |

## POST `/api/v1/nps/me/{survey_id}/respond`

**Respond**

Submit a score (0-10) and optional comment for one of my surveys.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/nps.py:61` |
| Operation ID | `respond_api_v1_nps_me__survey_id__respond_post` |

**Calls into**

- `backend/app/schemas/nps.py:22` — `NpsMemberPayloadOut`
- `backend/app/services/nps_service.py:283` — `member_payload`
- `backend/app/services/nps_service.py:321` — `submit_response`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `survey_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`NpsRespondIn`](#npsrespondin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NpsMemberPayloadOut`](#npsmemberpayloadout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Member not found in this organization.; Survey not found for this member.; You are not a member of this gym. |
| `409` | This survey is no longer open. |
| `422` | Score must be between 0 and 10. |

## GET `/api/v1/nps/summary`

**Summary**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/nps.py:86` |
| Operation ID | `summary_api_v1_nps_summary_get` |

**Calls into**

- `backend/app/schemas/nps.py:47` — `NpsSummaryOut`
- `backend/app/services/nps_service.py:449` — `summary`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NpsSummaryOut`](#npssummaryout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/nps/responses`

**Responses**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/nps.py:94` |
| Operation ID | `responses_api_v1_nps_responses_get` |

**Calls into**

- `backend/app/schemas/nps.py:57` — `NpsResponseAdminOut`
- `backend/app/services/nps_service.py:503` — `responses`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `milestone` | query | [`NpsMilestone`](#npsmilestone)? | no |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NpsResponseAdminOut`](#npsresponseadminout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/nps/clusters`

**Clusters**

Group responses that carry a free-text comment by complaint theme. _(from `nps_service.clusters`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/nps.py:105` |
| Operation ID | `clusters_api_v1_nps_clusters_get` |

**Calls into**

- `backend/app/schemas/nps.py:70` — `NpsClusterOut`
- `backend/app/services/nps_service.py:548` — `clusters`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NpsClusterOut`](#npsclusterout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/nps/members/{member_id}`

**Member Surveys**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/nps.py:114` |
| Operation ID | `member_surveys_api_v1_nps_members__member_id__get` |

**Calls into**

- `backend/app/schemas/nps.py:22` — `NpsMemberPayloadOut`
- `backend/app/services/nps_service.py:579` — `member_surveys`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NpsMemberPayloadOut`](#npsmemberpayloadout) |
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

### NpsClusterOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `theme` | `string` | yes |  | Theme |
| `total` | `integer` | yes |  | Total |
| `detractors` | `integer` | yes |  | Detractors |
| `passives` | `integer` | yes |  | Passives |
| `promoters` | `integer` | yes |  | Promoters |
| `examples` | `string`[] | no |  | Examples |

### NpsMemberPayloadOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `eligible` | `boolean` | no | `True` | Eligible |
| `member_name` | `string`? | no |  | Member Name |
| `member_email` | `string`? | no |  | Member Email |
| `surveys` | [`NpsSurveyOut`](#npssurveyout)[] | no |  | Surveys |
| `next_milestone` | `string`? | no |  | Next Milestone |
| `days_until_next` | `integer`? | no |  | Days Until Next |

### NpsMilestone

Allowed values: `day_7`, `day_30`, `day_90`

### NpsRespondIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `score` | `integer` | yes |  | Score |
| `comment` | `string`? | no |  | Comment |

### NpsResponseAdminOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `member_email` | `string`? | no |  | Member Email |
| `milestone` | `string` | yes |  | Milestone |
| `score` | `integer` | yes |  | Score |
| `comment` | `string`? | no |  | Comment |
| `cluster_tag` | `string`? | no |  | Cluster Tag |
| `sent_at` | `string` (date-time) | yes |  | Sent At |
| `responded_at` | `string` (date-time)? | no |  | Responded At |

### NpsSummaryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `responded` | `integer` | no | `0` | Responded |
| `response_rate` | `number`? | no |  | Response Rate |
| `nps_score` | `number`? | no |  | Nps Score |
| `promoters` | `integer` | no | `0` | Promoters |
| `passives` | `integer` | no | `0` | Passives |
| `detractors` | `integer` | no | `0` | Detractors |
| `by_milestone` | [`NpsMilestoneStatsOut`](#npsmilestonestatsout)[] | no |  | By Milestone |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### NpsSurveyOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `milestone` | `string` | yes |  | Milestone |
| `status` | `string` | yes |  | Status |
| `open` | `boolean` | no | `False` | Open |
| `sent_at` | `string` (date-time) | yes |  | Sent At |
| `responded_at` | `string` (date-time)? | no |  | Responded At |
| `score` | `integer`? | no |  | Score |
| `comment` | `string`? | no |  | Comment |
| `cluster_tag` | `string`? | no |  | Cluster Tag |

### NpsMilestoneStatsOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `milestone` | `string` | yes |  | Milestone |
| `sent` | `integer` | yes |  | Sent |
| `responded` | `integer` | yes |  | Responded |
| `response_rate` | `number`? | no |  | Response Rate |
| `nps_score` | `number`? | no |  | Nps Score |
