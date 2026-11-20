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
- `backend/app/services/webhook_service.py:79` — `handle_platform_event`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Stripe-Signature` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/webhooks/stripe-connect`

**Stripe Connect Webhook**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/webhooks.py:62` |
| Operation ID | `stripe_connect_webhook_api_v1_webhooks_stripe_connect_post` |

**Calls into**

- `backend/app/integrations/stripe_webhook.py:29` — `construct_event`
- `backend/app/services/webhook_service.py:183` — `handle_connect_event`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Stripe-Signature` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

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
