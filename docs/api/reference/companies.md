# Companies API

> Generated from `backend/app/api/v1/routes/companies.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

10 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/companies` | List Companies |
| POST | `/api/v1/companies` | Create Company |
| GET | `/api/v1/companies/{company_id}` | Company Detail |
| PATCH | `/api/v1/companies/{company_id}` | Update Company |
| POST | `/api/v1/companies/{company_id}/deactivate` | Deactivate Company |
| GET | `/api/v1/companies/{company_id}/contracts` | List Contracts |
| POST | `/api/v1/companies/{company_id}/contracts` | Create Contract |
| POST | `/api/v1/companies/{company_id}/contracts/{contract_id}/end` | End Contract |
| POST | `/api/v1/companies/{company_id}/seat-holders` | Invite Seat Holder |
| POST | `/api/v1/companies/{company_id}/seat-holders/{member_id}/resend` | Resend Seat Holder Invite |

---

## GET `/api/v1/companies`

**List Companies**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Handler | `backend/app/api/v1/routes/companies.py:89` |
| Operation ID | `list_companies_api_v1_companies_get` |

**Calls into**

- `backend/app/schemas/companies.py:46` — `CompanyListItem`
- `backend/app/services/companies_service.py:42` — `list_companies`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CompanyListItem`](#companylistitem)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/companies`

**Create Company**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/companies.py:97` |
| Operation ID | `create_company_api_v1_companies_post` |

**Calls into**

- `backend/app/services/companies_service.py:119` — `create_company`

**Request body** (`application/json`): [`CompanyCreate`](#companycreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`CompanyOut`](#companyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |

## GET `/api/v1/companies/{company_id}`

**Company Detail**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Handler | `backend/app/api/v1/routes/companies.py:108` |
| Operation ID | `company_detail_api_v1_companies__company_id__get` |

**Calls into**

- `backend/app/schemas/companies.py:102` — `CompanyDetailOut`
- `backend/app/services/companies_service.py:188` — `company_detail`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CompanyDetailOut`](#companydetailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Company not found. |

## PATCH `/api/v1/companies/{company_id}`

**Update Company**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Handler | `backend/app/api/v1/routes/companies.py:121` |
| Operation ID | `update_company_api_v1_companies__company_id__patch` |

**Calls into**

- `backend/app/services/companies_service.py:146` — `update_company`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`CompanyUpdate`](#companyupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CompanyOut`](#companyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Company not found. |

## POST `/api/v1/companies/{company_id}/deactivate`

**Deactivate Company**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/companies.py:133` |
| Operation ID | `deactivate_company_api_v1_companies__company_id__deactivate_post` |

**Calls into**

- `backend/app/services/companies_service.py:161` — `deactivate_company`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CompanyOut`](#companyout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Company not found. |
| `409` | Company is already deactivated.; End the company's active contract before deactivating it. |

## GET `/api/v1/companies/{company_id}/contracts`

**List Contracts**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Handler | `backend/app/api/v1/routes/companies.py:146` |
| Operation ID | `list_contracts_api_v1_companies__company_id__contracts_get` |

**Calls into**

- `backend/app/services/companies_service.py:212` — `list_contracts`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ContractOut`](#contractout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/companies/{company_id}/contracts`

**Create Contract**

Sign a company onto a published space plan; auto-drafts the first invoice.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/companies.py:156` |
| Operation ID | `create_contract_api_v1_companies__company_id__contracts_post` |

**Calls into**

- `backend/app/services/companies_service.py:223` — `create_contract`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`ContractCreate`](#contractcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ContractOut`](#contractout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Company not found.; Space plan not found. |
| `409` | Company already holds this space plan.; Company is deactivated.; Only published space plans can be signed. |
| `422` | Plan term must be monthly, quarterly or annual.; Seats must be at least 1. |

## POST `/api/v1/companies/{company_id}/contracts/{contract_id}/end`

**End Contract**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/companies.py:170` |
| Operation ID | `end_contract_api_v1_companies__company_id__contracts__contract_id__end_post` |

**Calls into**

- `backend/app/services/companies_service.py:297` — `end_contract`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |
| `contract_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ContractOut`](#contractout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Contract not found. |
| `409` | Contract is already ended. |

## POST `/api/v1/companies/{company_id}/seat-holders`

**Invite Seat Holder**

Invite someone as a seat-holder under this company (invite-only, capped by seats).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/companies.py:184` |
| Operation ID | `invite_seat_holder_api_v1_companies__company_id__seat_holders_post` |

**Calls into**

- `backend/app/services/companies_service.py:342` — `invite_seat_holder`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`SeatHolderInvite`](#seatholderinvite)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`SeatHolderInviteOut`](#seatholderinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Company not found.; Organization not found. |
| `409` | Already a member of this org.; Company has no remaining seats on its active contract(s). Add seats to a contract to invite more people.; Company is deactivated. |

## POST `/api/v1/companies/{company_id}/seat-holders/{member_id}/resend`

**Resend Seat Holder Invite**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_companies` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/companies.py:198` |
| Operation ID | `resend_seat_holder_invite_api_v1_companies__company_id__seat_holders__member_id__resend_post` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `company_id` | path | `string` | yes |  |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SeatHolderInviteOut`](#seatholderinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Seat-holder not found in this company. |

---

## Schemas

### CompanyCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `contact_name` | `string`? | no |  | Contact Name |
| `contact_email` | `string`? | no |  | Contact Email |
| `contact_phone` | `string`? | no |  | Contact Phone |
| `billing_email` | `string`? | no |  | Billing Email |
| `tax_id` | `string`? | no |  | Tax Id |
| `address` | `string`? | no |  | Address |
| `notes` | `string`? | no |  | Notes |

### CompanyDetailOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `company` | [`CompanyOut`](#companyout) | yes |  |  |
| `contracts` | [`ContractOut`](#contractout)[] | yes |  | Contracts |
| `seat_holders` | [`SeatHolderOut`](#seatholderout)[] | yes |  | Seat Holders |

### CompanyListItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `status` | `string` | yes |  | Status |
| `contact_name` | `string`? | yes |  | Contact Name |
| `contact_email` | `string`? | yes |  | Contact Email |
| `contact_phone` | `string`? | yes |  | Contact Phone |
| `billing_email` | `string`? | yes |  | Billing Email |
| `tax_id` | `string`? | yes |  | Tax Id |
| `address` | `string`? | yes |  | Address |
| `notes` | `string`? | yes |  | Notes |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `seat_capacity` | `integer` | no | `0` | Seat Capacity |
| `occupied_seats` | `integer` | no | `0` | Occupied Seats |
| `outstanding_total` | `number` | no | `0.0` | Outstanding Total |

### CompanyOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `status` | `string` | yes |  | Status |
| `contact_name` | `string`? | yes |  | Contact Name |
| `contact_email` | `string`? | yes |  | Contact Email |
| `contact_phone` | `string`? | yes |  | Contact Phone |
| `billing_email` | `string`? | yes |  | Billing Email |
| `tax_id` | `string`? | yes |  | Tax Id |
| `address` | `string`? | yes |  | Address |
| `notes` | `string`? | yes |  | Notes |
| `created_at` | `string` (date-time) | yes |  | Created At |

### CompanyUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string`? | no |  | Name |
| `contact_name` | `string`? | no |  | Contact Name |
| `contact_email` | `string`? | no |  | Contact Email |
| `contact_phone` | `string`? | no |  | Contact Phone |
| `billing_email` | `string`? | no |  | Billing Email |
| `tax_id` | `string`? | no |  | Tax Id |
| `address` | `string`? | no |  | Address |
| `notes` | `string`? | no |  | Notes |

### ContractCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |
| `seats` | `integer` | yes |  | Seats |
| `start_date` | `string` (date)? | no |  | Start Date |
| `notes` | `string`? | no |  | Notes |

### ContractOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `company_id` | `string` | yes |  | Company Id |
| `plan_id` | `string` | yes |  | Plan Id |
| `plan_name` | `string` | yes |  | Plan Name |
| `seats` | `integer` | yes |  | Seats |
| `price_per_seat` | `number` | yes |  | Price Per Seat |
| `currency` | `string` | yes |  | Currency |
| `term` | `string` | yes |  | Term |
| `room_credits_remaining` | `integer` | yes |  | Room Credits Remaining |
| `start_date` | `string` (date) | yes |  | Start Date |
| `end_date` | `string` (date)? | yes |  | End Date |
| `next_billing_at` | `string` (date) | yes |  | Next Billing At |
| `status` | `string` | yes |  | Status |
| `notes` | `string`? | yes |  | Notes |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### SeatHolderInvite

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` | yes |  | Email |

### SeatHolderInviteOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `email` | `string` | yes |  | Email |
| `member_status` | `string` | yes |  | Member Status |
| `email_delivered` | `boolean` | yes |  | Email Delivered |
| `invite_code` | `string` | no | `''` | Invite Code |

### SeatHolderOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `user_id` | `string` | yes |  | User Id |
| `email` | `string` | yes |  | Email |
| `full_name` | `string`? | yes |  | Full Name |
| `display_name` | `string`? | yes |  | Display Name |
| `member_status` | `string` | yes |  | Member Status |
| `company_id` | `string`? | yes |  | Company Id |
| `profile_complete` | `boolean` | yes |  | Profile Complete |
| `joined_at` | `string` (date-time)? | yes |  | Joined At |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
