# Saas Billing API

> Generated from `backend/app/api/v1/routes/saas_billing.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

12 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| POST | `/api/v1/saas-billing/portal` | Billing Portal |
| GET | `/api/v1/saas-billing/status` | Saas Status |
| POST | `/api/v1/saas-billing/upgrade` | Upgrade |
| POST | `/api/v1/saas-billing/downgrade` | Downgrade |
| POST | `/api/v1/saas-billing/cancel` | Cancel |
| POST | `/api/v1/saas-billing/resume` | Resume |
| POST | `/api/v1/saas-billing/schedule/cancel` | Cancel Scheduled Change |
| GET | `/api/v1/saas-billing/vault` | Vault |
| GET | `/api/v1/saas-billing/subscription` | Subscription |
| POST | `/api/v1/saas-billing/confirm` | Confirm Checkout |
| GET | `/api/v1/saas-billing/invoices` | Invoices |
| GET | `/api/v1/saas-billing/invoices/{invoice_id}/pdf` | Invoice Pdf |

---

## POST `/api/v1/saas-billing/portal`

**Billing Portal**

Open Stripe's hosted billing page for the current workspace customer.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/saas_billing.py:43` |
| Operation ID | `billing_portal_api_v1_saas_billing_portal_post` |

**Calls into**

- `backend/app/integrations/stripe_client.py:199` — `StripePlatform.create_billing_portal`
- `backend/app/schemas/saas_billing.py:17` — `BillingPortalOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`BillingPortalOut`](#billingportalout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `409` | No Stripe customer is linked to this workspace. |
| `503` | Stripe billing management is unavailable. Check the Stripe Customer Portal settings and try again. |

## GET `/api/v1/saas-billing/status`

**Saas Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/saas_billing.py:64` |
| Operation ID | `saas_status_api_v1_saas_billing_status_get` |

**Calls into**

- `backend/app/schemas/saas_billing.py:21` — `SaasStatusOut`
- `backend/app/services/saas_billing_service.py:59` — `status`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SaasStatusOut`](#saasstatusout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/saas-billing/upgrade`

**Upgrade**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:74` |
| Operation ID | `upgrade_api_v1_saas_billing_upgrade_post` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:78` — `change_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`TierChangeRequest`](#tierchangerequest)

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
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `409` | Choose a higher priced plan.; Choose a lower priced plan.; No workspace subscription is linked. Resume a plan from Billing.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; Resolve the current subscription or its scheduled change in Stripe first.; Resume or settle your current subscription before changing plans.; Resume the scheduled cancellation before changing tiers.; Stripe did not return a valid billing period for this change.; Stripe has not activated the changed plan.; Subscription does not match this workspace.; This plan supports … members; your workspace has ….; This subscription requires a custom billing change. |
| `422` | Contact support for Enterprise billing.; Idempotency key reused with a different request body. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## POST `/api/v1/saas-billing/downgrade`

**Downgrade**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:82` |
| Operation ID | `downgrade_api_v1_saas_billing_downgrade_post` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:78` — `change_plan`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`TierChangeRequest`](#tierchangerequest)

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
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `409` | Choose a higher priced plan.; Choose a lower priced plan.; No workspace subscription is linked. Resume a plan from Billing.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; Resolve the current subscription or its scheduled change in Stripe first.; Resume or settle your current subscription before changing plans.; Resume the scheduled cancellation before changing tiers.; Stripe did not return a valid billing period for this change.; Stripe has not activated the changed plan.; Subscription does not match this workspace.; This plan supports … members; your workspace has ….; This subscription requires a custom billing change. |
| `422` | Contact support for Enterprise billing.; Idempotency key reused with a different request body. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## POST `/api/v1/saas-billing/cancel`

**Cancel**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:90` |
| Operation ID | `cancel_api_v1_saas_billing_cancel_post` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:167` — `cancel`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`CancelSubscriptionRequest`](#cancelsubscriptionrequest)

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
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `409` | No workspace subscription is linked. Resume a plan from Billing.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; Subscription does not match this workspace. |
| `422` | Idempotency key reused with a different request body. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## POST `/api/v1/saas-billing/resume`

**Resume**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:98` |
| Operation ID | `resume_api_v1_saas_billing_resume_post` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:191` — `resume`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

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
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `409` | No workspace subscription is linked. Resume a plan from Billing.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; Settle your existing subscription through the billing portal first.; Subscription does not match this workspace. |
| `422` | Idempotency key reused with a different request body. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## POST `/api/v1/saas-billing/schedule/cancel`

**Cancel Scheduled Change**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:105` |
| Operation ID | `cancel_scheduled_change_api_v1_saas_billing_schedule_cancel_post` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:222` — `cancel_scheduled_change`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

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
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `409` | No workspace subscription is linked. Resume a plan from Billing.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; Subscription does not match this workspace.; There is no scheduled tier downgrade to cancel. |
| `422` | Idempotency key reused with a different request body. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## GET `/api/v1/saas-billing/vault`

**Vault**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:113` |
| Operation ID | `vault_api_v1_saas_billing_vault_get` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:55` — `vault`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## GET `/api/v1/saas-billing/subscription`

**Subscription**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:118` |
| Operation ID | `subscription_api_v1_saas_billing_subscription_get` |

**Calls into**

- `backend/app/services/workspace_subscription_service.py:27` — `stripe_call`
- `backend/app/services/workspace_subscription_service.py:39` — `period_end`
- `backend/app/services/workspace_subscription_service.py:45` — `subscription`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | Insufficient role; No access to organization |
| `409` | No workspace subscription is linked. Resume a plan from Billing.; Subscription does not match this workspace. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## POST `/api/v1/saas-billing/confirm`

**Confirm Checkout**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner |
| Handler | `backend/app/api/v1/routes/saas_billing.py:133` |
| Operation ID | `confirm_checkout_api_v1_saas_billing_confirm_post` |

**Calls into**

- `backend/app/core/constants.py:36` — `SaasTier`
- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/integrations/stripe_client.py:171` — `StripePlatform.retrieve_checkout_session`
- `backend/app/services/saas_billing_service.py:59` — `status`
- `backend/app/services/workspace_subscription_service.py:27` — `stripe_call`
- `backend/app/services/workspace_subscription_service.py:39` — `period_end`

**Request body** (`application/json`): [`SubscriptionCheckoutConfirm`](#subscriptioncheckoutconfirm)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Checkout session does not match this workspace. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Checkout plan could not be verified.; Payment needs attention. Update your payment method in the billing portal, then retry.; Stripe has not activated this subscription.; Stripe has not completed this subscription checkout.; Stripe has not confirmed the subscription payment. |
| `403` | Insufficient role; No access to organization |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## GET `/api/v1/saas-billing/invoices`

**Invoices**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/saas_billing.py:171` |
| Operation ID | `invoices_api_v1_saas_billing_invoices_get` |

**Calls into**

- `backend/app/schemas/saas_billing.py:33` — `InvoiceOut`
- `backend/app/schemas/saas_billing.py:43` — `InvoicePageOut`
- `backend/app/services/saas_billing_service.py:129` — `list_invoices`
- `backend/app/services/workspace_subscription_service.py:27` — `stripe_call`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `starting_after` | query | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`InvoicePageOut`](#invoicepageout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Payment needs attention. Update your payment method in the billing portal, then retry. |
| `403` | No access to organization; This action is not permitted for your role. |
| `503` | Stripe billing is not configured.; Stripe could not complete this billing action. Your request can be retried safely. |

## GET `/api/v1/saas-billing/invoices/{invoice_id}/pdf`

**Invoice Pdf**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/saas_billing.py:202` |
| Operation ID | `invoice_pdf_api_v1_saas_billing_invoices__invoice_id__pdf_get` |

**Calls into**

- `backend/app/services/saas_billing_service.py:142` — `get_invoice_pdf`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invoice_id` | path | `string` | yes |  |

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
| `404` | Invoice not found |

---

## Schemas

### BillingPortalOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `url` | `string` | yes |  | Url |

### CancelSubscriptionRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `timing` | enum(`now`, `period_end`) | no | `'period_end'` | Timing |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### InvoicePageOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | [`app__schemas__saas_billing__InvoiceOut`](#app-schemas-saas-billing-invoiceout)[] | yes |  | Items |
| `has_more` | `boolean` | no | `False` | Has More |

### SaasStatusOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `saas_tier` | `string` | yes |  | Saas Tier |
| `saas_status` | `string` | yes |  | Saas Status |
| `member_cap` | `integer`? | yes |  | Member Cap |
| `current_member_count` | `integer` | yes |  | Current Member Count |
| `current_period_end` | `string` (date-time)? | yes |  | Current Period End |
| `grace_until` | `string` (date-time)? | yes |  | Grace Until |
| `read_only` | `boolean` | yes |  | Read Only |
| `retry_count` | `integer` | no | `0` | Retry Count |
| `state_changed_at` | `string` (date-time)? | no |  | State Changed At |

### SubscriptionCheckoutConfirm

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `session_id` | `string` | yes |  | Session Id |

### TierChangeRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `tier` | [`SaasTier`](#saastier) | yes |  |  |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### app__schemas__saas_billing__InvoiceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `amount` | `number` | yes |  | Amount |
| `currency` | `string` | yes |  | Currency |
| `status` | `string` | yes |  | Status |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `source` | enum(`stripe`, `local`) | no | `'local'` | Source |
| `invoice_pdf_url` | `string`? | no |  | Invoice Pdf Url |

### SaasTier

Allowed values: `starter`, `pro`, `enterprise`
