# Webhooks API

> Generated from `backend/app/api/v1/routes/webhooks.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

2 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| POST | `/api/v1/webhooks/stripe` | Stripe Platform Webhook |
| POST | `/api/v1/webhooks/stripe-connect` | Stripe Connect Webhook |

---

## POST `/api/v1/webhooks/stripe`

**Stripe Platform Webhook**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/webhooks.py:32` |
| Operation ID | `stripe_platform_webhook_api_v1_webhooks_stripe_post` |

**Calls into**

- `backend/app/integrations/stripe_webhook.py:29` — `construct_event`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/webhook_service.py:80` — `handle_platform_event`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Stripe-Signature` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer.; Invalid webhook: … |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/webhooks/stripe-connect`

**Stripe Connect Webhook**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/webhooks.py:62` |
| Operation ID | `stripe_connect_webhook_api_v1_webhooks_stripe_connect_post` |

**Calls into**

- `backend/app/integrations/stripe_webhook.py:29` — `construct_event`
- `backend/app/services/webhook_service.py:184` — `handle_connect_event`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Stripe-Signature` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid webhook: … |
| `409` | Payment event does not match the recorded amount and currency. |
| `503` | Member payment record is not committed yet; retry webhook.; Member payment setup is not committed yet; retry webhook.; Member record is not committed yet; retry webhook. |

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
