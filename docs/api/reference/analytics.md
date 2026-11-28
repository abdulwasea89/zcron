# Analytics API

> Generated from `backend/app/api/v1/routes/analytics.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

8 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/analytics/dashboard/hidden-attention` | Hidden Attention |
| POST | `/api/v1/analytics/dashboard/hidden-attention` | Hide Attention |
| DELETE | `/api/v1/analytics/dashboard/hidden-attention` | Restore Attention |
| GET | `/api/v1/analytics/headline` | Headline |
| GET | `/api/v1/analytics/revenue` | Revenue |
| GET | `/api/v1/analytics/period` | Period Report |
| GET | `/api/v1/analytics/period/payments` | Period Payments |
| GET | `/api/v1/analytics/period/members` | Period Members |

---

## GET `/api/v1/analytics/dashboard/hidden-attention`

**Hidden Attention**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/analytics.py:44` |
| Operation ID | `hidden_attention_api_v1_analytics_dashboard_hidden_attention_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |
| `404` | Staff membership not found. |

## POST `/api/v1/analytics/dashboard/hidden-attention`

**Hide Attention**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/analytics.py:50` |
| Operation ID | `hide_attention_api_v1_analytics_dashboard_hidden_attention_post` |

**Request body** (`application/json`): [`DashboardHideIn`](#dashboardhidein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |
| `404` | Staff membership not found. |

## DELETE `/api/v1/analytics/dashboard/hidden-attention`

**Restore Attention**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/analytics.py:58` |
| Operation ID | `restore_attention_api_v1_analytics_dashboard_hidden_attention_delete` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |
| `404` | Staff membership not found. |

## GET `/api/v1/analytics/headline`

**Headline**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/analytics.py:66` |
| Operation ID | `headline_api_v1_analytics_headline_get` |

**Calls into**

- `backend/app/schemas/analytics.py:16` — `HeadlineMetrics`
- `backend/app/services/analytics_service.py:122` — `headline_metrics`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`HeadlineMetrics`](#headlinemetrics) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |

## GET `/api/v1/analytics/revenue`

**Revenue**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/analytics.py:77` |
| Operation ID | `revenue_api_v1_analytics_revenue_get` |

**Calls into**

- `backend/app/schemas/analytics.py:43` — `RevenueAnalytics`
- `backend/app/services/analytics_service.py:211` — `revenue_analytics`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`RevenueAnalytics`](#revenueanalytics) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/analytics/period`

**Period Report**

Totals for a date range next to a comparison window (previous period,
same dates last year, or none), with a trend series for drill-down.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/analytics.py:86` |
| Operation ID | `period_report_api_v1_analytics_period_get` |

**Calls into**

- `backend/app/services/analytics_period_service.py:223` — `period_report`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date) | yes |  |
| `date_to` | query | `string` (date) | yes |  |
| `compare` | query | `string` | no |  |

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
| `422` | Choose a date range of at most 366 days, with the end on or after the start.; compare must be previous_period, previous_year, or none. |

## GET `/api/v1/analytics/period/payments`

**Period Payments**

The payments and refunds behind one number on the analytics page.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/analytics.py:100` |
| Operation ID | `period_payments_api_v1_analytics_period_payments_get` |

**Calls into**

- `backend/app/services/analytics_period_service.py:306` — `money_details`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date) | yes |  |
| `date_to` | query | `string` (date) | yes |  |
| `currency` | query | `string` | yes |  |
| `method` | query | `string`? | no |  |
| `bucket` | query | `string`? | no |  |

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
| `422` | The bucket is outside the selected dates.; Unknown payment method.; bucket must be YYYY-MM-DD or YYYY-MM. |

## GET `/api/v1/analytics/period/members`

**Period Members**

The members counted as new, or whose membership ended, in the period.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/analytics.py:123` |
| Operation ID | `period_members_api_v1_analytics_period_members_get` |

**Calls into**

- `backend/app/services/analytics_period_service.py:343` — `member_details`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `date_from` | query | `string` (date) | yes |  |
| `date_to` | query | `string` (date) | yes |  |
| `kind` | query | `string` | yes |  |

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
| `422` | Choose a date range of at most 366 days, with the end on or after the start.; kind must be new or ended. |

---

## Schemas

### DashboardHideIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `key` | `string` | yes |  | Key |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### HeadlineMetrics

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `today_check_ins` | `integer`? | no |  | Today Check Ins |
| `members_slipping` | `integer`? | no |  | Members Slipping |
| `today_revenue` | `number`? | no |  | Today Revenue |
| `pending_receipts` | `integer`? | no |  | Pending Receipts |
| `pending_approvals` | `integer`? | no |  | Pending Approvals |
| `active_members` | `integer`? | no |  | Active Members |
| `occupied_seats` | `integer`? | no |  | Occupied Seats |
| `occupancy_pct` | `number`? | no |  | Occupancy Pct |
| `space_mrr` | `number`? | no |  | Space Mrr |
| `outstanding_invoices` | `number`? | no |  | Outstanding Invoices |

### RevenueAnalytics

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `total_revenue` | `number` | yes |  | Total Revenue |
| `revenue_by_method` | map<string, `number`> | yes |  | Revenue By Method |
| `member_count_by_status` | map<string, `integer`> | yes |  | Member Count By Status |
| `active_members` | `integer` | yes |  | Active Members |
| `churn_count` | `integer` | yes |  | Churn Count |
| `currency` | `string` | yes |  | Currency |
| `revenue_by_currency` | map<string, [`CurrencyRevenue`](#currencyrevenue)> | no |  | Revenue By Currency |
| `operating_expenses_by_currency` | map<string, `string`> | no |  | Operating Expenses By Currency |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### CurrencyRevenue

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `total_revenue` | `string` | yes |  | Total Revenue |
| `revenue_by_method` | map<string, `string`> | yes |  | Revenue By Method |
