# Celebrations API

> Generated from `backend/app/api/v1/routes/celebrations.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

3 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/celebrations/upcoming` | Upcoming |
| GET | `/api/v1/celebrations/recent` | Recent |
| POST | `/api/v1/celebrations/run` | Run Now |

---

## GET `/api/v1/celebrations/upcoming`

**Upcoming**

Birthdays and anniversaries in the next ``days`` days, soonest first. _(from `celebrations_service.upcoming`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/celebrations.py:17` |
| Operation ID | `upcoming_api_v1_celebrations_upcoming_get` |

**Calls into**

- `backend/app/schemas/celebrations.py:19` — `UpcomingCelebrationOut`
- `backend/app/services/celebrations_service.py:231` — `upcoming`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `days` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`UpcomingCelebrationOut`](#upcomingcelebrationout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/celebrations/recent`

**Recent**

Recently acknowledged celebrations, newest first. _(from `celebrations_service.recent`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/celebrations.py:27` |
| Operation ID | `recent_api_v1_celebrations_recent_get` |

**Calls into**

- `backend/app/schemas/celebrations.py:10` — `CelebrationOut`
- `backend/app/services/celebrations_service.py:274` — `recent`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CelebrationOut`](#celebrationout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/celebrations/run`

**Run Now**

Run today's celebrations on demand (idempotent).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/celebrations.py:37` |
| Operation ID | `run_now_api_v1_celebrations_run_post` |

**Calls into**

- `backend/app/services/celebrations_service.py:144` — `run_sweep`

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

### CelebrationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string`? | no |  | Name |
| `kind` | `string` | yes |  | Kind |
| `key` | `string` | yes |  | Key |
| `title` | `string` | yes |  | Title |
| `sent_at` | `string` (date-time) | yes |  | Sent At |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### UpcomingCelebrationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string`? | no |  | Name |
| `kind` | `string` | yes |  | Kind |
| `on` | `string` (date) | yes |  | On |
| `days_away` | `integer` | yes |  | Days Away |
| `detail` | `string`? | no |  | Detail |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
