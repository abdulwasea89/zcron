# Notifications API

> Generated from `backend/app/api/v1/routes/notifications.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

4 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/notifications` | List Notifications |
| GET | `/api/v1/notifications/unread-count` | Unread Count |
| POST | `/api/v1/notifications/read-all` | Read All |
| POST | `/api/v1/notifications/{notification_id}/read` | Read One |

---

## GET `/api/v1/notifications`

**List Notifications**

The user's alerts, newest first. Unread first keeps fresh items visible. _(from `notifications_service.list_notifications`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/notifications.py:41` |
| Operation ID | `list_notifications_api_v1_notifications_get` |

**Calls into**

- `backend/app/services/notifications_service.py:95` — `list_notifications`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NotificationOut`](#notificationout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## GET `/api/v1/notifications/unread-count`

**Unread Count**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/notifications.py:49` |
| Operation ID | `unread_count_api_v1_notifications_unread_count_get` |

**Calls into**

- `backend/app/schemas/notifications.py:21` — `UnreadCountOut`
- `backend/app/services/notifications_service.py:112` — `unread_count`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`UnreadCountOut`](#unreadcountout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## POST `/api/v1/notifications/read-all`

**Read All**

Mark every unread alert read. Returns the number marked. _(from `notifications_service.mark_all_read`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/notifications.py:57` |
| Operation ID | `read_all_api_v1_notifications_read_all_post` |

**Calls into**

- `backend/app/schemas/notifications.py:21` — `UnreadCountOut`
- `backend/app/services/notifications_service.py:139` — `mark_all_read`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`UnreadCountOut`](#unreadcountout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## POST `/api/v1/notifications/{notification_id}/read`

**Read One**

Mark one alert read. Returns None if it isn't the user's alert. _(from `notifications_service.mark_read`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/notifications.py:66` |
| Operation ID | `read_one_api_v1_notifications__notification_id__read_post` |

**Calls into**

- `backend/app/services/notifications_service.py:125` — `mark_read`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `notification_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`NotificationOut`](#notificationout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Notification not found. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### NotificationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `category` | `string` | yes |  | Category |
| `title` | `string` | yes |  | Title |
| `body` | `string` | yes |  | Body |
| `data` | object? | no |  | Data |
| `read` | `boolean` | yes |  | Read |
| `created_at` | `string` (date-time) | yes |  | Created At |

### UnreadCountOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `count` | `integer` | yes |  | Count |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
