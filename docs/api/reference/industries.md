# Industries API

> Generated from `backend/app/api/v1/routes/industries.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

3 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/industries` | List Industries |
| GET | `/api/v1/industries/{key}` | Industry Detail |
| GET | `/api/v1/industries/{key}/offer-schema` | Industry Offer Schema |

---

## GET `/api/v1/industries`

**List Industries**

Public catalog for the registration "What kind of place is this?" picker.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/industries.py:21` |
| Operation ID | `list_industries_api_v1_industries_get` |

**Calls into**

- `backend/app/core/industry.py:232` — `public_industry_listing`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | object[] |

## GET `/api/v1/industries/{key}`

**Industry Detail**

Public metadata for one industry (labels, modules, checklist, nouns).

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/industries.py:28` |
| Operation ID | `industry_detail_api_v1_industries__key__get` |

**Calls into**

- `backend/app/core/industry.py:246` — `public_industry_detail`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `key` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | object |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | Unknown industry. |

## GET `/api/v1/industries/{key}/offer-schema`

**Industry Offer Schema**

The JSON Schema (draft-07) an industry's offer spec must validate against.

The schema-driven plan builder fetches this to render the right fields for
the org's industry. Served unauthenticated — it contains no tenant data.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/industries.py:38` |
| Operation ID | `industry_offer_schema_api_v1_industries__key__offer_schema_get` |

**Calls into**

- `backend/app/core/industry.py:219` — `get_industry`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `key` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | object |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | Unknown industry. |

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
