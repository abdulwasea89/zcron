# Ladder API

> Generated from `backend/app/api/v1/routes/ladder.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

5 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/inactivity-ladder/config` | Get Config |
| GET | `/api/v1/inactivity-ladder/roster` | Roster |
| PATCH | `/api/v1/inactivity-ladder/config/{day}` | Update Rung |
| GET | `/api/v1/inactivity-ladder/members/{member_id}` | Member Ladder |
| POST | `/api/v1/inactivity-ladder/members/{member_id}/rungs/{day}/complete` | Complete Rung |

---

## GET `/api/v1/inactivity-ladder/config`

**Get Config**

The org's ladder, seeding the defaults on first access. _(from `inactivity_ladder_service.get_config`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/ladder.py:38` |
| Operation ID | `get_config_api_v1_inactivity_ladder_config_get` |

**Calls into**

- `backend/app/services/inactivity_ladder_service.py:104` — `get_config`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LadderRungOut`](#ladderrungout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/inactivity-ladder/roster`

**Roster**

Current inactivity episodes for active members, with their rung state.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/ladder.py:46` |
| Operation ID | `roster_api_v1_inactivity_ladder_roster_get` |

**Calls into**

- `backend/app/schemas/ladder.py:42` — `MemberLadderOut`
- `backend/app/services/inactivity_ladder_service.py:405` — `ladder_roster`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberLadderOut`](#memberladderout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## PATCH `/api/v1/inactivity-ladder/config/{day}`

**Update Rung**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/ladder.py:55` |
| Operation ID | `update_rung_api_v1_inactivity_ladder_config__day__patch` |

**Calls into**

- `backend/app/services/inactivity_ladder_service.py:140` — `update_rung`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `day` | path | `integer` | yes |  |

**Request body** (`application/json`): [`LadderRungUpdateIn`](#ladderrungupdatein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LadderRungOut`](#ladderrungout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | No ladder rung on that day. |

## GET `/api/v1/inactivity-ladder/members/{member_id}`

**Member Ladder**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/ladder.py:76` |
| Operation ID | `member_ladder_api_v1_inactivity_ladder_members__member_id__get` |

**Calls into**

- `backend/app/schemas/ladder.py:42` — `MemberLadderOut`
- `backend/app/services/inactivity_ladder_service.py:347` — `member_ladder`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberLadderOut`](#memberladderout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this organization. |

## POST `/api/v1/inactivity-ladder/members/{member_id}/rungs/{day}/complete`

**Complete Rung**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/ladder.py:85` |
| Operation ID | `complete_rung_api_v1_inactivity_ladder_members__member_id__rungs__day__complete_post` |

**Calls into**

- `backend/app/schemas/ladder.py:42` — `MemberLadderOut`
- `backend/app/services/inactivity_ladder_service.py:347` — `member_ladder`
- `backend/app/services/inactivity_ladder_service.py:484` — `complete_rung`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `day` | path | `integer` | yes |  |
| `skip` | query | `boolean` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberLadderOut`](#memberladderout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this organization.; That rung has not fired for this member. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LadderRungOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `day` | `integer` | yes |  | Day |
| `code` | `string` | yes |  | Code |
| `name` | `string` | yes |  | Name |
| `member_action` | `string`? | no |  | Member Action |
| `staff_action` | `string`? | no |  | Staff Action |
| `email_subject` | `string`? | no |  | Email Subject |
| `email_body` | `string`? | no |  | Email Body |
| `is_active` | `boolean` | no | `True` | Is Active |

### LadderRungUpdateIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_action` | `string`? | no |  | Member Action |
| `staff_action` | `string`? | no |  | Staff Action |
| `email_subject` | `string`? | no |  | Email Subject |
| `email_body` | `string`? | no |  | Email Body |
| `is_active` | `boolean`? | no |  | Is Active |

### MemberLadderOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string`? | no |  | Name |
| `status` | `string` | yes |  | Status |
| `days_inactive` | `integer`? | no |  | Days Inactive |
| `rungs` | [`MemberLadderRungOut`](#memberladderrungout)[] | yes |  | Rungs |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### MemberLadderRungOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `day` | `integer` | yes |  | Day |
| `code` | `string` | yes |  | Code |
| `name` | `string` | yes |  | Name |
| `member_action` | `string`? | no |  | Member Action |
| `staff_action` | `string`? | no |  | Staff Action |
| `is_active` | `boolean` | no | `True` | Is Active |
| `due` | `boolean` | no | `False` | Due |
| `fired_at` | `string` (date-time)? | no |  | Fired At |
| `status` | `string`? | no |  | Status |
| `channel` | `string`? | no |  | Channel |
