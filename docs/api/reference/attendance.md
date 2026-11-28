# Attendance API

> Generated from `backend/app/api/v1/routes/attendance.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

10 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| POST | `/api/v1/attendance/card/check-in` | Card Check In |
| PUT | `/api/v1/attendance/members/{member_id}/card` | Assign Attendance Card |
| DELETE | `/api/v1/attendance/members/{member_id}/card` | Remove Attendance Card |
| GET | `/api/v1/attendance/members` | Search Members |
| GET | `/api/v1/attendance/roster` | Roster |
| POST | `/api/v1/attendance/sync` | Sync |
| POST | `/api/v1/attendance/check-in` | Check In |
| GET | `/api/v1/attendance/today` | Today |
| GET | `/api/v1/attendance/members/{member_id}/visits` | Member Visits |
| GET | `/api/v1/attendance/summary` | Summary |

---

## POST `/api/v1/attendance/card/check-in`

**Card Check In**

Resolve an organization-scoped card UID and record a card check-in.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/attendance.py:46` |
| Operation ID | `card_check_in_api_v1_attendance_card_check_in_post` |

**Calls into**

- `backend/app/schemas/attendance.py:35` — `CheckInOut`
- `backend/app/services/attendance_service.py:264` — `record_checkin`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`AttendanceCardCheckIn`](#attendancecardcheckin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`CheckInOut`](#checkinout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this organization.; This card is not linked to a member in this workspace. |
| `422` | Enter a valid card identifier. |

## PUT `/api/v1/attendance/members/{member_id}/card`

**Assign Attendance Card**

Assign or replace an RFID card for an organization member.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/attendance.py:76` |
| Operation ID | `assign_attendance_card_api_v1_attendance_members__member_id__card_put` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`AttendanceCardAssign`](#attendancecardassign)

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
| `404` | Member not found in this organization. |
| `409` | This card is already linked to another member. |
| `422` | Enter a valid card identifier. |

## DELETE `/api/v1/attendance/members/{member_id}/card`

**Remove Attendance Card**

Unlink a lost or retired card from a member.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/attendance.py:119` |
| Operation ID | `remove_attendance_card_api_v1_attendance_members__member_id__card_delete` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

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
| `404` | Member not found in this organization. |

## GET `/api/v1/attendance/members`

**Search Members**

Search members by name/email/phone for the check-in box.

Uses ``TAKE_ATTENDANCE`` (front desk included) rather than the admin member
directory, which front desk cannot read. Each hit carries its status card.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/attendance.py:144` |
| Operation ID | `search_members_api_v1_attendance_members_get` |

**Calls into**

- `backend/app/schemas/attendance.py:102` — `AttendanceMember`
- `backend/app/services/attendance_service.py:641` — `search_members`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `q` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AttendanceMember`](#attendancemember)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/attendance/roster`

**Roster**

Everyone in the org (id/name/email/status) for offline check-in search.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/attendance.py:163` |
| Operation ID | `roster_api_v1_attendance_roster_get` |

**Calls into**

- `backend/app/schemas/attendance.py:102` — `AttendanceMember`
- `backend/app/services/attendance_service.py:610` — `list_roster`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AttendanceMember`](#attendancemember)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/attendance/sync`

**Sync**

Flush offline-queued check-ins (idempotent per item).

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/attendance.py:174` |
| Operation ID | `sync_api_v1_attendance_sync_post` |

**Calls into**

- `backend/app/schemas/attendance.py:135` — `SyncResult`
- `backend/app/schemas/attendance.py:142` — `SyncOut`
- `backend/app/services/attendance_service.py:264` — `record_checkin`

**Request body** (`application/json`): [`SyncIn`](#syncin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SyncOut`](#syncout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this organization. |

## POST `/api/v1/attendance/check-in`

**Check In**

Log a member visit (manual or QR) and return status-on-check-in.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `take_attendance` |
| Handler | `backend/app/api/v1/routes/attendance.py:200` |
| Operation ID | `check_in_api_v1_attendance_check_in_post` |

**Calls into**

- `backend/app/schemas/attendance.py:35` — `CheckInOut`
- `backend/app/services/attendance_service.py:264` — `record_checkin`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`CheckInCreate`](#checkincreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`CheckInOut`](#checkinout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found in this organization. |

## GET `/api/v1/attendance/today`

**Today**

Today's check-ins with member names and their status card, newest first. _(from `attendance_service.list_today`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/attendance.py:221` |
| Operation ID | `today_api_v1_attendance_today_get` |

**Calls into**

- `backend/app/schemas/attendance.py:64` — `AttendanceOut`
- `backend/app/services/attendance_service.py:458` — `list_today`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AttendanceOut`](#attendanceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |

## GET `/api/v1/attendance/members/{member_id}/visits`

**Member Visits**

A member's visit history, newest first. _(from `attendance_service.list_for_member`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/attendance.py:233` |
| Operation ID | `member_visits_api_v1_attendance_members__member_id__visits_get` |

**Calls into**

- `backend/app/schemas/attendance.py:64` — `AttendanceOut`
- `backend/app/services/attendance_service.py:493` — `list_for_member`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AttendanceOut`](#attendanceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |
| `404` | Member not found in this organization. |

## GET `/api/v1/attendance/summary`

**Summary**

Front-desk headline numbers for today (org-local day). _(from `attendance_service.summary`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/attendance.py:245` |
| Operation ID | `summary_api_v1_attendance_summary_get` |

**Calls into**

- `backend/app/schemas/attendance.py:91` — `AttendanceSummary`
- `backend/app/services/attendance_service.py:527` — `summary`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AttendanceSummary`](#attendancesummary) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Staff only. |

---

## Schemas

### AttendanceCardAssign

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `card_uid` | `string` | yes |  | Card Uid |

### AttendanceCardCheckIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `card_uid` | `string` | yes |  | Card Uid |

### AttendanceMember

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | yes |  | Member Name |
| `member_email` | `string` | yes |  | Member Email |
| `member_status` | `string` | yes |  | Member Status |
| `phone` | `string`? | no |  | Phone |
| `has_attendance_card` | `boolean` | no | `False` | Has Attendance Card |
| `payment_due` | `boolean` | no | `False` | Payment Due |
| `amount_due` | `number`? | no |  | Amount Due |
| `currency` | `string`? | no |  | Currency |
| `birthday_today` | `boolean` | no | `False` | Birthday Today |
| `at_risk` | `boolean` | no | `False` | At Risk |
| `days_since_last_visit` | `integer`? | no |  | Days Since Last Visit |
| `hint` | `string`? | no |  | Hint |

### AttendanceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | yes |  | Member Name |
| `checked_in_at` | `string` (date-time) | yes |  | Checked In At |
| `method` | `string` | yes |  | Method |
| `source` | `string` | yes |  | Source |
| `class_session_id` | `string`? | no |  | Class Session Id |
| `note` | `string`? | no |  | Note |
| `membership_status` | `string`? | no |  | Membership Status |
| `payment_due` | `boolean` | no | `False` | Payment Due |
| `amount_due` | `number`? | no |  | Amount Due |
| `currency` | `string`? | no |  | Currency |
| `birthday_today` | `boolean` | no | `False` | Birthday Today |
| `at_risk` | `boolean` | no | `False` | At Risk |
| `days_since_last_visit` | `integer`? | no |  | Days Since Last Visit |
| `hint` | `string`? | no |  | Hint |
| `credit_consumed` | `boolean` | no | `False` | Credit Consumed |

### AttendanceSummary

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `today_count` | `integer` | yes |  | Today Count |
| `unique_today` | `integer` | yes |  | Unique Today |
| `avg_last_7_days` | `number` | yes |  | Avg Last 7 Days |
| `dormant_members` | `integer` | yes |  | Active members with no visit in the last 14 days. |

### CheckInCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `method` | `string` | no | `'manual'` | Method |
| `note` | `string`? | no |  | Note |

### CheckInOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | yes |  | Member Name |
| `checked_in_at` | `string` (date-time) | yes |  | Checked In At |
| `method` | `string` | yes |  | Method |
| `source` | `string` | yes |  | Source |
| `class_session_id` | `string`? | no |  | Class Session Id |
| `note` | `string`? | no |  | Note |
| `membership_status` | `string` | yes |  | Membership Status |
| `payment_due` | `boolean` | yes |  | Payment Due |
| `amount_due` | `number`? | no |  | Amount Due |
| `currency` | `string`? | no |  | Currency |
| `birthday_today` | `boolean` | yes |  | Birthday Today |
| `days_since_last_visit` | `integer`? | yes |  | Days Since Last Visit |
| `at_risk` | `boolean` | yes |  | At Risk |
| `visits_today` | `integer` | yes |  | Visits Today |
| `hint` | `string`? | no |  | Hint |
| `credit_consumed` | `boolean` | no | `False` | Credit Consumed |
| `access_warning` | `string`? | no |  | Access Warning |
| `already_checked_in` | `boolean` | no | `False` | Already Checked In |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### SyncIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | [`SyncCheckIn`](#synccheckin)[] | yes |  | Items |

### SyncOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `results` | [`SyncResult`](#syncresult)[] | yes |  | Results |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### SyncCheckIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `method` | `string` | no | `'manual'` | Method |
| `checked_in_at` | `string` (date-time)? | no |  | Checked In At |
| `idempotency_key` | `string` | yes |  | Idempotency Key |

### SyncResult

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `status` | `string` | yes |  | Status |
| `attendance_id` | `string`? | no |  | Attendance Id |
| `detail` | `string`? | no |  | Detail |
