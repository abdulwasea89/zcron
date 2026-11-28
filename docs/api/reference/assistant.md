# Assistant API

> Generated from `backend/app/api/v1/routes/assistant.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

9 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/assistant/conversations` | List Conversations |
| POST | `/api/v1/assistant/conversations` | Create Conversation |
| GET | `/api/v1/assistant/conversations/{conversation_id}` | Get Conversation |
| DELETE | `/api/v1/assistant/conversations/{conversation_id}` | Delete Conversation |
| POST | `/api/v1/assistant/messages/{message_id}/feedback` | Set Message Feedback |
| POST | `/api/v1/assistant/briefing` | Weekly Briefing |
| POST | `/api/v1/assistant/conversations/{conversation_id}/stream` | Stream Reply |
| POST | `/api/v1/assistant/conversations/{conversation_id}/resume` | Resume Reply |
| POST | `/api/v1/assistant/attachments` | Extract Attachment |

---

## GET `/api/v1/assistant/conversations`

**List Conversations**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:236` |
| Operation ID | `list_conversations_api_v1_assistant_conversations_get` |

**Calls into**

- `backend/app/services/assistant_service.py:59` — `list_conversations`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationOut`](#conversationout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/assistant/conversations`

**Create Conversation**

Open a thread and record the opening prompt.

Idempotent (Security Rule #2): a double-tapped send returns the same
conversation rather than opening a second one, which is the behaviour the
client needs when a tap is retried after a lost response.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:247` |
| Operation ID | `create_conversation_api_v1_assistant_conversations_post` |

**Calls into**

- `backend/app/services/assistant_service.py:115` — `list_messages`
- `backend/app/services/assistant_service.py:153` — `append_message`
- `backend/app/services/assistant_service.py:44` — `create_conversation`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`ConversationCreate`](#conversationcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ConversationDetailOut`](#conversationdetailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `409` | Request already in progress.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## GET `/api/v1/assistant/conversations/{conversation_id}`

**Get Conversation**

Fetch one thread, scoped to its org *and* owner. _(from `assistant_service.get_conversation`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:292` |
| Operation ID | `get_conversation_api_v1_assistant_conversations__conversation_id__get` |

**Calls into**

- `backend/app/services/assistant_service.py:115` — `list_messages`
- `backend/app/services/assistant_service.py:74` — `get_conversation`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConversationDetailOut`](#conversationdetailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |

## DELETE `/api/v1/assistant/conversations/{conversation_id}`

**Delete Conversation**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:309` |
| Operation ID | `delete_conversation_api_v1_assistant_conversations__conversation_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/assistant_service.py:92` — `delete_conversation`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |

## POST `/api/v1/assistant/messages/{message_id}/feedback`

**Set Message Feedback**

Record (or clear) a thumbs rating on a message.

Feedback is for product improvement only: it is stored on the message and
never re-enters the conversation. An id from another tenant answers 404.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:323` |
| Operation ID | `set_message_feedback_api_v1_assistant_messages__message_id__feedback_post` |

**Calls into**

- `backend/app/services/assistant_service.py:129` — `set_message_feedback`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `message_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`FeedbackRequest`](#feedbackrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`app__schemas__assistant__MessageOut`](#app-schemas-assistant-messageout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Message not found. |

## POST `/api/v1/assistant/briefing`

**Weekly Briefing**

Narrate the org's numbers as a short briefing (ADR 018).

A workflow, not the agent: the data fetch is fixed and only the summary is
model-driven, so it is one model call with no tools and nothing to decide.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:344` |
| Operation ID | `weekly_briefing_api_v1_assistant_briefing_post` |

**Calls into**

- `backend/app/agent/workflows.py:30` — `weekly_briefing`
- `backend/app/schemas/assistant.py:66` — `BriefingOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BriefingOut`](#briefingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/assistant/conversations/{conversation_id}/stream`

**Stream Reply**

Answer the conversation, streaming frames as they are produced.

Two entry points, one shape:

* ``content`` supplied — appended as a new user turn, then answered. This is
  the composer sending a message.
* ``content`` omitted — answers whatever the trailing user turn already is,
  which is what the session page sends on load so a conversation created on
  the dashboard starts replying without the prompt being sent twice.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:362` |
| Operation ID | `stream_reply_api_v1_assistant_conversations__conversation_id__stream_post` |

**Calls into**

- `backend/app/services/assistant_service.py:115` — `list_messages`
- `backend/app/services/assistant_service.py:153` — `append_message`
- `backend/app/services/assistant_service.py:74` — `get_conversation`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`StreamRequest`](#streamrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |
| `409` | Nothing to answer.; Request already in progress.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/assistant/conversations/{conversation_id}/resume`

**Resume Reply**

Resume a run paused at a write confirmation (ADR 018).

``data.resume`` becomes the return value of the tool's ``interrupt()`` — for
our tools, ``{"approved": true|false}``. The thread id is the conversation
id, so this resumes the exact checkpoint the interrupt saved.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:444` |
| Operation ID | `resume_reply_api_v1_assistant_conversations__conversation_id__resume_post` |

**Calls into**

- `backend/app/services/assistant_service.py:115` — `list_messages`
- `backend/app/services/assistant_service.py:74` — `get_conversation`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `conversation_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`ResumeRequest`](#resumerequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Conversation not found. |
| `409` | Request already in progress.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/assistant/attachments`

**Extract Attachment**

Extract prompt context without storing an uploaded file or changing gym records.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `use_assistant` |
| Handler | `backend/app/api/v1/routes/assistant.py:681` |
| Operation ID | `extract_attachment_api_v1_assistant_attachments_post` |

**Calls into**

- `backend/app/core/rate_limit.py:63` — `RateLimiter.hit`
- `backend/app/integrations/ocr.py:219` — `extract_receipt`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`multipart/form-data`): [`Body_extract_attachment_api_v1_assistant_attachments_post`](#body-extract-attachment-api-v1-assistant-attachments-post)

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
| `422` | Choose TXT, CSV, Markdown, JSON, PNG, JPEG, or WebP.; Choose a non-empty file up to 5 MB.; Choose a valid PNG, JPEG, or WebP image.; No readable text found. Try a clearer image or a text file.; Save the file as UTF-8 text and try again.; This file contains binary data. Choose a text file.; This file has too much text. Attach a smaller excerpt (up to 6,000 characters). |
| `429` | Too many attachments. Try again later. |
| `503` | Image reading timed out. Try a smaller image.; Image text extraction is unavailable on this server.; Rate limiting is temporarily unavailable. |

---

## Schemas

### Body_extract_attachment_api_v1_assistant_attachments_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `file` | `string` | yes |  | File |

### BriefingOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `briefing` | `string` | yes |  | Briefing |

### ConversationCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `content` | `string` | yes |  | Content |

### ConversationDetailOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `last_message_at` | `string` (date-time) | yes |  | Last Message At |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `messages` | [`app__schemas__assistant__MessageOut`](#app-schemas-assistant-messageout)[] | yes |  | Messages |

### ConversationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `last_message_at` | `string` (date-time) | yes |  | Last Message At |
| `created_at` | `string` (date-time) | yes |  | Created At |

### FeedbackRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `feedback` | enum(`up`, `down`)? | no |  | Feedback |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### ResumeRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `resume` | object | yes |  | Resume |

### StreamRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `content` | `string`? | no |  | Content |

### app__schemas__assistant__MessageOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `role` | `string` | yes |  | Role |
| `content` | `string` | yes |  | Content |
| `model` | `string`? | no |  | Model |
| `error` | `string`? | no |  | Error |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `steps` | object[]? | no |  | Steps |
| `feedback` | `string`? | no |  | Feedback |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
