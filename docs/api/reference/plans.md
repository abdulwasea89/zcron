# Plans API

> Generated from `backend/app/api/v1/routes/plans.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

14 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/plans` | List Plans |
| GET | `/api/v1/plans/legacy-prices` | Legacy Prices |
| POST | `/api/v1/plans` | Create Plan |
| PATCH | `/api/v1/plans/{plan_id}` | Update Plan |
| POST | `/api/v1/plans/{plan_id}/summary` | Plan Summary |
| POST | `/api/v1/plans/{plan_id}/publish` | Publish Plan |
| POST | `/api/v1/plans/{plan_id}/pause` | Pause Plan |
| POST | `/api/v1/plans/{plan_id}/resume` | Resume Plan |
| POST | `/api/v1/plans/{plan_id}/duplicate` | Duplicate Plan |
| POST | `/api/v1/plans/{plan_id}/archive` | Archive Plan |
| POST | `/api/v1/plans/{plan_id}/unarchive` | Unarchive Plan |
| DELETE | `/api/v1/plans/{plan_id}` | Delete Plan |
| GET | `/api/v1/plans/{plan_id}/price-change-preview` | Price Change Preview |
| POST | `/api/v1/plans/{plan_id}/lower-member-prices` | Lower Member Prices |

---

## GET `/api/v1/plans`

**List Plans**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_plans` |
| Handler | `backend/app/api/v1/routes/plans.py:50` |
| Operation ID | `list_plans_api_v1_plans_get` |

**Calls into**

- `backend/app/services/plans_service.py:353` — `list_plans`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `offer_kind` | query | [`OfferKind`](#offerkind)? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/plans/legacy-prices`

**Legacy Prices**

Plans whose current members are saved at a higher price than the plan has now.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Handler | `backend/app/api/v1/routes/plans.py:59` |
| Operation ID | `legacy_prices_api_v1_plans_legacy_prices_get` |

**Calls into**

- `backend/app/services/plans_service.py:400` — `legacy_price_groups`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LegacyPriceGroup`](#legacypricegroup)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/plans`

**Create Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:69` |
| Operation ID | `create_plan_api_v1_plans_post` |

**Calls into**

- `backend/app/services/plans_service.py:127` — `create_plan`

**Request body** (`application/json`): [`PlanCreate`](#plancreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `422` | An … offer requires an industry spec.; Audience must be standard, student, or family.; Choose a valid billing type.; Class packs need at least one class credit.; Family capacity must be between 2 and 20.; Family plans require a capacity; other plans cannot set one.; Included credits require a recurring plan and a positive allowance.; Membership variants are only available for membership plans.; Off-peak start and end cannot be the same.; Off-peak times must use 24-hour HH:MM format.; Org industry '…' only supports … offers (got …).; Pack validity must be positive.; Provide both off-peak start and end times.; Recurring cycle unit must be day, week, month, or year.; Recurring plans need a cycle length from 1 to 365. |

## PATCH `/api/v1/plans/{plan_id}`

**Update Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:80` |
| Operation ID | `update_plan_api_v1_plans__plan_id__patch` |

**Calls into**

- `backend/app/services/plans_service.py:180` — `update_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`PlanUpdate`](#planupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |
| `409` | Confirm the price change from … … to … …. … current member(s) keep the price they joined at. |
| `422` | Audience must be standard, student, or family.; Choose a valid billing type.; Class packs need at least one class credit.; Family capacity must be between 2 and 20.; Family plans require a capacity; other plans cannot set one.; Included credits require a recurring plan and a positive allowance.; Invalid … spec: …; Membership variants are only available for membership plans.; Off-peak start and end cannot be the same.; Off-peak times must use 24-hour HH:MM format.; Pack validity must be positive.; Provide both off-peak start and end times.; Recurring cycle unit must be day, week, month, or year.; Recurring plans need a cycle length from 1 to 365.; This plan already covers family members; keep its family capacity. |

## POST `/api/v1/plans/{plan_id}/summary`

**Plan Summary**

Return the plan with its AI-written summary, generating it once if absent.

Recording is the point: the first viewer pays for the model call, everyone
after reads the stored text. ``?refresh=true`` forces a regeneration.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_plans` |
| Handler | `backend/app/api/v1/routes/plans.py:91` |
| Operation ID | `plan_summary_api_v1_plans__plan_id__summary_post` |

**Calls into**

- `backend/app/services/plan_summaries.py:86` — `ensure_plan_summary`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |
| `refresh` | query | `boolean` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Plan not found. |

## POST `/api/v1/plans/{plan_id}/publish`

**Publish Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:110` |
| Operation ID | `publish_plan_api_v1_plans__plan_id__publish_post` |

**Calls into**

- `backend/app/services/plans_service.py:248` — `publish_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |
| `422` | Audience must be standard, student, or family.; Choose a valid billing type.; Class packs need at least one class credit.; Family capacity must be between 2 and 20.; Family plans require a capacity; other plans cannot set one.; Included credits require a recurring plan and a positive allowance.; Membership variants are only available for membership plans.; Off-peak start and end cannot be the same.; Off-peak times must use 24-hour HH:MM format.; Pack validity must be positive.; Provide both off-peak start and end times.; Recurring cycle unit must be day, week, month, or year.; Recurring plans need a cycle length from 1 to 365. |

## POST `/api/v1/plans/{plan_id}/pause`

**Pause Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:121` |
| Operation ID | `pause_plan_api_v1_plans__plan_id__pause_post` |

**Calls into**

- `backend/app/services/plans_service.py:265` — `set_status`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |

## POST `/api/v1/plans/{plan_id}/resume`

**Resume Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:131` |
| Operation ID | `resume_plan_api_v1_plans__plan_id__resume_post` |

**Calls into**

- `backend/app/services/plans_service.py:265` — `set_status`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |

## POST `/api/v1/plans/{plan_id}/duplicate`

**Duplicate Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:141` |
| Operation ID | `duplicate_plan_api_v1_plans__plan_id__duplicate_post` |

**Calls into**

- `backend/app/services/plans_service.py:333` — `duplicate_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |

## POST `/api/v1/plans/{plan_id}/archive`

**Archive Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `archive_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:151` |
| Operation ID | `archive_plan_api_v1_plans__plan_id__archive_post` |

**Calls into**

- `backend/app/services/plans_service.py:277` — `archive_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`ArchiveRequest`](#archiverequest)?

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |

## POST `/api/v1/plans/{plan_id}/unarchive`

**Unarchive Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `archive_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:166` |
| Operation ID | `unarchive_plan_api_v1_plans__plan_id__unarchive_post` |

**Calls into**

- `backend/app/services/plans_service.py:293` — `unarchive_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PlanOut`](#planout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |

## DELETE `/api/v1/plans/{plan_id}`

**Delete Plan**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `archive_plans` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:176` |
| Operation ID | `delete_plan_api_v1_plans__plan_id__delete` |

**Calls into**

- `backend/app/services/plans_service.py:306` — `delete_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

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
| `404` | Plan not found. |
| `409` | Cannot delete a plan that has active members. Archive it instead. |

## GET `/api/v1/plans/{plan_id}/price-change-preview`

**Price Change Preview**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `create_edit_plans` |
| Handler | `backend/app/api/v1/routes/plans.py:185` |
| Operation ID | `price_change_preview_api_v1_plans__plan_id__price_change_preview_get` |

**Calls into**

- `backend/app/services/plans_service.py:392` — `price_change_preview`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |
| `price` | query | `number` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PriceChangePreview`](#pricechangepreview) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Plan not found. |

## POST `/api/v1/plans/{plan_id}/lower-member-prices`

**Lower Member Prices**

Move members saved above the plan's current price down to it. _(from `plans_service.lower_member_prices`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/plans.py:195` |
| Operation ID | `lower_member_prices_api_v1_plans__plan_id__lower_member_prices_post` |

**Calls into**

- `backend/app/services/plans_service.py:416` — `lower_member_prices`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`LowerMemberPricesIn`](#lowermemberpricesin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LowerMemberPricesOut`](#lowermemberpricesout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Plan not found. |
| `409` | The plan price changed. Reload the page and review it again. |

---

## Schemas

### ArchiveRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `replacement_plan_id` | `string`? | no |  | Replacement Plan Id |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LegacyPriceGroup

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |
| `plan_name` | `string` | yes |  | Plan Name |
| `currency` | `string` | yes |  | Currency |
| `current_price` | `number` | yes |  | Current Price |
| `members_above_current` | `integer` | yes |  | Members Above Current |
| `highest_member_price` | `number` | yes |  | Highest Member Price |

### LowerMemberPricesIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `expected_price` | `number` | yes |  | Expected Price |

### LowerMemberPricesOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `updated` | `integer` | yes |  | Updated |
| `new_price` | `number` | yes |  | New Price |

### OfferKind

Allowed values: `membership`, `space`, `course`

### PlanCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `public_description` | `string`? | no |  | Public Description |
| `internal_notes` | `string`? | no |  | Internal Notes |
| `price` | `number` | no | `0.0` | Price |
| `joining_fee` | `number` | no | `0.0` | Joining Fee |
| `currency` | `string`? | no |  | Currency |
| `tax_mode` | [`TaxMode`](#taxmode) | no | `'inclusive'` |  |
| `tax_rate` | `number` | no | `0.0` | Tax Rate |
| `billing_type` | [`PlanBillingType`](#planbillingtype) | no | `'recurring'` |  |
| `cycle_length` | `integer`? | no | `1` | Cycle Length |
| `cycle_unit` | `string`? | no | `'month'` | Cycle Unit |
| `auto_renew` | `boolean` | no | `True` | Auto Renew |
| `trial_days` | `integer` | no | `0` | Trial Days |
| `pack_size` | `integer`? | no |  | Pack Size |
| `validity_days` | `integer`? | no |  | Validity Days |
| `audience` | `string` | no | `'standard'` | Audience |
| `family_capacity` | `integer`? | no |  | Family Capacity |
| `off_peak_start` | `string`? | no |  | Off Peak Start |
| `off_peak_end` | `string`? | no |  | Off Peak End |
| `included_credits` | `integer`? | no |  | Included Credits |
| `inclusions_json` | `string`? | no |  | Inclusions Json |
| `rules_json` | `string`? | no |  | Rules Json |
| `visibility` | [`PlanVisibility`](#planvisibility) | no | `'public'` |  |
| `featured` | `boolean` | no | `False` | Featured |
| `offer_kind` | [`OfferKind`](#offerkind)? | no |  |  |
| `spec` | object? | no |  | Spec |

### PlanOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `public_description` | `string`? | yes |  | Public Description |
| `price` | `number` | yes |  | Price |
| `joining_fee` | `number` | yes |  | Joining Fee |
| `currency` | `string` | yes |  | Currency |
| `tax_mode` | `string` | yes |  | Tax Mode |
| `tax_rate` | `number` | yes |  | Tax Rate |
| `billing_type` | `string` | yes |  | Billing Type |
| `visibility` | `string` | yes |  | Visibility |
| `status` | `string` | yes |  | Status |
| `featured` | `boolean` | yes |  | Featured |
| `cycle_length` | `integer`? | no |  | Cycle Length |
| `cycle_unit` | `string`? | no |  | Cycle Unit |
| `pack_size` | `integer`? | no |  | Pack Size |
| `validity_days` | `integer`? | no |  | Validity Days |
| `audience` | `string` | no | `'standard'` | Audience |
| `family_capacity` | `integer`? | no |  | Family Capacity |
| `off_peak_start` | `string`? | no |  | Off Peak Start |
| `off_peak_end` | `string`? | no |  | Off Peak End |
| `included_credits` | `integer`? | no |  | Included Credits |
| `offer_kind` | `string` | no | `'membership'` | Offer Kind |
| `spec` | object? | no |  | Spec |
| `summary` | `string`? | no |  | Summary |

### PlanUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `confirm_price_change` | `boolean` | no | `False` | Confirm Price Change |
| `name` | `string`? | no |  | Name |
| `public_description` | `string`? | no |  | Public Description |
| `internal_notes` | `string`? | no |  | Internal Notes |
| `price` | `number`? | no |  | Price |
| `joining_fee` | `number`? | no |  | Joining Fee |
| `tax_mode` | [`TaxMode`](#taxmode)? | no |  |  |
| `tax_rate` | `number`? | no |  | Tax Rate |
| `billing_type` | [`PlanBillingType`](#planbillingtype)? | no |  |  |
| `cycle_length` | `integer`? | no |  | Cycle Length |
| `cycle_unit` | `string`? | no |  | Cycle Unit |
| `auto_renew` | `boolean`? | no |  | Auto Renew |
| `trial_days` | `integer`? | no |  | Trial Days |
| `pack_size` | `integer`? | no |  | Pack Size |
| `validity_days` | `integer`? | no |  | Validity Days |
| `audience` | `string`? | no |  | Audience |
| `family_capacity` | `integer`? | no |  | Family Capacity |
| `off_peak_start` | `string`? | no |  | Off Peak Start |
| `off_peak_end` | `string`? | no |  | Off Peak End |
| `included_credits` | `integer`? | no |  | Included Credits |
| `inclusions_json` | `string`? | no |  | Inclusions Json |
| `rules_json` | `string`? | no |  | Rules Json |
| `visibility` | [`PlanVisibility`](#planvisibility)? | no |  |  |
| `featured` | `boolean`? | no |  | Featured |
| `offer_kind` | [`OfferKind`](#offerkind)? | no |  |  |
| `spec` | object? | no |  | Spec |

### PriceChangePreview

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `current_price` | `number` | yes |  | Current Price |
| `new_price` | `number` | yes |  | New Price |
| `currency` | `string` | yes |  | Currency |
| `members_on_plan` | `integer` | yes |  | Members On Plan |
| `ratio` | `number`? | yes |  | Ratio |
| `unusual` | `boolean` | yes |  | Unusual |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### PlanBillingType

Allowed values: `recurring`, `one_time_pack`, `drop_in`

### PlanVisibility

Allowed values: `public`, `members_only`, `invite_only`

### TaxMode

Allowed values: `inclusive`, `added`
