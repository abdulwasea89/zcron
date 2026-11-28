# Leads API

> Generated from `backend/app/api/v1/routes/leads.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

25 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/leads/capture-integrations` | List Capture Integrations |
| PUT | `/api/v1/leads/capture-integrations/tiktok/credentials` | Configure Tiktok Credentials |
| PUT | `/api/v1/leads/capture-integrations/{provider}` | Connect Capture Integration |
| DELETE | `/api/v1/leads/capture-integrations/{provider}` | Disconnect Capture Integration |
| POST | `/api/v1/leads/webhooks/google_ads/{org_id}` | Google Ads Lead Webhook |
| POST | `/api/v1/leads/webhooks/external_form/{org_id}` | External Form Lead Webhook |
| POST | `/api/v1/leads/webhooks/tiktok/{org_id}` | Tiktok Lead Webhook |
| GET | `/api/v1/leads/public/{org_code}` | Public Inquiry Info |
| POST | `/api/v1/leads/public/{org_code}` | Submit Public Inquiry |
| POST | `/api/v1/leads/{lead_id}/missed-call` | Log Missed Call |
| POST | `/api/v1/leads/{lead_id}/first-contact` | Log First Contact |
| GET | `/api/v1/leads/trial-slots` | Trial Slots |
| GET | `/api/v1/leads/{lead_id}/history` | Lead History |
| GET | `/api/v1/leads/{lead_id}/followups` | List Lead Followups |
| PATCH | `/api/v1/leads/{lead_id}/followups/{followup_id}` | Update Lead Followup |
| GET | `/api/v1/leads` | List Leads |
| GET | `/api/v1/leads/speed-report` | Speed Report |
| GET | `/api/v1/leads/followup-templates` | Get Followup Templates |
| PUT | `/api/v1/leads/followup-templates` | Update Followup Templates |
| POST | `/api/v1/leads` | Create Lead |
| GET | `/api/v1/leads/{lead_id}` | Get Lead |
| GET | `/api/v1/leads/{lead_id}/bookings` | List Lead Bookings |
| POST | `/api/v1/leads/{lead_id}/bookings` | Create Lead Booking |
| PATCH | `/api/v1/leads/{lead_id}/bookings/{booking_id}` | Update Lead Booking |
| PATCH | `/api/v1/leads/{lead_id}` | Update Lead |

---

## GET `/api/v1/leads/capture-integrations`

**List Capture Integrations**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/leads.py:101` |
| Operation ID | `list_capture_integrations_api_v1_leads_capture_integrations_get` |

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
| `404` | Unsupported lead provider. |

## PUT `/api/v1/leads/capture-integrations/tiktok/credentials`

**Configure Tiktok Credentials**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/leads.py:151` |
| Operation ID | `configure_tiktok_credentials_api_v1_leads_capture_integrations_tiktok_credentials_put` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Request body** (`application/json`): [`TikTokCredentials`](#tiktokcredentials)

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
| `404` | Unsupported lead provider. |
| `409` | Enable TikTok lead capture before configuring its app credentials. |

## PUT `/api/v1/leads/capture-integrations/{provider}`

**Connect Capture Integration**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/leads.py:170` |
| Operation ID | `connect_capture_integration_api_v1_leads_capture_integrations__provider__put` |

**Calls into**

- `backend/app/core/security.py:66` — `now_utc`
- `backend/app/models/inbox_channel.py:12` — `InboxChannelConnection`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `provider` | path | `string` | yes |  |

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
| `404` | Unsupported lead provider.; Workspace not found. |
| `422` | Configure a public HTTPS API URL before enabling lead webhooks. |

## DELETE `/api/v1/leads/capture-integrations/{provider}`

**Disconnect Capture Integration**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/leads.py:221` |
| Operation ID | `disconnect_capture_integration_api_v1_leads_capture_integrations__provider__delete` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `provider` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `204` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Unsupported lead provider. |

## POST `/api/v1/leads/webhooks/google_ads/{org_id}`

**Google Ads Lead Webhook**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/leads.py:273` |
| Operation ID | `google_ads_lead_webhook_api_v1_leads_webhooks_google_ads__org_id__post` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid content length.; Invalid lead payload.; Lead payload must be a JSON object. |
| `403` | Invalid Google Ads lead key. |
| `404` | Unsupported lead provider. |
| `413` | Lead payload is too large. |

## POST `/api/v1/leads/webhooks/external_form/{org_id}`

**External Form Lead Webhook**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/leads.py:291` |
| Operation ID | `external_form_lead_webhook_api_v1_leads_webhooks_external_form__org_id__post` |

**Calls into**

- `backend/app/core/rate_limit.py:63` — `RateLimiter.hit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid content length.; Invalid lead payload.; Lead payload must be a JSON object. |
| `403` | Invalid external lead token. |
| `413` | Lead payload is too large. |
| `429` | Too many external lead submissions. Try again shortly. |
| `503` | Rate limiting is temporarily unavailable. |

## POST `/api/v1/leads/webhooks/tiktok/{org_id}`

**Tiktok Lead Webhook**

| | |
| --- | --- |
| Authentication | Public route, verified by the provider's signature or secret token |
| Handler | `backend/app/api/v1/routes/leads.py:321` |
| Operation ID | `tiktok_lead_webhook_api_v1_leads_webhooks_tiktok__org_id__post` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid TikTok event content.; Invalid content length.; Invalid lead payload.; Lead payload must be a JSON object. |
| `403` | Invalid TikTok signature.; Invalid lead provider token.; TikTok lead capture is not configured. |
| `404` | Unsupported lead provider. |
| `413` | Lead payload is too large. |

## GET `/api/v1/leads/public/{org_code}`

**Public Inquiry Info**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/leads.py:387` |
| Operation ID | `public_inquiry_info_api_v1_leads_public__org_code__get` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_code` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | This gym’s inquiry form is unavailable. |

## POST `/api/v1/leads/public/{org_code}`

**Submit Public Inquiry**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/leads.py:398` |
| Operation ID | `submit_public_inquiry_api_v1_leads_public__org_code__post` |

**Calls into**

- `backend/app/core/rate_limit.py:63` — `RateLimiter.hit`
- `backend/app/schemas/leads.py:74` — `LeadCreate`
- `backend/app/services/leads_service.py:278` — `create_lead`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_code` | path | `string` | yes |  |

**Request body** (`application/json`): [`PublicLeadInquiry`](#publicleadinquiry)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | This gym’s inquiry form is unavailable. |
| `409` | A lead with this … already exists. |
| `422` | Invalid lead stage. |
| `429` | Please wait a moment before sending another inquiry. |
| `503` | Rate limiting is temporarily unavailable. |

## POST `/api/v1/leads/{lead_id}/missed-call`

**Log Missed Call**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:433` |
| Operation ID | `log_missed_call_api_v1_leads__lead_id__missed_call_post` |

**Calls into**

- `backend/app/schemas/leads.py:225` — `LeadMissedCallOut`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/leads_service.py:509` — `log_missed_call`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadMissedCallOut`](#leadmissedcallout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Lead not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/leads/{lead_id}/first-contact`

**Log First Contact**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:456` |
| Operation ID | `log_first_contact_api_v1_leads__lead_id__first_contact_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/leads_service.py:193` — `log_first_contact`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`LeadFirstContactIn`](#leadfirstcontactin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadOut`](#leadout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Lead not found. |
| `409` | A closed lead cannot receive a first-contact log.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; The first outreach attempt is already recorded. |
| `422` | Idempotency key reused with a different request body. |

## GET `/api/v1/leads/trial-slots`

**Trial Slots**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:479` |
| Operation ID | `trial_slots_api_v1_leads_trial_slots_get` |

**Calls into**

- `backend/app/services/leads_service.py:560` — `list_trial_slots`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TrialSlotOut`](#trialslotout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/leads/{lead_id}/history`

**Lead History**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:487` |
| Operation ID | `lead_history_api_v1_leads__lead_id__history_get` |

**Calls into**

- `backend/app/services/leads_service.py:65` — `stage_history`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `page` | query | `integer` | no |  |
| `page_size` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadHistoryOut`](#leadhistoryout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Lead not found. |

## GET `/api/v1/leads/{lead_id}/followups`

**List Lead Followups**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:500` |
| Operation ID | `list_lead_followups_api_v1_leads__lead_id__followups_get` |

**Calls into**

- `backend/app/services/leads_service.py:346` — `list_lead_followups`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadFollowUpOut`](#leadfollowupout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Lead not found. |

## PATCH `/api/v1/leads/{lead_id}/followups/{followup_id}`

**Update Lead Followup**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:509` |
| Operation ID | `update_lead_followup_api_v1_leads__lead_id__followups__followup_id__patch` |

**Calls into**

- `backend/app/services/leads_service.py:358` — `update_lead_followup`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `followup_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`LeadFollowUpUpdate`](#leadfollowupupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadFollowUpOut`](#leadfollowupout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Lead follow-up not found.; Lead not found. |
| `409` | This follow-up is already closed.; This follow-up is not due yet. |
| `422` | Invalid follow-up status. |

## GET `/api/v1/leads`

**List Leads**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:526` |
| Operation ID | `list_leads_api_v1_leads_get` |

**Calls into**

- `backend/app/services/leads_service.py:94` — `list_leads`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadOut`](#leadout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/leads/speed-report`

**Speed Report**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:532` |
| Operation ID | `speed_report_api_v1_leads_speed_report_get` |

**Calls into**

- `backend/app/services/leads_service.py:170` — `lead_speed_report`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `days` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadSpeedReportOut`](#leadspeedreportout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/leads/followup-templates`

**Get Followup Templates**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Handler | `backend/app/api/v1/routes/leads.py:541` |
| Operation ID | `get_followup_templates_api_v1_leads_followup_templates_get` |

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

## PUT `/api/v1/leads/followup-templates`

**Update Followup Templates**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_settings` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:561` |
| Operation ID | `update_followup_templates_api_v1_leads_followup_templates_put` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Request body** (`application/json`): [`LeadFollowupTemplatesIn`](#leadfollowuptemplatesin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Workspace not found. |

## POST `/api/v1/leads`

**Create Lead**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:582` |
| Operation ID | `create_lead_api_v1_leads_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/leads_service.py:278` — `create_lead`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`LeadCreate`](#leadcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`LeadOut`](#leadout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `409` | A lead with this … already exists.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body.; Invalid lead stage. |

## GET `/api/v1/leads/{lead_id}`

**Get Lead**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:597` |
| Operation ID | `get_lead_api_v1_leads__lead_id__get` |

**Calls into**

- `backend/app/services/leads_service.py:186` — `get_lead`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadOut`](#leadout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Lead not found. |

## GET `/api/v1/leads/{lead_id}/bookings`

**List Lead Bookings**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/leads.py:603` |
| Operation ID | `list_lead_bookings_api_v1_leads__lead_id__bookings_get` |

**Calls into**

- `backend/app/services/leads_service.py:587` — `list_lead_bookings`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadBookingOut`](#leadbookingout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Lead not found. |

## POST `/api/v1/leads/{lead_id}/bookings`

**Create Lead Booking**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:612` |
| Operation ID | `create_lead_booking_api_v1_leads__lead_id__bookings_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/leads_service.py:603` — `create_lead_booking`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`LeadBookingCreate`](#leadbookingcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`LeadBookingOut`](#leadbookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Lead not found.; Trainer not found in this organization.; Trial class slot not found. |
| `409` | Joined leads cannot book trials or tours.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; This lead already has an active trial or tour.; Trial class slot is full.; Trial class slot is no longer available. |
| `422` | Idempotency key reused with a different request body.; Invalid lead stage.; Tour time must be in the future. |

## PATCH `/api/v1/leads/{lead_id}/bookings/{booking_id}`

**Update Lead Booking**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:649` |
| Operation ID | `update_lead_booking_api_v1_leads__lead_id__bookings__booking_id__patch` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/leads_service.py:672` — `update_lead_booking_status`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `booking_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`LeadBookingStatusUpdate`](#leadbookingstatusupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadBookingOut`](#leadbookingout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Lead booking not found.; Lead not found.; Trial class slot not found. |
| `409` | Completed bookings cannot change status.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body.; Invalid booking status.; Invalid lead stage. |

## PATCH `/api/v1/leads/{lead_id}`

**Update Lead**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/leads.py:683` |
| Operation ID | `update_lead_api_v1_leads__lead_id__patch` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/leads_service.py:391` — `update_lead`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `lead_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string`? | no |  |

**Request body** (`application/json`): [`LeadUpdate`](#leadupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeadOut`](#leadout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Lead not found. |
| `409` | A lead with this … already exists.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Choose a reason when moving a lead to Lost.; Idempotency key reused with a different request body.; Invalid lead stage.; Lost reason can only be set while the lead is Lost. |

---

## Schemas

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LeadBookingCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `booking_type` | enum(`trial`, `tour`) | yes |  | Booking Type |
| `class_session_id` | `string`? | no |  | Class Session Id |
| `trainer_member_id` | `string`? | no |  | Trainer Member Id |
| `starts_at` | `string` (date-time)? | no |  | Starts At |
| `ends_at` | `string` (date-time)? | no |  | Ends At |
| `notes` | `string`? | no |  | Notes |

### LeadBookingOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `lead_id` | `string` | yes |  | Lead Id |
| `booking_type` | `string` | yes |  | Booking Type |
| `class_session_id` | `string`? | yes |  | Class Session Id |
| `class_title` | `string`? | yes |  | Class Title |
| `trainer_member_id` | `string`? | yes |  | Trainer Member Id |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | yes |  | Ends At |
| `status` | `string` | yes |  | Status |
| `notes` | `string`? | yes |  | Notes |
| `attended_at` | `string` (date-time)? | yes |  | Attended At |
| `cancelled_at` | `string` (date-time)? | yes |  | Cancelled At |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `updated_at` | `string` (date-time) | yes |  | Updated At |

### LeadBookingStatusUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `status` | enum(`attended`, `no_show`, `cancelled`) | yes |  | Status |

### LeadCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `email` | `string`? | no |  | Email |
| `phone` | `string`? | no |  | Phone |
| `contact_handle` | `string`? | no |  | Contact Handle |
| `goal` | `string`? | no |  | Goal |
| `budget` | `string`? | no |  | Budget |
| `preferred_times` | `string`? | no |  | Preferred Times |
| `preferences` | `string`? | no |  | Preferences |
| `email_followup_consent` | `boolean` | no | `False` | Email Followup Consent |
| `sms_followup_consent` | `boolean` | no | `False` | Sms Followup Consent |
| `source` | [`LeadSource`](#leadsource) | no | `'staff_entered'` |  |

### LeadFirstContactIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `method` | enum(`call`, `sms`, `email`, `in_person`, `other`) | yes |  | Method |

### LeadFollowUpOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `day` | enum(`0`, `1`, `3`, `7`) | yes |  | Day |
| `due_at` | `string` (date-time) | yes |  | Due At |
| `status` | enum(`scheduled`, `due`, `completed`, `skipped`) | yes |  | Status |
| `completed_at` | `string` (date-time)? | yes |  | Completed At |
| `note` | `string`? | yes |  | Note |
| `email_status` | enum(`pending`, `sent`, `failed`, `skipped`) | yes |  | Email Status |
| `email_sent_at` | `string` (date-time)? | yes |  | Email Sent At |
| `sms_status` | enum(`pending`, `sent`, `failed`, `skipped`) | yes |  | Sms Status |
| `sms_sent_at` | `string` (date-time)? | yes |  | Sms Sent At |

### LeadFollowUpUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `status` | enum(`completed`, `skipped`) | yes |  | Status |
| `note` | `string`? | no |  | Note |

### LeadFollowupTemplatesIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `templates` | map<string, [`LeadFollowupTemplate`](#leadfollowuptemplate)> | yes |  | Templates |

### LeadHistoryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | [`LeadHistoryItem`](#leadhistoryitem)[] | yes |  | Items |
| `total` | `integer` | yes |  | Total |
| `page` | `integer` | yes |  | Page |
| `page_size` | `integer` | yes |  | Page Size |

### LeadMissedCallOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `task_id` | `string` | yes |  | Task Id |
| `conversation_id` | `string`? | yes |  | Conversation Id |
| `sms_status` | enum(`sent`, `failed`, `skipped_no_consent`, `skipped_no_phone`) | yes |  | Sms Status |

### LeadOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `email` | `string`? | yes |  | Email |
| `phone` | `string`? | yes |  | Phone |
| `contact_handle` | `string`? | yes |  | Contact Handle |
| `goal` | `string`? | yes |  | Goal |
| `budget` | `string`? | yes |  | Budget |
| `preferred_times` | `string`? | yes |  | Preferred Times |
| `preferences` | `string`? | yes |  | Preferences |
| `source` | `string` | yes |  | Source |
| `stage` | `string` | yes |  | Stage |
| `profile_sources` | map<string, `string`> | yes |  | Profile Sources |
| `email_followup_consent` | `boolean` | yes |  | Email Followup Consent |
| `email_followup_consent_at` | `string` (date-time)? | yes |  | Email Followup Consent At |
| `sms_followup_consent` | `boolean` | yes |  | Sms Followup Consent |
| `sms_followup_consent_at` | `string` (date-time)? | yes |  | Sms Followup Consent At |
| `lost_reason` | `string`? | yes |  | Lost Reason |
| `first_contacted_at` | `string` (date-time)? | no |  | First Contacted At |
| `first_contact_logged` | `boolean` | no | `False` | First Contact Logged |
| `first_contact_delivery_status` | `string` | no | `'unknown'` | First Contact Delivery Status |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `updated_at` | `string` (date-time) | yes |  | Updated At |
| `lead_score` | `integer` | yes |  | Lead Score |
| `lead_score_factors` | `string`[] | yes |  | Lead Score Factors |

### LeadSpeedReportOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `days` | `integer` | yes |  | Days |
| `leads` | `integer` | yes |  | Leads |
| `contacted` | `integer` | yes |  | Contacted |
| `uncontacted` | `integer` | yes |  | Uncontacted |
| `response_rate` | `number` | yes |  | Response Rate |
| `median_minutes` | `number`? | yes |  | Median Minutes |
| `delivery_confirmed` | `integer` | yes |  | Delivery Confirmed |
| `delivery_failed` | `integer` | yes |  | Delivery Failed |
| `delivery_unconfirmed` | `integer` | yes |  | Delivery Unconfirmed |
| `by_source` | [`LeadSpeedSourceOut`](#leadspeedsourceout)[] | yes |  | By Source |
| `by_staff` | [`LeadSpeedStaffOut`](#leadspeedstaffout)[] | yes |  | By Staff |

### LeadUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string`? | no |  | Name |
| `email` | `string`? | no |  | Email |
| `phone` | `string`? | no |  | Phone |
| `contact_handle` | `string`? | no |  | Contact Handle |
| `goal` | `string`? | no |  | Goal |
| `budget` | `string`? | no |  | Budget |
| `preferred_times` | `string`? | no |  | Preferred Times |
| `preferences` | `string`? | no |  | Preferences |
| `email_followup_consent` | `boolean`? | no |  | Email Followup Consent |
| `sms_followup_consent` | `boolean`? | no |  | Sms Followup Consent |
| `source` | [`LeadSource`](#leadsource)? | no |  |  |
| `stage` | `string`? | no |  | Stage |
| `lost_reason` | enum(`price`, `schedule`, `timing`, `location`, `joined_elsewhere`, `no_response`, `not_interested`, `other`)? | no |  | Lost Reason |

### PublicLeadInquiry

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `name` | `string` | yes |  | Name |
| `email` | `string`? | no |  | Email |
| `phone` | `string`? | no |  | Phone |
| `goal` | `string`? | no |  | Goal |
| `website` | `string` | no | `''` | Website |

### TikTokCredentials

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `client_key` | `string` | yes |  | Client Key |
| `client_secret` | `string` | yes |  | Client Secret |

### TrialSlotOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `trainer_member_id` | `string`? | yes |  | Trainer Member Id |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time)? | yes |  | Ends At |
| `capacity` | `integer` | yes |  | Capacity |
| `booked_count` | `integer` | yes |  | Booked Count |
| `remaining_capacity` | `integer` | yes |  | Remaining Capacity |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### LeadSource

Allowed values: `staff_entered`, `web_form`, `phone`, `walk_in`, `referral`, `whatsapp`, `sms`, `instagram`, `facebook`, `google`, `tiktok`, `line`, `wechat`, `other`

### LeadFollowupTemplate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `subject` | `string` | yes |  | Subject |
| `body` | `string` | yes |  | Body |
| `sms_body` | `string` | yes |  | Sms Body |

### LeadHistoryItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `previous_stage` | `string`? | yes |  | Previous Stage |
| `stage` | `string` | yes |  | Stage |
| `actor_name` | `string`? | yes |  | Actor Name |
| `actor_user_id` | `string`? | yes |  | Actor User Id |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `origin` | `string` | yes |  | Origin |
| `created` | `boolean` | yes |  | Created |

### LeadSpeedSourceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `source` | `string` | yes |  | Source |
| `leads` | `integer` | yes |  | Leads |
| `contacted` | `integer` | yes |  | Contacted |
| `response_rate` | `number` | yes |  | Response Rate |
| `median_minutes` | `number`? | yes |  | Median Minutes |
| `conversions` | `integer` | yes |  | Conversions |
| `conversion_rate` | `number` | yes |  | Conversion Rate |

### LeadSpeedStaffOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `staff_name` | `string` | yes |  | Staff Name |
| `contacted` | `integer` | yes |  | Contacted |
| `median_minutes` | `number` | yes |  | Median Minutes |
| `conversions` | `integer` | yes |  | Conversions |
| `conversion_rate` | `number` | yes |  | Conversion Rate |
