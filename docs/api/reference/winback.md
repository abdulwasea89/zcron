# Winback API

> Generated from `backend/app/api/v1/routes/winback.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

5 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/win-back/lapsed` | Lapsed |
| GET | `/api/v1/win-back/summary` | Summary |
| POST | `/api/v1/win-back/campaign` | Campaign |
| POST | `/api/v1/win-back/members/{member_id}/recovered` | Mark Recovered |
| POST | `/api/v1/win-back/members/{member_id}/lost` | Mark Lost |

---

## GET `/api/v1/win-back/lapsed`

**Lapsed**

Expired / cancelled members with their last-visit and last-outreach info. _(from `winback_service.lapsed_members`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/winback.py:22` |
| Operation ID | `lapsed_api_v1_win_back_lapsed_get` |

**Calls into**

- `backend/app/schemas/winback.py:10` — `LapsedMemberOut`
- `backend/app/services/winback_service.py:55` — `lapsed_members`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LapsedMemberOut`](#lapsedmemberout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/win-back/summary`

**Summary**

Win-back performance: contacted, recovered, revenue won back. _(from `winback_service.summary`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/winback.py:30` |
| Operation ID | `summary_api_v1_win_back_summary_get` |

**Calls into**

- `backend/app/schemas/winback.py:35` — `WinBackSummaryOut`
- `backend/app/services/winback_service.py:260` — `summary`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`WinBackSummaryOut`](#winbacksummaryout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/win-back/campaign`

**Campaign**

Send the win-back offer to lapsed members not contacted recently. _(from `winback_service.run_campaign`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/winback.py:38` |
| Operation ID | `campaign_api_v1_win_back_campaign_post` |

**Calls into**

- `backend/app/schemas/winback.py:30` — `CampaignResult`
- `backend/app/services/winback_service.py:108` — `run_campaign`

**Request body** (`application/json`): [`CampaignIn`](#campaignin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignResult`](#campaignresult) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/win-back/members/{member_id}/recovered`

**Mark Recovered**

Resolve a member's latest open win-back when they reactivate. _(from `winback_service.mark_recovered`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/winback.py:55` |
| Operation ID | `mark_recovered_api_v1_win_back_members__member_id__recovered_post` |

**Calls into**

- `backend/app/services/winback_service.py:191` — `mark_recovered`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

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

## POST `/api/v1/win-back/members/{member_id}/lost`

**Mark Lost**

Mark a member's open outreach lost (manual). _(from `winback_service.close_attempt`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/winback.py:64` |
| Operation ID | `mark_lost_api_v1_win_back_members__member_id__lost_post` |

**Calls into**

- `backend/app/services/winback_service.py:229` — `close_attempt`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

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

### CampaignIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `offer_text` | `string`? | no |  | Offer Text |
| `cooldown_days` | `integer` | no | `30` | Cooldown Days |
| `limit` | `integer` | no | `200` | Limit |

### CampaignResult

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `targeted` | `integer` | yes |  | Targeted |
| `sent` | `integer` | yes |  | Sent |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LapsedMemberOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string`? | no |  | Name |
| `email` | `string` | yes |  | Email |
| `status` | `string` | yes |  | Status |
| `last_visit_at` | `string` (date-time)? | no |  | Last Visit At |
| `days_since_last_visit` | `integer`? | no |  | Days Since Last Visit |
| `win_back_status` | `string`? | no |  | Win Back Status |
| `contacted_at` | `string` (date-time)? | no |  | Contacted At |
| `can_contact` | `boolean` | no | `True` | Can Contact |
| `email_opt_in` | `boolean` | no | `False` | Email Opt In |
| `in_app_opt_in` | `boolean` | no | `False` | In App Opt In |

### WinBackSummaryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `lapsed` | `integer` | yes |  | Lapsed |
| `contacted` | `integer` | yes |  | Contacted |
| `recovered` | `integer` | yes |  | Recovered |
| `recovery_rate` | `number` | yes |  | Recovery Rate |
| `recovered_revenue` | `number` | yes |  | Recovered Revenue |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
