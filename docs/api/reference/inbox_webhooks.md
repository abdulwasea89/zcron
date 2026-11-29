# Inbox Webhooks API

> Generated from `backend/app/api/v1/routes/inbox_webhooks.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

12 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| POST | `/api/v1/inbox/webhooks/{org_id}/twilio` | Twilio Inbound |
| POST | `/api/v1/inbox/webhooks/{org_id}/telegram` | Telegram Inbound |
| POST | `/api/v1/inbox/webhooks/{org_id}/line` | Line Inbound |
| POST | `/api/v1/inbox/webhooks/{org_id}/twilio/status` | Twilio Status |
| POST | `/api/v1/inbox/webhooks/{org_id}/twilio/voice` | Twilio Voice |
| POST | `/api/v1/inbox/webhooks/{org_id}/twilio/voice/status` | Twilio Voice Status |
| GET | `/api/v1/inbox/webhooks/{org_id}/meta/{channel}` | Meta Verify |
| POST | `/api/v1/inbox/webhooks/{org_id}/meta/{channel}` | Meta Inbound |
| GET | `/api/v1/inbox/webhooks/{org_id}/wechat` | Wechat Verify |
| POST | `/api/v1/inbox/webhooks/{org_id}/wechat` | Wechat Inbound |
| POST | `/api/v1/inbox/webhooks/{org_id}/resend` | Resend Inbound |
| POST | `/api/v1/inbox/webhooks/resend/status` | Resend Delivery Status |

---

## POST `/api/v1/inbox/webhooks/{org_id}/twilio`

**Twilio Inbound**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:150` |
| Operation ID | `twilio_inbound_api_v1_inbox_webhooks__org_id__twilio_post` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`
- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | Invalid provider signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | Public inbox webhook URL is not configured. |

## POST `/api/v1/inbox/webhooks/{org_id}/telegram`

**Telegram Inbound**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:172` |
| Operation ID | `telegram_inbound_api_v1_inbox_webhooks__org_id__telegram_post` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:41` — `decrypt_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`
- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid Telegram update. |
| `403` | Invalid provider signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | INBOX_ENCRYPTION_KEY is invalid.; Inbox credential encryption is not configured. Set INBOX_ENCRYPTION_KEY in the backend environment. |

## POST `/api/v1/inbox/webhooks/{org_id}/line`

**Line Inbound**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:198` |
| Operation ID | `line_inbound_api_v1_inbox_webhooks__org_id__line_post` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:41` — `decrypt_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`
- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |
| `hook` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid LINE event. |
| `403` | Invalid provider signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | INBOX_ENCRYPTION_KEY is invalid.; Inbox credential encryption is not configured. Set INBOX_ENCRYPTION_KEY in the backend environment. |

## POST `/api/v1/inbox/webhooks/{org_id}/twilio/status`

**Twilio Status**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:232` |
| Operation ID | `twilio_status_api_v1_inbox_webhooks__org_id__twilio_status_post` |

**Calls into**

- `backend/app/realtime/events.py:46` — `inbox_changed`
- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | Invalid provider signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | Public inbox webhook URL is not configured. |

## POST `/api/v1/inbox/webhooks/{org_id}/twilio/voice`

**Twilio Voice**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:277` |
| Operation ID | `twilio_voice_api_v1_inbox_webhooks__org_id__twilio_voice_post` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | Invalid provider signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | Call forwarding is not configured for this workspace.; Public inbox webhook URL is not configured. |

## POST `/api/v1/inbox/webhooks/{org_id}/twilio/voice/status`

**Twilio Voice Status**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:296` |
| Operation ID | `twilio_voice_status_api_v1_inbox_webhooks__org_id__twilio_voice_status_post` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/models/staff.py:42` — `Task`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`
- `backend/app/services/leads_service.py:509` — `log_missed_call`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `403` | Invalid provider signature. |
| `404` | Lead not found.; Workspace not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | Public inbox webhook URL is not configured. |

## GET `/api/v1/inbox/webhooks/{org_id}/meta/{channel}`

**Meta Verify**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:376` |
| Operation ID | `meta_verify_api_v1_inbox_webhooks__org_id__meta__channel__get` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |
| `channel` | path | `string` | yes |  |
| `hook` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | Invalid webhook verification token. |
| `404` | Unknown Meta inbox channel. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |

## POST `/api/v1/inbox/webhooks/{org_id}/meta/{channel}`

**Meta Inbound**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:389` |
| Operation ID | `meta_inbound_api_v1_inbox_webhooks__org_id__meta__channel__post` |

**Calls into**

- `backend/app/core/constants.py:234` — `Channel`
- `backend/app/realtime/events.py:14` — `publish`
- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`
- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |
| `channel` | path | `string` | yes |  |
| `hook` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid Meta changes.; Invalid Meta event. |
| `403` | Invalid provider signature. |
| `404` | Unknown Meta inbox channel.; Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |

## GET `/api/v1/inbox/webhooks/{org_id}/wechat`

**Wechat Verify**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:440` |
| Operation ID | `wechat_verify_api_v1_inbox_webhooks__org_id__wechat_get` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:41` — `decrypt_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |
| `hook` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | Invalid WeChat signature.; Invalid webhook token. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | INBOX_ENCRYPTION_KEY is invalid.; Inbox credential encryption is not configured. Set INBOX_ENCRYPTION_KEY in the backend environment. |

## POST `/api/v1/inbox/webhooks/{org_id}/wechat`

**Wechat Inbound**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:452` |
| Operation ID | `wechat_inbound_api_v1_inbox_webhooks__org_id__wechat_post` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:41` — `decrypt_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`
- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |
| `hook` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid WeChat XML message. |
| `403` | Invalid WeChat signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | INBOX_ENCRYPTION_KEY is invalid.; Inbox credential encryption is not configured. Set INBOX_ENCRYPTION_KEY in the backend environment. |

## POST `/api/v1/inbox/webhooks/{org_id}/resend`

**Resend Inbound**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:471` |
| Operation ID | `resend_inbound_api_v1_inbox_webhooks__org_id__resend_post` |

**Calls into**

- `backend/app/realtime/events.py:46` — `inbox_changed`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/inbox_channels_service.py:41` — `decrypt_credentials`
- `backend/app/services/inbox_channels_service.py:472` — `get_connection`
- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid Resend event. |
| `403` | Invalid Resend webhook signature. |
| `404` | Workspace not found. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | Could not retrieve the received email content from Resend.; INBOX_ENCRYPTION_KEY is invalid.; Inbox credential encryption is not configured. Set INBOX_ENCRYPTION_KEY in the backend environment. |

## POST `/api/v1/inbox/webhooks/resend/status`

**Resend Delivery Status**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:566` |
| Operation ID | `resend_delivery_status_api_v1_inbox_webhooks_resend_status_post` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid Resend event. |
| `403` | Invalid Resend webhook signature. |
| `503` | Email delivery status webhook is not configured. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
