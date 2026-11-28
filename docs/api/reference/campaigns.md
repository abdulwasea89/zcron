# Campaigns API

> Generated from `backend/app/api/v1/routes/campaigns.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

10 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/campaigns/{campaign_id}/performance` | Campaign Performance |
| POST | `/api/v1/campaigns/{campaign_id}/payments` | Attribute Campaign Payment |
| DELETE | `/api/v1/campaigns/{campaign_id}/payments/{payment_id}` | Remove Campaign Payment |
| POST | `/api/v1/campaigns` | Create Campaign |
| GET | `/api/v1/campaigns/preview/{campaign_id}` | Preview Campaign |
| POST | `/api/v1/campaigns/{campaign_id}/schedule` | Schedule Campaign |
| POST | `/api/v1/campaigns/{campaign_id}/send` | Send Campaign |
| POST | `/api/v1/campaigns/{campaign_id}/cancel` | Cancel Campaign |
| GET | `/api/v1/campaigns` | List Campaigns |
| GET | `/api/v1/campaigns/{campaign_id}` | Campaign Detail |

---

## GET `/api/v1/campaigns/{campaign_id}/performance`

**Campaign Performance**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:34` |
| Operation ID | `campaign_performance_api_v1_campaigns__campaign_id__performance_get` |

**Calls into**

- `backend/app/services/campaign_performance_service.py:36` — `performance`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |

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
| `404` | Campaign not found in this organization. |

## POST `/api/v1/campaigns/{campaign_id}/payments`

**Attribute Campaign Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/campaigns.py:43` |
| Operation ID | `attribute_campaign_payment_api_v1_campaigns__campaign_id__payments_post` |

**Calls into**

- `backend/app/services/campaign_performance_service.py:55` — `attribute_payment`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`CampaignPaymentIn`](#campaignpaymentin)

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
| `404` | Campaign not found in this organization.; Payment not found. |
| `409` | This payment is already attributed to another campaign. |
| `422` | Choose a successful member payment.; The payment must follow an accepted message to this campaign recipient. |

## DELETE `/api/v1/campaigns/{campaign_id}/payments/{payment_id}`

**Remove Campaign Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/campaigns.py:54` |
| Operation ID | `remove_campaign_payment_api_v1_campaigns__campaign_id__payments__payment_id__delete` |

**Calls into**

- `backend/app/services/campaign_performance_service.py:85` — `remove_attribution`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |
| `payment_id` | path | `string` | yes |  |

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
| `404` | Attributed payment not found.; Campaign not found in this organization. |

## POST `/api/v1/campaigns`

**Create Campaign**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:65` |
| Operation ID | `create_campaign_api_v1_campaigns_post` |

**Calls into**

- `backend/app/services/campaign_service.py:160` — `create_campaign`

**Request body** (`application/json`): [`CampaignCreateIn`](#campaigncreatein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`CampaignOut`](#campaignout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `422` | SMS and WhatsApp campaigns are limited to 200 recipients per send.; WhatsApp campaigns require an approved Content SID.; min_days_since_last_visit must be >= 1.; send_limit must be >= 1.; subject and body are required.; title is required. |

## GET `/api/v1/campaigns/preview/{campaign_id}`

**Preview Campaign**

How many members match, and a sample of who they are. _(from `campaign_service.preview`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:92` |
| Operation ID | `preview_campaign_api_v1_campaigns_preview__campaign_id__get` |

**Calls into**

- `backend/app/schemas/campaign.py:61` — `CampaignPreviewMember`
- `backend/app/schemas/campaign.py:69` — `CampaignPreviewOut`
- `backend/app/services/campaign_service.py:221` — `preview`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignPreviewOut`](#campaignpreviewout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Campaign not found in this organization. |

## POST `/api/v1/campaigns/{campaign_id}/schedule`

**Schedule Campaign**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:106` |
| Operation ID | `schedule_campaign_api_v1_campaigns__campaign_id__schedule_post` |

**Calls into**

- `backend/app/services/campaign_service.py:243` — `schedule`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`CampaignScheduleIn`](#campaignschedulein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignOut`](#campaignout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Campaign not found in this organization. |
| `409` | Cannot schedule a '…' campaign. |

## POST `/api/v1/campaigns/{campaign_id}/send`

**Send Campaign**

Send a campaign to its resolved segment. Resumable and idempotent. _(from `campaign_service.run_campaign`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:123` |
| Operation ID | `send_campaign_api_v1_campaigns__campaign_id__send_post` |

**Calls into**

- `backend/app/schemas/campaign.py:115` — `CampaignRunOut`
- `backend/app/services/campaign_service.py:377` — `run_campaign`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignRunOut`](#campaignrunout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Campaign not found in this organization. |
| `409` | Cannot send a '…' campaign. |
| `422` | An approved WhatsApp template is required. |

## POST `/api/v1/campaigns/{campaign_id}/cancel`

**Cancel Campaign**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:136` |
| Operation ID | `cancel_campaign_api_v1_campaigns__campaign_id__cancel_post` |

**Calls into**

- `backend/app/services/campaign_service.py:271` — `cancel`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignOut`](#campaignout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Campaign not found in this organization. |
| `409` | Cannot cancel a '…' campaign. |

## GET `/api/v1/campaigns`

**List Campaigns**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:148` |
| Operation ID | `list_campaigns_api_v1_campaigns_get` |

**Calls into**

- `backend/app/schemas/campaign.py:97` — `CampaignListOut`
- `backend/app/services/campaign_service.py:467` — `list_campaigns`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignListOut`](#campaignlistout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/campaigns/{campaign_id}`

**Campaign Detail**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_campaigns` |
| Handler | `backend/app/api/v1/routes/campaigns.py:163` |
| Operation ID | `campaign_detail_api_v1_campaigns__campaign_id__get` |

**Calls into**

- `backend/app/schemas/campaign.py:101` — `CampaignDeliveryOut`
- `backend/app/schemas/campaign.py:111` — `CampaignDetailOut`
- `backend/app/services/campaign_service.py:494` — `campaign_detail`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `campaign_id` | path | `string` | yes |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`CampaignDetailOut`](#campaigndetailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Campaign not found in this organization. |

---

## Schemas

### CampaignCreateIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  | Title |
| `subject` | `string` | yes |  | Subject |
| `body` | `string` | yes |  | Body |
| `channel` | [`CampaignChannel`](#campaignchannel) | no | `'in_app'` |  |
| `member_status` | `string`? | no |  | Member Status |
| `plan_id` | `string`? | no |  | Plan Id |
| `min_days_since_last_visit` | `integer`? | no |  | Min Days Since Last Visit |
| `scheduled_at` | `string` (date-time)? | no |  | Scheduled At |
| `send_limit` | `integer` | no | `200` | Send Limit |
| `whatsapp_template_sid` | `string`? | no |  | Whatsapp Template Sid |
| `whatsapp_variables` | map<string, `string`> | no |  | Whatsapp Variables |
| `member_tag` | `string`? | no |  | Member Tag |
| `estimated_unit_cost` | `number` \| `string`? | no |  | Estimated Unit Cost |
| `cost_currency` | `string` | no | `'USD'` | Cost Currency |

### CampaignDetailOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `subject` | `string` | yes |  | Subject |
| `body` | `string` | yes |  | Body |
| `channel` | `string` | yes |  | Channel |
| `status` | `string` | yes |  | Status |
| `member_status` | `string`? | no |  | Member Status |
| `plan_id` | `string`? | no |  | Plan Id |
| `min_days_since_last_visit` | `integer`? | no |  | Min Days Since Last Visit |
| `scheduled_at` | `string` (date-time)? | no |  | Scheduled At |
| `sent_at` | `string` (date-time)? | no |  | Sent At |
| `send_limit` | `integer` | yes |  | Send Limit |
| `sent_count` | `integer` | yes |  | Sent Count |
| `whatsapp_template_sid` | `string`? | no |  | Whatsapp Template Sid |
| `whatsapp_variables` | map<string, `string`> | no |  | Whatsapp Variables |
| `member_tag` | `string`? | no |  | Member Tag |
| `estimated_unit_cost` | `string`? | no |  | Estimated Unit Cost |
| `cost_currency` | `string` | no | `'USD'` | Cost Currency |
| `deliveries` | [`CampaignDeliveryOut`](#campaigndeliveryout)[] | yes |  | Deliveries |

### CampaignListOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `subject` | `string` | yes |  | Subject |
| `body` | `string` | yes |  | Body |
| `channel` | `string` | yes |  | Channel |
| `status` | `string` | yes |  | Status |
| `member_status` | `string`? | no |  | Member Status |
| `plan_id` | `string`? | no |  | Plan Id |
| `min_days_since_last_visit` | `integer`? | no |  | Min Days Since Last Visit |
| `scheduled_at` | `string` (date-time)? | no |  | Scheduled At |
| `sent_at` | `string` (date-time)? | no |  | Sent At |
| `send_limit` | `integer` | yes |  | Send Limit |
| `sent_count` | `integer` | yes |  | Sent Count |
| `whatsapp_template_sid` | `string`? | no |  | Whatsapp Template Sid |
| `whatsapp_variables` | map<string, `string`> | no |  | Whatsapp Variables |
| `member_tag` | `string`? | no |  | Member Tag |
| `estimated_unit_cost` | `string`? | no |  | Estimated Unit Cost |
| `cost_currency` | `string` | no | `'USD'` | Cost Currency |
| `deliveries` | `integer` | yes |  | Deliveries |

### CampaignOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `subject` | `string` | yes |  | Subject |
| `body` | `string` | yes |  | Body |
| `channel` | `string` | yes |  | Channel |
| `status` | `string` | yes |  | Status |
| `member_status` | `string`? | no |  | Member Status |
| `plan_id` | `string`? | no |  | Plan Id |
| `min_days_since_last_visit` | `integer`? | no |  | Min Days Since Last Visit |
| `scheduled_at` | `string` (date-time)? | no |  | Scheduled At |
| `sent_at` | `string` (date-time)? | no |  | Sent At |
| `send_limit` | `integer` | yes |  | Send Limit |
| `sent_count` | `integer` | yes |  | Sent Count |
| `whatsapp_template_sid` | `string`? | no |  | Whatsapp Template Sid |
| `whatsapp_variables` | map<string, `string`> | no |  | Whatsapp Variables |
| `member_tag` | `string`? | no |  | Member Tag |
| `estimated_unit_cost` | `string`? | no |  | Estimated Unit Cost |
| `cost_currency` | `string` | no | `'USD'` | Cost Currency |

### CampaignPaymentIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_id` | `string` | yes |  | Payment Id |

### CampaignPreviewOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `count` | `integer` | yes |  | Count |
| `sample` | [`CampaignPreviewMember`](#campaignpreviewmember)[] | yes |  | Sample |

### CampaignRunOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `targeted` | `integer` | yes |  | Targeted |
| `sent` | `integer` | yes |  | Sent |
| `suppressed` | `integer` | yes |  | Suppressed |
| `failed` | `integer` | yes |  | Failed |

### CampaignScheduleIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `scheduled_at` | `string` (date-time) | yes |  | Scheduled At |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### CampaignChannel

Allowed values: `in_app`, `email`, `both`, `sms`, `whatsapp`

### CampaignDeliveryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string` | yes |  | Member Name |
| `status` | `string` | yes |  | Status |
| `channel` | `string` | yes |  | Channel |
| `delivered_at` | `string` (date-time)? | no |  | Delivered At |
| `delivery_status` | `string`? | no |  | Delivery Status |
| `error` | `string`? | no |  | Error |

### CampaignPreviewMember

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string` | yes |  | Name |
| `email` | `string`? | no |  | Email |
| `phone` | `string`? | no |  | Phone |
| `status` | `string` | yes |  | Status |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
