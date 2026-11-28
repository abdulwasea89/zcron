# Retail API

> Generated from `backend/app/api/v1/routes/retail.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

3 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/retail/products` | Products |
| POST | `/api/v1/retail/products` | Create Product |
| POST | `/api/v1/retail/products/{product_id}/adjust` | Stock Adjustment |

---

## GET `/api/v1/retail/products`

**Products**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `log_cash_payment` |
| Handler | `backend/app/api/v1/routes/retail.py:18` |
| Operation ID | `products_api_v1_retail_products_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ProductOut`](#productout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/retail/products`

**Create Product**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/retail.py:28` |
| Operation ID | `create_product_api_v1_retail_products_post` |

**Calls into**

- `backend/app/models/retail.py:11` — `RetailProduct`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`ProductCreate`](#productcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ProductOut`](#productout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; SKU already exists. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/retail/products/{product_id}/adjust`

**Stock Adjustment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_expenses` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/retail.py:55` |
| Operation ID | `stock_adjustment_api_v1_retail_products__product_id__adjust_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/retail_inventory_service.py:12` — `adjust_stock`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `product_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`StockAdjustment`](#stockadjustment)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ProductOut`](#productout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Product not found. |
| `409` | Insufficient stock.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | A nonzero adjustment and reason are required.; Idempotency key reused with a different request body. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### ProductCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `sku` | `string` | yes |  | Sku |
| `currency` | `string` | yes |  | Currency |
| `price_minor` | `integer` | yes |  | Price Minor |
| `low_stock_threshold` | `integer` | no | `0` | Low Stock Threshold |

### ProductOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `sku` | `string` | yes |  | Sku |
| `currency` | `string` | yes |  | Currency |
| `price_minor` | `integer` | yes |  | Price Minor |
| `low_stock_threshold` | `integer` | no | `0` | Low Stock Threshold |
| `id` | `string` | yes |  | Id |
| `stock_quantity` | `integer` | yes |  | Stock Quantity |
| `active` | `boolean` | yes |  | Active |

### StockAdjustment

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `delta` | `integer` | yes |  | Delta |
| `reason` | `string` | yes |  | Reason |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
