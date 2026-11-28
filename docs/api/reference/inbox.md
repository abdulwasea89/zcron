# Inbox API

> Generated from `backend/app/api/v1/routes/inbox.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

13 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/inbox/public/{org_code}` | Public Chat Info |
| POST | `/api/v1/inbox/public/{org_code}/conversations` | Public Chat Start |
| GET | `/api/v1/inbox/public/conversations/{conversation_id}` | Public Chat Read |
| POST | `/api/v1/inbox/public/conversations/{conversation_id}/messages` | Public Chat Message |
| GET | `/api/v1/inbox/conversations` | List Conversations |
| GET | `/api/v1/inbox/stats` | Stats |
| POST | `/api/v1/inbox/conversations/ingest` | Ingest |
| GET | `/api/v1/inbox/conversations/{conversation_id}` | Get Conversation |
| POST | `/api/v1/inbox/conversations/{conversation_id}/reply` | Reply |
| POST | `/api/v1/inbox/conversations/{conversation_id}/messages/{message_id}/retry` | Retry Reply Delivery |
| POST | `/api/v1/inbox/conversations/{conversation_id}/assign` | Assign |
| POST | `/api/v1/inbox/conversations/{conversation_id}/status` | Set Status |
| POST | `/api/v1/inbox/conversations/{conversation_id}/draft` | Draft |

---

## GET `/api/v1/inbox/public/{org_code}`

**Public Chat Info**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/inbox.py:75` |
| Operation ID | `public_chat_info_api_v1_inbox_public__org_code__get` |

**Calls into**

- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_code` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | This workspace has not enabled web chat. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |

## POST `/api/v1/inbox/public/{org_code}/conversations`

**Public Chat Start**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/inbox.py:83` |
| Operation ID | `public_chat_start_api_v1_inbox_public__org_code__conversations_post` |

**Calls into**

- `backend/app/core/rate_limit.py:63` — `RateLimiter.hit`
- `backend/app/services/inbox_channels_service.py:467` — `get_credentials`
- `backend/app/services/inbox_service.py:160` — `record_inbound`
- `backend/app/services/inbox_service.py:277` — `record_web_chat_ack`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_code` | path | `string` | yes |  |

**Request body** (`application/json`): [`PublicChatStart`](#publicchatstart)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | Chat conversation not found.; Conversation not found.; This workspace has not enabled web chat. |
| `422` | Enter your name, a valid email address, and a message. |
| `429` | Please wait a moment before sending another message. |
| `500` | Saved inbox credentials are invalid.; Saved inbox credentials cannot be decrypted. |
| `503` | Rate limiting is temporarily unavailable. |

## GET `/api/v1/inbox/public/conversations/{conversation_id}`

**Public Chat Read**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/inbox.py:104` |
| Operation ID | `public_chat_read_api_v1_inbox_public_conversations__conversation_id__get` |

**Calls into**

- `backend/app/services/inbox_service.py:34` — `_value`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | This chat session has expired. Start a new conversation. |
| `403` | Chat session does not match this conversation. |
| `404` | Chat conversation not found. |

## POST `/api/v1/inbox/public/conversations/{conversation_id}/messages`

**Public Chat Message**

Store an inbound message, creating/ropening its conversation. _(from `inbox_service.record_inbound`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/inbox.py:115` |
| Operation ID | `public_chat_message_api_v1_inbox_public_conversations__conversation_id__messages_post` |

**Calls into**

- `backend/app/core/rate_limit.py:63` — `RateLimiter.hit`
- `backend/app/services/inbox_service.py:160` — `record_inbound`
- `backend/app/services/inbox_service.py:34` — `_value`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`PublicChatMessage`](#publicchatmessage)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | This chat session has expired. Start a new conversation. |
| `403` | Chat session does not match this conversation. |
| `404` | Chat conversation not found. |
| `422` | Write a message before sending. |
| `429` | Please wait a moment before sending another message. |
| `503` | Rate limiting is temporarily unavailable. |

## GET `/api/v1/inbox/conversations`

**List Conversations**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:133` |
| Operation ID | `list_conversations_api_v1_inbox_conversations_get` |

**Calls into**

- `backend/app/services/inbox_service.py:575` — `list_conversations`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `status` | query | `string`? | no |  |
| `channel` | query | `string`? | no |  |
| `assigned_to` | query | `string`? | no |  |
| `unassigned` | query | `boolean` | no |  |
| `q` | query | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationSummary`](#conversationsummary)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/inbox/stats`

**Stats**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:149` |
| Operation ID | `stats_api_v1_inbox_stats_get` |

**Calls into**

- `backend/app/services/inbox_service.py:700` — `inbox_stats`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`InboxStats`](#inboxstats) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/inbox/conversations/ingest`

**Ingest**

Store an inbound channel message (channel webhooks call this).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:157` |
| Operation ID | `ingest_api_v1_inbox_conversations_ingest_post` |

**Calls into**

- `backend/app/services/inbox_service.py:160` — `record_inbound`

**Request body** (`application/json`): [`InboundCreate`](#inboundcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ConversationDetail`](#conversationdetail) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/inbox/conversations/{conversation_id}`

**Get Conversation**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:172` |
| Operation ID | `get_conversation_api_v1_inbox_conversations__conversation_id__get` |

**Calls into**

- `backend/app/services/inbox_service.py:691` — `get_thread`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationDetail`](#conversationdetail) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |

## POST `/api/v1/inbox/conversations/{conversation_id}/reply`

**Reply**

Send a staff reply (idempotent) and take ownership if unassigned. _(from `inbox_service.reply`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:181` |
| Operation ID | `reply_api_v1_inbox_conversations__conversation_id__reply_post` |

**Calls into**

- `backend/app/services/inbox_service.py:349` — `reply`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`ReplyCreate`](#replycreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationDetail`](#conversationdetail) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |

## POST `/api/v1/inbox/conversations/{conversation_id}/messages/{message_id}/retry`

**Retry Reply Delivery**

Retry only a failed outbound message in the tenant's conversation. _(from `inbox_service.retry_delivery`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:195` |
| Operation ID | `retry_reply_delivery_api_v1_inbox_conversations__conversation_id__messages__message_id__retry_post` |

**Calls into**

- `backend/app/services/inbox_service.py:402` — `retry_delivery`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |
| `message_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationDetail`](#conversationdetail) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found.; Outbound message not found. |
| `409` | Only failed messages can be retried. |

## POST `/api/v1/inbox/conversations/{conversation_id}/assign`

**Assign**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:208` |
| Operation ID | `assign_api_v1_inbox_conversations__conversation_id__assign_post` |

**Calls into**

- `backend/app/services/inbox_service.py:504` — `assign`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`AssignCreate`](#assigncreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationDetail`](#conversationdetail) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found.; Staff member not found in this org. |

## POST `/api/v1/inbox/conversations/{conversation_id}/status`

**Set Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:221` |
| Operation ID | `set_status_api_v1_inbox_conversations__conversation_id__status_post` |

**Calls into**

- `backend/app/services/inbox_service.py:531` — `set_status`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`StatusCreate`](#statuscreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationDetail`](#conversationdetail) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |

## POST `/api/v1/inbox/conversations/{conversation_id}/draft`

**Draft**

AI-draft a reply to the thread's last inbound message.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_inbox` |
| Handler | `backend/app/api/v1/routes/inbox.py:234` |
| Operation ID | `draft_api_v1_inbox_conversations__conversation_id__draft_post` |

**Calls into**

- `backend/app/schemas/inbox.py:70` — `DraftOut`
- `backend/app/services/inbox_service.py:746` — `draft_reply`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`DraftOut`](#draftout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |

---

## Schemas

### AssignCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `user_id` | `string`? | no |  | User Id |

### ConversationDetail

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `channel` | `string` | yes |  | Channel |
| `contact_handle` | `string` | yes |  | Contact Handle |
| `contact_name` | `string`? | no |  | Contact Name |
| `member_id` | `string`? | no |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `subject` | `string`? | no |  | Subject |
| `status` | `string` | yes |  | Status |
| `assigned_to` | `string`? | no |  | Assigned To |
| `assigned_name` | `string`? | no |  | Assigned Name |
| `last_message_at` | `string` (date-time) | yes |  | Last Message At |
| `unread_count` | `integer` | yes |  | Unread Count |
| `preview` | `string`? | no |  | Preview |
| `preview_direction` | `string`? | no |  | Preview Direction |
| `messages` | [`app__schemas__inbox__MessageOut`](#app-schemas-inbox-messageout)[] | no |  | Messages |

### ConversationSummary

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `channel` | `string` | yes |  | Channel |
| `contact_handle` | `string` | yes |  | Contact Handle |
| `contact_name` | `string`? | no |  | Contact Name |
| `member_id` | `string`? | no |  | Member Id |
| `member_name` | `string`? | no |  | Member Name |
| `subject` | `string`? | no |  | Subject |
| `status` | `string` | yes |  | Status |
| `assigned_to` | `string`? | no |  | Assigned To |
| `assigned_name` | `string`? | no |  | Assigned Name |
| `last_message_at` | `string` (date-time) | yes |  | Last Message At |
| `unread_count` | `integer` | yes |  | Unread Count |
| `preview` | `string`? | no |  | Preview |
| `preview_direction` | `string`? | no |  | Preview Direction |

### DraftOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `body` | `string` | yes |  | Body |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### InboundCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `channel` | `string` | no | `'other'` | Channel |
| `handle` | `string` | yes |  | Handle |
| `body` | `string` | yes |  | Body |
| `contact_name` | `string`? | no |  | Contact Name |
| `member_id` | `string`? | no |  | Member Id |
| `external_id` | `string`? | no |  | External Id |

### InboxStats

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `open` | `integer` | yes |  | Open |
| `unassigned` | `integer` | yes |  | Unassigned |
| `mine` | `integer` | yes |  | Mine |
| `resolved` | `integer` | yes |  | Resolved |
| `unread` | `integer` | yes |  | Unread |

### PublicChatMessage

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### PublicChatStart

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `email` | `string` | yes |  | Email |
| `message` | `string` | yes |  | Message |

### ReplyCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `body` | `string` | yes |  | Body |

### StatusCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `status` | `string` | yes |  | Status |

### app__schemas__inbox__MessageOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `direction` | `string` | yes |  | Direction |
| `sender_kind` | `string` | yes |  | Sender Kind |
| `sender_user_id` | `string`? | no |  | Sender User Id |
| `body` | `string` | yes |  | Body |
| `channel` | `string` | yes |  | Channel |
| `delivery_status` | `string`? | no |  | Delivery Status |
| `delivery_error` | `string`? | no |  | Delivery Error |
| `created_at` | `string` (date-time) | yes |  | Created At |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
