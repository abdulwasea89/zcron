# Inbox Channels API

> Generated from `backend/app/api/v1/routes/inbox_channels.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

3 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/inbox/channels` | List Channels |
| PUT | `/api/v1/inbox/channels/{channel}` | Connect Channel |
| DELETE | `/api/v1/inbox/channels/{channel}` | Disconnect Channel |

---

## GET `/api/v1/inbox/channels`

**List Channels**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/inbox_channels.py:16` |
| Operation ID | `list_channels_api_v1_inbox_channels_get` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:353` — `list_connections`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## PUT `/api/v1/inbox/channels/{channel}`

**Connect Channel**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/inbox_channels.py:24` |
| Operation ID | `connect_channel_api_v1_inbox_channels__channel__put` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:388` — `connect`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `channel` | path | `string` | yes |  |

**Request body** (`application/json`): [`InboxChannelConnectIn`](#inboxchannelconnectin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## DELETE `/api/v1/inbox/channels/{channel}`

**Disconnect Channel**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/inbox_channels.py:34` |
| Operation ID | `disconnect_channel_api_v1_inbox_channels__channel__delete` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:450` — `disconnect`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `channel` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `204` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### InboxChannelConnectIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `credentials` | object | yes |  | Credentials |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
