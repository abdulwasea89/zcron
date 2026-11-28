# Front Desk API

> Generated from `backend/app/api/v1/routes/front_desk.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

8 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/front-desk/summary` | Summary |
| GET | `/api/v1/front-desk/visitors` | List Visitors |
| POST | `/api/v1/front-desk/visitors` | Log Visitor |
| POST | `/api/v1/front-desk/visitors/{visitor_id}/check-out` | Check Out |
| GET | `/api/v1/front-desk/lockers` | List Lockers |
| POST | `/api/v1/front-desk/lockers` | Create Locker |
| POST | `/api/v1/front-desk/lockers/{locker_id}/assign` | Assign Locker |
| POST | `/api/v1/front-desk/lockers/{locker_id}/release` | Release Locker |

---

## GET `/api/v1/front-desk/summary`

**Summary**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:30` |
| Operation ID | `summary_api_v1_front_desk_summary_get` |

**Calls into**

- `backend/app/services/visitor_service.py:322` — `summary`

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

## GET `/api/v1/front-desk/visitors`

**List Visitors**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:38` |
| Operation ID | `list_visitors_api_v1_front_desk_visitors_get` |

**Calls into**

- `backend/app/services/visitor_service.py:193` — `list_visitors`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `day` | query | `string` (date)? | no |  |
| `in_only` | query | `boolean` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`VisitorOut`](#visitorout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/front-desk/visitors`

**Log Visitor**

Log a walk-in / day pass / guest. Day passes with a price take payment. _(from `visitor_service.log_visitor`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:48` |
| Operation ID | `log_visitor_api_v1_front_desk_visitors_post` |

**Calls into**

- `backend/app/services/visitor_service.py:77` — `log_visitor`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`VisitorLogIn`](#visitorlogin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`VisitorOut`](#visitorout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Host member not found. |
| `422` | Amount cannot be negative.; Visitor name is required. |

## POST `/api/v1/front-desk/visitors/{visitor_id}/check-out`

**Check Out**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:61` |
| Operation ID | `check_out_api_v1_front_desk_visitors__visitor_id__check_out_post` |

**Calls into**

- `backend/app/services/visitor_service.py:220` — `check_out`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `visitor_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`VisitorOut`](#visitorout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Visitor not found. |

## GET `/api/v1/front-desk/lockers`

**List Lockers**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:73` |
| Operation ID | `list_lockers_api_v1_front_desk_lockers_get` |

**Calls into**

- `backend/app/services/visitor_service.py:249` — `list_lockers`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LockerOut`](#lockerout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/front-desk/lockers`

**Create Locker**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:81` |
| Operation ID | `create_locker_api_v1_front_desk_lockers_post` |

**Calls into**

- `backend/app/services/visitor_service.py:258` — `create_locker`

**Request body** (`application/json`): [`LockerIn`](#lockerin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`LockerOut`](#lockerout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `409` | A locker with that number already exists. |
| `422` | Locker number is required. |

## POST `/api/v1/front-desk/lockers/{locker_id}/assign`

**Assign Locker**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:92` |
| Operation ID | `assign_locker_api_v1_front_desk_lockers__locker_id__assign_post` |

**Calls into**

- `backend/app/services/visitor_service.py:288` — `assign_locker`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `locker_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`LockerAssignIn`](#lockerassignin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LockerOut`](#lockerout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Locker not found. |
| `409` | Locker is already occupied. |

## POST `/api/v1/front-desk/lockers/{locker_id}/release`

**Release Locker**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_visitors` |
| Handler | `backend/app/api/v1/routes/front_desk.py:104` |
| Operation ID | `release_locker_api_v1_front_desk_lockers__locker_id__release_post` |

**Calls into**

- `backend/app/services/visitor_service.py:307` — `release_locker`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `locker_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LockerOut`](#lockerout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Locker not found. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LockerAssignIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `holder_label` | `string` | yes |  | Holder Label |
| `note` | `string`? | no |  | Note |

### LockerIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `number` | `string` | yes |  | Number |
| `note` | `string`? | no |  | Note |

### LockerOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `number` | `string` | yes |  | Number |
| `status` | `string` | yes |  | Status |
| `holder_label` | `string`? | no |  | Holder Label |
| `assigned_at` | `string` (date-time)? | no |  | Assigned At |
| `note` | `string`? | no |  | Note |

### VisitorLogIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `phone` | `string`? | no |  | Phone |
| `email` | `string`? | no |  | Email |
| `kind` | `string` | no | `'walk_in'` | Kind |
| `host_member_id` | `string`? | no |  | Host Member Id |
| `amount` | `number` | no | `0.0` | Amount |
| `method` | `string`? | no |  | Method |
| `note` | `string`? | no |  | Note |
| `locker_number` | `string`? | no |  | Locker Number |

### VisitorOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `phone` | `string`? | no |  | Phone |
| `email` | `string`? | no |  | Email |
| `kind` | `string` | yes |  | Kind |
| `host_member_id` | `string`? | no |  | Host Member Id |
| `host_name` | `string`? | no |  | Host Name |
| `amount` | `number` | yes |  | Amount |
| `method` | `string`? | no |  | Method |
| `paid` | `boolean` | yes |  | Paid |
| `locker_number` | `string`? | no |  | Locker Number |
| `note` | `string`? | no |  | Note |
| `checked_in_at` | `string` (date-time) | yes |  | Checked In At |
| `checked_out_at` | `string` (date-time)? | no |  | Checked Out At |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
