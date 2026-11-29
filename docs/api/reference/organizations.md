# Organizations API

> Generated from `backend/app/api/v1/routes/organizations.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

15 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| POST | `/api/v1/organizations/onboarding/checkout` | Onboarding Checkout |
| POST | `/api/v1/organizations/onboarding/confirm` | Onboarding Confirm |
| POST | `/api/v1/organizations/register` | Register Gym |
| POST | `/api/v1/organizations/create` | Create Organization |
| GET | `/api/v1/organizations/me` | Get My Org |
| GET | `/api/v1/organizations/me/industry` | Get My Org Industry |
| GET | `/api/v1/organizations/me/checklist` | Get Checklist |
| POST | `/api/v1/organizations/me/connect` | Connect Stripe |
| POST | `/api/v1/organizations/me/connect/complete` | Connect Complete |
| PATCH | `/api/v1/organizations/me/enrollment` | Set Enrollment |
| PATCH | `/api/v1/organizations/me/name` | Set Org Name |
| PATCH | `/api/v1/organizations/me/gym-status` | Set Gym Status |
| POST | `/api/v1/organizations/me/rotate-code` | Rotate Org Code |
| GET | `/api/v1/organizations/me/invoice-settings` | Get Invoice Settings |
| PUT | `/api/v1/organizations/me/invoice-settings` | Set Invoice Settings |

---

## POST `/api/v1/organizations/onboarding/checkout`

**Onboarding Checkout**

The owner's first month for a new workspace, into the platform's account. _(from `safepay_service.start_saas_checkout`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/organizations.py:72` |
| Operation ID | `onboarding_checkout_api_v1_organizations_onboarding_checkout_post` |

**Calls into**

- `backend/app/integrations/stripe_client.py:122` — `StripePlatform.create_saas_checkout`
- `backend/app/integrations/stripe_client.py:175` — `StripePlatform.retrieve_checkout_session`
- `backend/app/integrations/stripe_client.py:199` — `StripePlatform.expire_checkout_session`
- `backend/app/integrations/stripe_client.py:78` — `StripePlatform.create_customer`
- `backend/app/schemas/organizations.py:110` — `CheckoutSessionOut`
- `backend/app/services/safepay_service.py:181` — `platform_enabled`
- `backend/app/services/safepay_service.py:383` — `start_saas_checkout`

**Request body** (`application/json`): [`OwnerOnboardingRequest`](#owneronboardingrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CheckoutSessionOut`](#checkoutsessionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only the workspace owner can complete setup.; Verify your email before continuing. |
| `409` | Workspace setup is already complete. |
| `422` | Contact sales to set up Enterprise billing.; This plan requires a custom contract. |
| `502` | Could not start the secure payment. Try again.; Stripe did not return a checkout URL. |
| `503` | Online workspace billing is not configured.; Stripe SDK is unavailable on the server. Install the backend Stripe dependency and restart the API.; Stripe test mode is not configured. Set the platform STRIPE_SECRET_KEY before continuing.; The price for this plan isn't configured yet.; This payment method is not available. Choose another way to pay.; Workspace billing is not available right now. |

## POST `/api/v1/organizations/onboarding/confirm`

**Onboarding Confirm**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/organizations.py:209` |
| Operation ID | `onboarding_confirm_api_v1_organizations_onboarding_confirm_post` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/integrations/stripe_client.py:175` — `StripePlatform.retrieve_checkout_session`
- `backend/app/services/safepay_service.py:410` — `confirm_saas_checkout`

**Request body** (`application/json`): [`CheckoutConfirmIn`](#checkoutconfirmin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`OrganizationOut`](#organizationout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Checkout session does not match this workspace. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Safepay has not confirmed the payment yet.; Stripe has not confirmed the subscription payment. |
| `403` | No access to organization |
| `409` | The payment doesn't match what was expected. Contact your gym. |
| `502` | Could not check the payment yet. Try again shortly. |
| `503` | Online workspace billing is not configured. |

## POST `/api/v1/organizations/register`

**Register Gym**

Step 2-4 — complete owner registration & provision the org.

The owner is the signed-in user (the session /auth/verify-email returns),
never an email from the request body.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/organizations.py:278` |
| Operation ID | `register_gym_api_v1_organizations_register_post` |

**Calls into**

- `backend/app/schemas/organizations.py:140` — `RegisterGymResponse`
- `backend/app/services/organizations_service.py:111` — `register_gym`

**Request body** (`application/json`): [`RegisterGymRequest`](#registergymrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`RegisterGymResponse`](#registergymresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | SaaS payment failed. Please retry. |
| `403` | Sign in as this owner to register the gym.; Verify your email before registering a gym. |
| `422` | Contact sales to set up an Enterprise workspace. |
| `500` | Could not generate unique org code. |
| `503` | Workspace billing is not available right now. Please try again later. |

## POST `/api/v1/organizations/create`

**Create Organization**

Existing authenticated user creates another gym.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/organizations.py:295` |
| Operation ID | `create_organization_api_v1_organizations_create_post` |

**Calls into**

- `backend/app/schemas/organizations.py:140` — `RegisterGymResponse`
- `backend/app/services/organizations_service.py:190` — `create_organization_for_user`

**Request body** (`application/json`): [`CreateOrganizationRequest`](#createorganizationrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`RegisterGymResponse`](#registergymresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Verify your email before registering a gym. |
| `422` | Contact sales to set up an Enterprise workspace. |
| `500` | Could not generate unique org code. |

## GET `/api/v1/organizations/me`

**Get My Org**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/organizations.py:310` |
| Operation ID | `get_my_org_api_v1_organizations_me_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`OrganizationOut`](#organizationout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## GET `/api/v1/organizations/me/industry`

**Get My Org Industry**

Registry metadata for the current org's industry.

Drives nav/module/label rendering on web + mobile after login. Never leaks
another industry's data — public metadata only, keyed by the org's industry.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/organizations.py:315` |
| Operation ID | `get_my_org_industry_api_v1_organizations_me_industry_get` |

**Calls into**

- `backend/app/services/organizations_service.py:280` — `org_industry_detail`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## GET `/api/v1/organizations/me/checklist`

**Get Checklist**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/organizations.py:326` |
| Operation ID | `get_checklist_api_v1_organizations_me_checklist_get` |

**Calls into**

- `backend/app/services/organizations_service.py:285` — `build_checklist`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SetupChecklist`](#setupchecklist) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## POST `/api/v1/organizations/me/connect`

**Connect Stripe**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/organizations.py:331` |
| Operation ID | `connect_stripe_api_v1_organizations_me_connect_post` |

**Calls into**

- `backend/app/schemas/organizations.py:168` — `ConnectOnboardingOut`
- `backend/app/services/organizations_service.py:311` — `start_connect_onboarding`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ConnectOnboardingOut`](#connectonboardingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/organizations/me/connect/complete`

**Connect Complete**

Dev shortcut to mark Connect active (production: Stripe webhook).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/organizations.py:343` |
| Operation ID | `connect_complete_api_v1_organizations_me_connect_complete_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/organizations_service.py:321` — `mark_connect_active`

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
| `404` | Not found. |

## PATCH `/api/v1/organizations/me/enrollment`

**Set Enrollment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/organizations.py:357` |
| Operation ID | `set_enrollment_api_v1_organizations_me_enrollment_patch` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/organizations_service.py:378` — `update_enrollment_mode`

**Request body** (`application/json`): [`EnrollmentModeUpdate`](#enrollmentmodeupdate)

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

## PATCH `/api/v1/organizations/me/name`

**Set Org Name**

Rename the gym (owner/manager, Section 4.4).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/organizations.py:368` |
| Operation ID | `set_org_name_api_v1_organizations_me_name_patch` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/organizations_service.py:384` — `update_org_name`

**Request body** (`application/json`): [`OrgNameUpdate`](#orgnameupdate)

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

## PATCH `/api/v1/organizations/me/gym-status`

**Set Gym Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `toggle_gym_status` |
| Handler | `backend/app/api/v1/routes/organizations.py:381` |
| Operation ID | `set_gym_status_api_v1_organizations_me_gym_status_patch` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/organizations_service.py:393` — `update_gym_status`

**Request body** (`application/json`): [`GymStatusUpdate`](#gymstatusupdate)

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

## POST `/api/v1/organizations/me/rotate-code`

**Rotate Org Code**

Rotate the org code (web-only, owner). Revokes member sessions (Section 7.5).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/organizations.py:392` |
| Operation ID | `rotate_org_code_api_v1_organizations_me_rotate_code_post` |

**Calls into**

- `backend/app/schemas/organizations.py:173` — `OrgCodeRotateOut`
- `backend/app/services/organizations_service.py:331` — `rotate_org_code`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`OrgCodeRotateOut`](#orgcoderotateout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `500` | Could not generate unique org code. |

## GET `/api/v1/organizations/me/invoice-settings`

**Get Invoice Settings**

The org's B2B invoice template (office vertical; blank for gym/academy).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/organizations.py:404` |
| Operation ID | `get_invoice_settings_api_v1_organizations_me_invoice_settings_get` |

**Calls into**

- `backend/app/schemas/organizations.py:213` — `InvoiceSettings`
- `backend/app/services/organizations_service.py:401` — `invoice_settings`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`InvoiceSettings`](#invoicesettings) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |

## PUT `/api/v1/organizations/me/invoice-settings`

**Set Invoice Settings**

Persist the invoice template. Owner-only; flips the 'invoices' checklist step.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/organizations.py:411` |
| Operation ID | `set_invoice_settings_api_v1_organizations_me_invoice_settings_put` |

**Calls into**

- `backend/app/schemas/organizations.py:213` — `InvoiceSettings`
- `backend/app/services/organizations_service.py:411` — `update_invoice_settings`

**Request body** (`application/json`): [`InvoiceSettings`](#invoicesettings)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`InvoiceSettings`](#invoicesettings) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `422` | Nothing to update. |

---

## Schemas

### CheckoutConfirmIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `session_id` | `string` | yes |  | Session Id |

### CheckoutSessionOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `checkout_url` | `string` | yes |  | Checkout Url |
| `session_id` | `string` | yes |  | Session Id |

### ConnectOnboardingOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `account_id` | `string` | yes |  | Account Id |
| `onboarding_url` | `string` | yes |  | Onboarding Url |

### CreateOrganizationRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `details` | [`GymDetails`](#gymdetails) | yes |  |  |
| `tier` | [`SaasTier`](#saastier) | yes |  |  |
| `payment_token` | `string` | no | `'tok_stub'` | Payment Token |

### EnrollmentModeUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `enrollment_mode` | [`EnrollmentMode`](#enrollmentmode) | yes |  |  |

### GymStatusUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `gym_status` | [`GymStatus`](#gymstatus) | yes |  |  |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### InvoiceSettings

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `legal_name` | `string`? | no |  | Legal Name |
| `address` | `string`? | no |  | Address |
| `tax_id` | `string`? | no |  | Tax Id |
| `payment_terms_days` | `integer`? | no |  | Payment Terms Days |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### OrgCodeRotateOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |

### OrgNameUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |

### OrganizationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `org_code` | `string` | yes |  | Org Code |
| `saas_tier` | `string` | yes |  | Saas Tier |
| `saas_status` | `string` | yes |  | Saas Status |
| `enrollment_mode` | `string` | yes |  | Enrollment Mode |
| `gym_status` | `string` | yes |  | Gym Status |
| `member_cap` | `integer`? | yes |  | Member Cap |
| `stripe_connect_status` | `string` | yes |  | Stripe Connect Status |
| `accent_color` | `string`? | no |  | Accent Color |
| `logo_url` | `string`? | no |  | Logo Url |
| `mfa_required` | `boolean` | no | `False` | Mfa Required |
| `industry` | `string` | no | `'gym'` | Industry |
| `default_currency` | `string` | no | `'USD'` | Default Currency |
| `country` | `string` | no | `'US'` | Country |
| `timezone` | `string` | no | `'UTC'` | Timezone |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `onboarding_complete` | `boolean` | no | `True` | Onboarding Complete |

### OwnerOnboardingRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `full_name` | `string` | yes |  | Full Name |
| `phone` | `string`? | no |  | Phone |
| `cnic` | `string`? | no |  | Cnic |
| `occupation` | `string`? | no |  | Occupation |
| `education` | `string`? | no |  | Education |
| `address` | `string`? | no |  | Address |
| `city` | `string`? | no |  | City |
| `date_of_birth` | `string` (date)? | no |  | Date Of Birth |
| `gender` | [`Gender`](#gender)? | no |  |  |
| `emergency_contact` | `string`? | no |  | Emergency Contact |
| `details` | [`GymDetails`](#gymdetails) | yes |  |  |
| `tier` | [`SaasTier`](#saastier) | yes |  |  |
| `return_to` | enum(`web`, `mobile`) | no | `'web'` | Return To |

### RegisterGymRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `owner_email` | `string` (email)? | no |  | Owner Email |
| `details` | [`GymDetails`](#gymdetails) | yes |  |  |
| `tier` | [`SaasTier`](#saastier) | yes |  |  |
| `payment_token` | `string` | no | `'tok_stub'` | Payment Token |

### RegisterGymResponse

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `organization` | [`OrganizationOut`](#organizationout) | yes |  |  |
| `access_token` | `string` | yes |  | Access Token |
| `refresh_token` | `string` | yes |  | Refresh Token |
| `token_type` | `string` | no | `'bearer'` | Token Type |

### SetupChecklist

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `gym_registered` | `boolean` | no | `True` | Gym Registered |
| `saas_active` | `boolean` | yes |  | Saas Active |
| `stripe_connected` | `boolean` | yes |  | Stripe Connected |
| `plan_published` | `boolean` | yes |  | Plan Published |
| `enrollment_configured` | `boolean` | yes |  | Enrollment Configured |
| `staff_invited` | `boolean` | yes |  | Staff Invited |
| `office_configured` | `boolean` | yes |  | Office Configured |
| `member_signup_unblocked` | `boolean` | yes |  | Member Signup Unblocked |
| `steps` | object[] | no | `[]` | Steps |

### GymDetails

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `country` | `string` | no | `'US'` | Country |
| `timezone` | `string` | no | `'UTC'` | Timezone |
| `default_currency` | `string` | no | `'USD'` | Default Currency |
| `address` | `string`? | no |  | Address |
| `logo_url` | `string`? | no |  | Logo Url |
| `accent_color` | `string`? | no |  | Accent Color |
| `working_hours` | `string`? | no |  | Working Hours |
| `industry` | `string` | no | `'gym'` | Industry |

### SaasTier

Allowed values: `starter`, `pro`, `enterprise`

### EnrollmentMode

Allowed values: `open`, `approved`, `invite_only`

### GymStatus

Allowed values: `open`, `closed`, `half_day`

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### Gender

Allowed values: `male`, `female`, `other`
