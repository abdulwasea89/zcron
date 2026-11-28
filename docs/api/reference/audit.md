# Audit API

> Generated from `backend/app/api/v1/routes/audit.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

3 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/audit/integrity` | Audit Integrity |
| GET | `/api/v1/audit` | List Audit Logs |
| GET | `/api/v1/audit/actions` | List Actions |

---

## GET `/api/v1/audit/integrity`

**Audit Integrity**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_audit_log` |
| Handler | `backend/app/api/v1/routes/audit.py:21` |
| Operation ID | `audit_integrity_api_v1_audit_integrity_get` |

**Calls into**

- `backend/app/services/audit_service.py:113` — `verify_audit_chain`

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

## GET `/api/v1/audit`

**List Audit Logs**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_audit_log` |
| Handler | `backend/app/api/v1/routes/audit.py:49` |
| Operation ID | `list_audit_logs_api_v1_audit_get` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/schemas/audit.py:10` — `AuditLogOut`
- `backend/app/schemas/audit.py:25` — `AuditLogPage`
- `backend/app/services/audit_service.py:134` — `list_audit_logs`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `action` | query | `string`? | no |  |
| `entity_type` | query | `string`? | no |  |
| `entity_id` | query | `string`? | no |  |
| `actor_user_id` | query | `string`? | no |  |
| `search` | query | `string`? | no |  |
| `date_from` | query | `string`? | no |  |
| `date_to` | query | `string`? | no |  |
| `page` | query | `integer` | no |  |
| `page_size` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AuditLogPage`](#auditlogpage) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/audit/actions`

**List Actions**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_audit_log` |
| Handler | `backend/app/api/v1/routes/audit.py:89` |
| Operation ID | `list_actions_api_v1_audit_actions_get` |

**Calls into**

- `backend/app/services/audit_service.py:205` — `distinct_actions`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AuditActionGroup`](#auditactiongroup)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

---

## Schemas

### AuditActionGroup

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `domain` | `string` | yes |  | Domain |
| `actions` | `string`[] | yes |  | Actions |

### AuditLogPage

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | [`AuditLogOut`](#auditlogout)[] | yes |  | Items |
| `total` | `integer` | yes |  | Total |
| `page` | `integer` | yes |  | Page |
| `page_size` | `integer` | yes |  | Page Size |
| `total_pages` | `integer` | yes |  | Total Pages |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### AuditLogOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `action` | `string` | yes |  | Action |
| `actor_user_id` | `string`? | no |  | Actor User Id |
| `actor_email` | `string`? | no |  | Actor Email |
| `actor_name` | `string`? | no |  | Actor Name |
| `entity_type` | `string`? | no |  | Entity Type |
| `entity_id` | `string`? | no |  | Entity Id |
| `old_values` | object? | no |  | Old Values |
| `new_values` | object? | no |  | New Values |
| `metadata` | object? | no |  | Metadata |
| `ip_address` | `string`? | no |  | Ip Address |
| `created_at` | `string` (date-time) | yes |  | Created At |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
