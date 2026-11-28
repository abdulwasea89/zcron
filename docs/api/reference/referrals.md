# Referrals API

> Generated from `backend/app/api/v1/routes/referrals.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

5 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/referrals/program` | Get Program |
| PUT | `/api/v1/referrals/program` | Update Program |
| GET | `/api/v1/referrals` | Admin Overview |
| GET | `/api/v1/referrals/me` | Member Overview |
| POST | `/api/v1/referrals/rewards/{reward_id}/fulfill` | Fulfill Reward |

---

## GET `/api/v1/referrals/program`

**Get Program**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/referrals.py:29` |
| Operation ID | `get_program_api_v1_referrals_program_get` |

**Calls into**

- `backend/app/schemas/referrals.py:27` — `ReferralProgramOut`
- `backend/app/services/referrals_service.py:26` — `program_for_org`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReferralProgramOut`](#referralprogramout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## PUT `/api/v1/referrals/program`

**Update Program**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/referrals.py:45` |
| Operation ID | `update_program_api_v1_referrals_program_put` |

**Calls into**

- `backend/app/schemas/referrals.py:27` — `ReferralProgramOut`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/referrals_service.py:32` — `set_program`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`ReferralProgramUpdate`](#referralprogramupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReferralProgramOut`](#referralprogramout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer.; Referral codes require open or approved member enrollment. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## GET `/api/v1/referrals`

**Admin Overview**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/referrals.py:73` |
| Operation ID | `admin_overview_api_v1_referrals_get` |

**Calls into**

- `backend/app/services/referrals_service.py:26` — `program_for_org`
- `backend/app/services/referrals_service.py:310` — `admin_overview`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReferralAdminOverview`](#referraladminoverview) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/referrals/me`

**Member Overview**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | member |
| Handler | `backend/app/api/v1/routes/referrals.py:82` |
| Operation ID | `member_overview_api_v1_referrals_me_get` |

**Calls into**

- `backend/app/services/referrals_service.py:249` — `member_overview`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberReferralOverview`](#memberreferraloverview) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Insufficient role; No access to organization |
| `404` | Member profile not found. |

## POST `/api/v1/referrals/rewards/{reward_id}/fulfill`

**Fulfill Reward**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/referrals.py:90` |
| Operation ID | `fulfill_reward_api_v1_referrals_rewards__reward_id__fulfill_post` |

**Calls into**

- `backend/app/schemas/referrals.py:77` — `ReferralRewardOut`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/referrals_service.py:360` — `fulfill_reward`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `reward_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ReferralRewardOut`](#referralrewardout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Referral reward not found. |
| `409` | Referral reward has already been fulfilled.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### MemberReferralOverview

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `enabled` | `boolean` | yes |  | Enabled |
| `code` | `string`? | yes |  | Code |
| `organization_code` | `string` | yes |  | Organization Code |
| `reward_description` | `string` | yes |  | Reward Description |
| `reward_limit` | `integer`? | no |  | Reward Limit |
| `reward_limit_period` | `string`? | no |  | Reward Limit Period |
| `rewards_left` | `integer`? | no |  | Rewards Left |
| `referrals` | [`MemberReferralItem`](#memberreferralitem)[] | yes |  | Referrals |
| `earned_rewards` | object[] | yes |  | Earned Rewards |

### ReferralAdminOverview

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `program` | [`ReferralProgramOut`](#referralprogramout) | yes |  |  |
| `referrals` | [`ReferralAdminItem`](#referraladminitem)[] | yes |  | Referrals |
| `pending_rewards` | `integer` | yes |  | Pending Rewards |
| `qualified_count` | `integer` | yes |  | Qualified Count |

### ReferralProgramOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `enabled` | `boolean` | yes |  | Enabled |
| `reward_description` | `string` | yes |  | Reward Description |
| `reward_amount` | `string` | no | `'0.00'` | Reward Amount |
| `reward_currency` | `string` | no | `'USD'` | Reward Currency |
| `reward_limit` | `integer`? | no |  | Reward Limit |
| `reward_limit_period` | `string`? | no |  | Reward Limit Period |

### ReferralProgramUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `enabled` | `boolean` | yes |  | Enabled |
| `reward_description` | `string` | yes |  | Reward Description |
| `reward_amount` | `number` \| `string` | no | `'0.00'` | Reward Amount |
| `reward_limit` | `integer`? | no |  | Reward Limit |
| `reward_limit_period` | enum(`month`, `year`)? | no |  | Reward Limit Period |

### ReferralRewardOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `description` | `string` | yes |  | Description |
| `status` | `string` | yes |  | Status |
| `earned_at` | `string` (date-time) | yes |  | Earned At |
| `fulfilled_at` | `string` (date-time)? | yes |  | Fulfilled At |
| `amount_minor` | `integer` | no | `0` | Amount Minor |
| `currency` | `string` | no | `'USD'` | Currency |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### MemberReferralItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `referred_name` | `string`? | yes |  | Referred Name |
| `status` | `string` | yes |  | Status |
| `reward_description` | `string` | yes |  | Reward Description |
| `created_at` | `string` (date-time) | yes |  | Created At |

### ReferralAdminItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `referrer_name` | `string` | yes |  | Referrer Name |
| `referrer_email` | `string` | yes |  | Referrer Email |
| `referred_name` | `string` | yes |  | Referred Name |
| `referred_email` | `string` | yes |  | Referred Email |
| `status` | `string` | yes |  | Status |
| `reward_description` | `string` | yes |  | Reward Description |
| `qualified_at` | `string` (date-time)? | yes |  | Qualified At |
| `rewards` | object[] | yes |  | Rewards |
