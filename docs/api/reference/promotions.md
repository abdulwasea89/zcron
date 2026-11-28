# Promotions API

> Generated from `backend/app/api/v1/routes/promotions.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

4 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/promotions` | List Promotions |
| POST | `/api/v1/promotions` | Create Promotion |
| PATCH | `/api/v1/promotions/{promotion_id}` | Update Promotion Status |
| DELETE | `/api/v1/promotions/{promotion_id}` | Delete Promotion |

---

## GET `/api/v1/promotions`

**List Promotions**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_plans` |
| Handler | `backend/app/api/v1/routes/promotions.py:17` |
| Operation ID | `list_promotions_api_v1_promotions_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PromotionOut`](#promotionout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/promotions`

**Create Promotion**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/promotions.py:27` |
| Operation ID | `create_promotion_api_v1_promotions_post` |

**Calls into**

- `backend/app/models/promotion.py:13` — `Promotion`

**Request body** (`application/json`): [`PromotionCreate`](#promotioncreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`PromotionOut`](#promotionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |
| `409` | Promo code already exists. |

## PATCH `/api/v1/promotions/{promotion_id}`

**Update Promotion Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/promotions.py:48` |
| Operation ID | `update_promotion_status_api_v1_promotions__promotion_id__patch` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `promotion_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`PromotionStatusUpdate`](#promotionstatusupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PromotionOut`](#promotionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Promo code not found. |

## DELETE `/api/v1/promotions/{promotion_id}`

**Delete Promotion**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/promotions.py:62` |
| Operation ID | `delete_promotion_api_v1_promotions__promotion_id__delete` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `promotion_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `204` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Promo code not found. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### PromotionCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | yes |  | Code |
| `plan_id` | `string`? | no |  | Plan Id |
| `discount_type` | `string` | yes |  | Discount Type |
| `discount_value` | `number` | yes |  | Discount Value |
| `starts_at` | `string` (date-time)? | no |  | Starts At |
| `ends_at` | `string` (date-time)? | no |  | Ends At |

### PromotionOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `code` | `string` | yes |  | Code |
| `plan_id` | `string`? | yes |  | Plan Id |
| `discount_type` | `string` | yes |  | Discount Type |
| `discount_value` | `number` | yes |  | Discount Value |
| `active` | `boolean` | yes |  | Active |
| `starts_at` | `string` (date-time)? | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | yes |  | Ends At |

### PromotionStatusUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `active` | `boolean` | yes |  | Active |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
