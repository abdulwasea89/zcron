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

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |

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

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | This inbox channel cannot be connected yet. |
| `422` | Could not authenticate with this SMTP server.; Enable the member web chat before connecting it.; Enter a valid sender email address.; Enter the Facebook Page ID, Page access token, app secret, and webhook verify token.; Enter the Instagram access token, Instagram app secret, and webhook verify token.; Enter the LINE channel access token and channel secret.; Enter the Telegram bot token.; Enter the Twilio Account SID, Auth Token, and sender number.; Enter the WeChat App ID, App Secret, and webhook token.; Enter the gym call-forward number in international format, such as +14155550123.; Enter up to 20 numeric Facebook lead form IDs, separated by commas.; Instagram could not verify this access token. Use a long-lived Instagram User access token with instagram_business_manage_messages.; Instagram verified the account but would not subscribe it to message webhooks. Check the instagram_business_manage_messages permission.; LINE could not verify this channel access token.; Meta could not verify this Facebook Page ID and Page access token.; Meta verified the Page but would not subscribe it to messages. The Page token needs the pages_messaging and pages_manage_metadata permissions.; Provide complete SMTP credentials or a Resend API key, plus a sender email.; Resend could not verify this API key.; SMTP port must be a number.; Set INBOX_PUBLIC_WEBHOOK_BASE_URL to your public HTTPS API origin before connecting inbound messaging channels.; Telegram could not verify or configure this bot.; Telegram only delivers webhooks to ports 443, 80, 88, or 8443. Change INBOX_PUBLIC_WEBHOOK_BASE_URL before connecting Telegram.; The Facebook Page ID is numeric.; The Instagram account ID is numeric. Leave it blank to detect it from the token.; This access token belongs to a different Instagram account than the account ID entered.; This token does not belong to a Telegram bot.; Twilio could not verify these account credentials.; WeChat could not verify this Official Account. |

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

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | This inbox channel cannot be disconnected here. |
| `422` | Telegram could not verify or configure this bot. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |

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
