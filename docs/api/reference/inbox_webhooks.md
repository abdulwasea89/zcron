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

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:149` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/telegram`

**Telegram Inbound**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:171` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/line`

**Line Inbound**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:197` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/twilio/status`

**Twilio Status**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:231` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/twilio/voice`

**Twilio Voice**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:276` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/twilio/voice/status`

**Twilio Voice Status**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:295` |
| Operation ID | `twilio_voice_status_api_v1_inbox_webhooks__org_id__twilio_voice_status_post` |

**Calls into**

- `backend/app/core/security.py:65` — `now_utc`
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

## GET `/api/v1/inbox/webhooks/{org_id}/meta/{channel}`

**Meta Verify**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:375` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/meta/{channel}`

**Meta Inbound**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:388` |
| Operation ID | `meta_inbound_api_v1_inbox_webhooks__org_id__meta__channel__post` |

**Calls into**

- `backend/app/core/constants.py:228` — `Channel`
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

## GET `/api/v1/inbox/webhooks/{org_id}/wechat`

**Wechat Verify**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:439` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/wechat`

**Wechat Inbound**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:451` |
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

## POST `/api/v1/inbox/webhooks/{org_id}/resend`

**Resend Inbound**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:470` |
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

## POST `/api/v1/inbox/webhooks/resend/status`

**Resend Delivery Status**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/inbox_webhooks.py:564` |
| Operation ID | `resend_delivery_status_api_v1_inbox_webhooks_resend_status_post` |

**Calls into**

- `backend/app/core/security.py:65` — `now_utc`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |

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
