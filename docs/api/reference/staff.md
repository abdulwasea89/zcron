# Staff API

> Generated from `backend/app/api/v1/routes/staff.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

30 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/staff/performance` | Staff Performance |
| GET | `/api/v1/staff/trainer-matches` | Trainer Matches |
| GET | `/api/v1/staff/directory` | Inbox Staff Directory |
| GET | `/api/v1/staff/availability` | List Trainer Availability |
| POST | `/api/v1/staff/availability` | Create Trainer Availability |
| DELETE | `/api/v1/staff/availability/{availability_id}` | Delete Trainer Availability |
| GET | `/api/v1/staff/trainer-sessions` | List Trainer Sessions |
| GET | `/api/v1/staff/trainer-packages` | List Trainer Packages |
| POST | `/api/v1/staff/trainer-packages` | Grant Trainer Package |
| POST | `/api/v1/staff/trainer-sessions` | Create Trainer Session |
| POST | `/api/v1/staff/trainer-packages/{package_id}/cancel` | Cancel Trainer Package |
| GET | `/api/v1/staff/schedule` | List Shift Schedule |
| GET | `/api/v1/staff/schedule/mine` | List My Shift Schedule |
| POST | `/api/v1/staff/schedule` | Create Shift Schedule |
| DELETE | `/api/v1/staff/schedule/{schedule_id}` | Delete Shift Schedule |
| POST | `/api/v1/staff/invites` | Create Invite |
| GET | `/api/v1/staff/invites` | List Invites |
| PATCH | `/api/v1/staff/invites/{invite_id}/email` | Update Invite Email |
| PATCH | `/api/v1/staff/invites/{invite_id}/role` | Update Invite Role |
| DELETE | `/api/v1/staff/invites/{invite_id}` | Revoke Invite |
| POST | `/api/v1/staff/invites/redeem` | Redeem Invite |
| PATCH | `/api/v1/staff/{staff_member_id}/compensation` | Set Compensation |
| GET | `/api/v1/staff/shifts/current` | Shift Current |
| POST | `/api/v1/staff/shifts/check-in` | Shift Check In |
| POST | `/api/v1/staff/shifts/check-out` | Shift Check Out |
| POST | `/api/v1/staff/tasks` | Create Task |
| GET | `/api/v1/staff/tasks` | List Tasks |
| POST | `/api/v1/staff/tasks/{task_id}/complete` | Complete Task |
| PATCH | `/api/v1/staff/tasks/{task_id}` | Update Task |
| DELETE | `/api/v1/staff/tasks/{task_id}` | Delete Task |

---

## GET `/api/v1/staff/performance`

**Staff Performance**

Owner/manager view of recorded team activity; metrics are not a quality rating.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_revenue_analytics` |
| Handler | `backend/app/api/v1/routes/staff.py:60` |
| Operation ID | `staff_performance_api_v1_staff_performance_get` |

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `days` | query | `integer` | no |  |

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

## GET `/api/v1/staff/trainer-matches`

**Trainer Matches**

Shortlist by weekly availability and assigned-client count; this does not book time. _(from `member_trainers_service.matching_trainers`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Handler | `backend/app/api/v1/routes/staff.py:118` |
| Operation ID | `trainer_matches_api_v1_staff_trainer_matches_get` |

**Calls into**

- `backend/app/services/member_trainers_service.py:86` — `matching_trainers`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | query | `string` | yes |  |
| `start_time` | query | `string` (time) | yes |  |
| `end_time` | query | `string` (time) | yes |  |
| `weekday` | query | `integer` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TrainerMatchOut`](#trainermatchout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Member not found. |
| `422` | Choose an available gym member.; Choose one weekday and an increasing local time range. |

## GET `/api/v1/staff/directory`

**Inbox Staff Directory**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_inbox` |
| Handler | `backend/app/api/v1/routes/staff.py:133` |
| Operation ID | `inbox_staff_directory_api_v1_staff_directory_get` |

**Calls into**

- `backend/app/schemas/staff.py:26` — `StaffDirectoryOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`StaffDirectoryOut`](#staffdirectoryout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/staff/availability`

**List Trainer Availability**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_assigned_members` |
| Handler | `backend/app/api/v1/routes/staff.py:157` |
| Operation ID | `list_trainer_availability_api_v1_staff_availability_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TrainerAvailabilityOut`](#traineravailabilityout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/staff/availability`

**Create Trainer Availability**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:175` |
| Operation ID | `create_trainer_availability_api_v1_staff_availability_post` |

**Calls into**

- `backend/app/models/trainer_availability.py:13` — `TrainerAvailability`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Request body** (`application/json`): [`TrainerAvailabilityCreate`](#traineravailabilitycreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`TrainerAvailabilityOut`](#traineravailabilityout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Trainer not found. |
| `409` | This availability overlaps an existing window. |

## DELETE `/api/v1/staff/availability/{availability_id}`

**Delete Trainer Availability**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:213` |
| Operation ID | `delete_trainer_availability_api_v1_staff_availability__availability_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `availability_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Availability window not found. |

## GET `/api/v1/staff/trainer-sessions`

**List Trainer Sessions**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_assigned_members` |
| Handler | `backend/app/api/v1/routes/staff.py:231` |
| Operation ID | `list_trainer_sessions_api_v1_staff_trainer_sessions_get` |

**Calls into**

- `backend/app/services/trainer_sessions_service.py:21` — `list_logs`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `client_member_id` | query | `string`? | no |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TrainerSessionOut`](#trainersessionout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/staff/trainer-packages`

**List Trainer Packages**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_assigned_members` |
| Handler | `backend/app/api/v1/routes/staff.py:245` |
| Operation ID | `list_trainer_packages_api_v1_staff_trainer_packages_get` |

**Calls into**

- `backend/app/services/trainer_packages_service.py:72` — `list_packages`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TrainerPackageOut`](#trainerpackageout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/staff/trainer-packages`

**Grant Trainer Package**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:254` |
| Operation ID | `grant_trainer_package_api_v1_staff_trainer_packages_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/trainer_packages_service.py:18` — `create_package`
- `backend/app/services/trainer_packages_service.py:72` — `list_packages`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`TrainerPackageCreate`](#trainerpackagecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`TrainerPackageOut`](#trainerpackageout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Member not found in this gym.; Trainer not found in this gym. |
| `409` | Only active members can receive training credits.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Credit expiry must be in the future.; Idempotency key reused with a different request body. |

## POST `/api/v1/staff/trainer-sessions`

**Create Trainer Session**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_assigned_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:276` |
| Operation ID | `create_trainer_session_api_v1_staff_trainer_sessions_post` |

**Calls into**

- `backend/app/schemas/staff.py:137` — `TrainerSessionOut`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/trainer_sessions_service.py:50` — `create_log`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`TrainerSessionCreate`](#trainersessioncreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`TrainerSessionOut`](#trainersessionout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only trainers can log their own sessions.; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role.; Trainer account is not available.; You can only log sessions for members assigned to you. |
| `404` | Member not found in this gym. |
| `409` | Only active assigned members can have a training log.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body.; Training sessions cannot be logged in the future. |

## POST `/api/v1/staff/trainer-packages/{package_id}/cancel`

**Cancel Trainer Package**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:313` |
| Operation ID | `cancel_trainer_package_api_v1_staff_trainer_packages__package_id__cancel_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/trainer_packages_service.py:59` — `cancel_package`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `package_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Training package not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body. |

## GET `/api/v1/staff/schedule`

**List Shift Schedule**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/staff.py:333` |
| Operation ID | `list_shift_schedule_api_v1_staff_schedule_get` |

**Calls into**

- `backend/app/models/base.py:20` — `utcnow`
- `backend/app/schemas/staff.py:82` — `ShiftScheduleOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ShiftScheduleOut`](#shiftscheduleout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/staff/schedule/mine`

**List My Shift Schedule**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/staff.py:348` |
| Operation ID | `list_my_shift_schedule_api_v1_staff_schedule_mine_get` |

**Calls into**

- `backend/app/models/base.py:20` — `utcnow`
- `backend/app/schemas/staff.py:82` — `ShiftScheduleOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ShiftScheduleOut`](#shiftscheduleout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/staff/schedule`

**Create Shift Schedule**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:365` |
| Operation ID | `create_shift_schedule_api_v1_staff_schedule_post` |

**Calls into**

- `backend/app/models/staff.py:29` — `ScheduledShift`
- `backend/app/schemas/staff.py:82` — `ShiftScheduleOut`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Request body** (`application/json`): [`ShiftScheduleCreate`](#shiftschedulecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ShiftScheduleOut`](#shiftscheduleout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Staff member not found. |
| `409` | This staff member already has an overlapping shift. |

## DELETE `/api/v1/staff/schedule/{schedule_id}`

**Delete Shift Schedule**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/staff.py:399` |
| Operation ID | `delete_shift_schedule_api_v1_staff_schedule__schedule_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/audit_service.py:47` — `record_audit`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `schedule_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Scheduled shift not found. |

## POST `/api/v1/staff/invites`

**Create Invite**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/staff.py:418` |
| Operation ID | `create_invite_api_v1_staff_invites_post` |

**Calls into**

- `backend/app/schemas/staff.py:18` — `StaffInviteOut`
- `backend/app/services/staff_service.py:41` — `create_invite`

**Request body** (`application/json`): [`StaffInviteCreate`](#staffinvitecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`StaffInviteOut`](#staffinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only the owner can invite a manager.; This action is not permitted for your role. |
| `422` | Invalid staff role. |

## GET `/api/v1/staff/invites`

**List Invites**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/staff.py:430` |
| Operation ID | `list_invites_api_v1_staff_invites_get` |

**Calls into**

- `backend/app/schemas/staff.py:18` — `StaffInviteOut`
- `backend/app/services/staff_service.py:120` — `list_invites`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`StaffInviteOut`](#staffinviteout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## PATCH `/api/v1/staff/invites/{invite_id}/email`

**Update Invite Email**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/staff.py:441` |
| Operation ID | `update_invite_email_api_v1_staff_invites__invite_id__email_patch` |

**Calls into**

- `backend/app/schemas/staff.py:18` — `StaffInviteOut`
- `backend/app/services/staff_service.py:82` — `update_invite_email`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invite_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`InviteEmailUpdate`](#inviteemailupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`StaffInviteOut`](#staffinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Invite not found. |
| `409` | Cannot edit a redeemed invite. |

## PATCH `/api/v1/staff/invites/{invite_id}/role`

**Update Invite Role**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/staff.py:454` |
| Operation ID | `update_invite_role_api_v1_staff_invites__invite_id__role_patch` |

**Calls into**

- `backend/app/schemas/staff.py:18` — `StaffInviteOut`
- `backend/app/services/staff_service.py:98` — `update_invite_role`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invite_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`InviteRoleUpdate`](#inviteroleupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`StaffInviteOut`](#staffinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only the owner can invite a manager.; This action is not permitted for your role. |
| `404` | Invite not found. |
| `409` | Cannot edit a redeemed invite. |
| `422` | Invalid staff role. |

## DELETE `/api/v1/staff/invites/{invite_id}`

**Revoke Invite**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/staff.py:467` |
| Operation ID | `revoke_invite_api_v1_staff_invites__invite_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/staff_service.py:67` — `revoke_invite`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `invite_id` | path | `string` | yes |  |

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
| `404` | Invite not found. |
| `409` | Invite already redeemed. |

## POST `/api/v1/staff/invites/redeem`

**Redeem Invite**

Redeem a staff invite -> create user+membership, return (member, access, refresh). _(from `staff_service.redeem_invite`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/staff.py:477` |
| Operation ID | `redeem_invite_api_v1_staff_invites_redeem_post` |

**Calls into**

- `backend/app/schemas/auth.py:132` — `LoginResponse`
- `backend/app/services/staff_service.py:130` — `redeem_invite`

**Request body** (`application/json`): [`StaffInviteRedeem`](#staffinviteredeem)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Enter the 6-digit code from your authenticator app to accept the invite.; This email already has an Acron account. Enter that account's password to accept the invite. |
| `404` | Invalid or used invite code. |
| `409` | Already a member of this org. |
| `410` | Invite code expired. |
| `422` | This invite requires an email-bound code. |

## PATCH `/api/v1/staff/{staff_member_id}/compensation`

**Set Compensation**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Handler | `backend/app/api/v1/routes/staff.py:487` |
| Operation ID | `set_compensation_api_v1_staff__staff_member_id__compensation_patch` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/staff_service.py:209` — `set_compensation`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `staff_member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`CompensationUpdate`](#compensationupdate)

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
| `404` | Staff member not found. |
| `422` | Member is not staff. |

## GET `/api/v1/staff/shifts/current`

**Shift Current**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/staff.py:499` |
| Operation ID | `shift_current_api_v1_staff_shifts_current_get` |

**Calls into**

- `backend/app/schemas/staff.py:58` — `ShiftOut`
- `backend/app/services/staff_service.py:241` — `get_current_shift`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ShiftOut`](#shiftout)? |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Membership not found. |

## POST `/api/v1/staff/shifts/check-in`

**Shift Check In**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/staff.py:511` |
| Operation ID | `shift_check_in_api_v1_staff_shifts_check_in_post` |

**Calls into**

- `backend/app/schemas/staff.py:58` — `ShiftOut`
- `backend/app/services/staff_service.py:253` — `check_in`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ShiftOut`](#shiftout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Membership not found. |
| `409` | Already checked in. |

## POST `/api/v1/staff/shifts/check-out`

**Shift Check Out**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/staff.py:521` |
| Operation ID | `shift_check_out_api_v1_staff_shifts_check_out_post` |

**Calls into**

- `backend/app/schemas/staff.py:58` — `ShiftOut`
- `backend/app/services/staff_service.py:278` — `check_out`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ShiftOut`](#shiftout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Membership not found. |
| `409` | No open shift to check out. |

## POST `/api/v1/staff/tasks`

**Create Task**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_tasks` |
| Handler | `backend/app/api/v1/routes/staff.py:543` |
| Operation ID | `create_task_api_v1_staff_tasks_post` |

**Calls into**

- `backend/app/schemas/staff.py:204` — `TaskOut`
- `backend/app/services/staff_service.py:309` — `create_task`

**Request body** (`application/json`): [`TaskCreateIn`](#taskcreatein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`TaskOut`](#taskout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role.; Trainers can only assign tasks to themselves. |
| `422` | Choose an active staff member in this gym. |

## GET `/api/v1/staff/tasks`

**List Tasks**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_tasks` |
| Handler | `backend/app/api/v1/routes/staff.py:556` |
| Operation ID | `list_tasks_api_v1_staff_tasks_get` |

**Calls into**

- `backend/app/schemas/staff.py:204` — `TaskOut`
- `backend/app/services/staff_service.py:357` — `list_tasks`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TaskOut`](#taskout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/staff/tasks/{task_id}/complete`

**Complete Task**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_tasks` |
| Handler | `backend/app/api/v1/routes/staff.py:573` |
| Operation ID | `complete_task_api_v1_staff_tasks__task_id__complete_post` |

**Calls into**

- `backend/app/schemas/staff.py:204` — `TaskOut`
- `backend/app/services/staff_service.py:366` — `complete_task`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `task_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TaskOut`](#taskout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Task not found. |

## PATCH `/api/v1/staff/tasks/{task_id}`

**Update Task**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_tasks` |
| Handler | `backend/app/api/v1/routes/staff.py:589` |
| Operation ID | `update_task_api_v1_staff_tasks__task_id__patch` |

**Calls into**

- `backend/app/schemas/staff.py:204` — `TaskOut`
- `backend/app/services/staff_service.py:387` — `update_task`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `task_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`TaskUpdateIn`](#taskupdatein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TaskOut`](#taskout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role.; Trainers cannot reassign tasks. |
| `404` | Task not found. |
| `422` | Choose an active staff member in this gym. |

## DELETE `/api/v1/staff/tasks/{task_id}`

**Delete Task**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_tasks` |
| Handler | `backend/app/api/v1/routes/staff.py:605` |
| Operation ID | `delete_task_api_v1_staff_tasks__task_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/staff_service.py:413` — `delete_task`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `task_id` | path | `string` | yes |  |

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
| `404` | Task not found. |
| `409` | Close retention cases from Member retention to preserve their history. |

---

## Schemas

### CompensationUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `fixed_monthly_salary` | `number` \| `string`? | no |  | Fixed Monthly Salary |
| `hourly_rate` | `number` \| `string`? | no |  | Hourly Rate |
| `per_class_rate` | `number` \| `string`? | no |  | Per Class Rate |
| `commission_rate` | `number` \| `string`? | no |  | Commission Rate |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### InviteEmailUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` | yes |  | Email |

### InviteRoleUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `role` | `string` | yes |  | Role |

### LoginResponse

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `access_token` | `string` | yes |  | Access Token |
| `refresh_token` | `string` | yes |  | Refresh Token |
| `token_type` | `string` | no | `'bearer'` | Token Type |
| `organization_id` | `string`? | no |  | Organization Id |
| `role` | `string`? | no |  | Role |
| `member_status` | `string`? | no |  | Member Status |
| `requires_mfa` | `boolean` | no | `False` | Requires Mfa |
| `organizations` | object[]? | no |  | Organizations |
| `user` | [`LoginUserOut`](#loginuserout)? | no |  |  |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### ShiftOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `staff_member_id` | `string` | yes |  | Staff Member Id |
| `checked_in_at` | `string` (date-time) | yes |  | Checked In At |
| `checked_out_at` | `string` (date-time)? | yes |  | Checked Out At |
| `status` | `string` | yes |  | Status |
| `hours` | `number` | yes |  | Hours |

### ShiftScheduleCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `staff_member_id` | `string` | yes |  | Staff Member Id |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |
| `note` | `string`? | no |  | Note |

### ShiftScheduleOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `staff_member_id` | `string` | yes |  | Staff Member Id |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |
| `note` | `string`? | yes |  | Note |

### StaffDirectoryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `user_id` | `string` | yes |  | User Id |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string` | yes |  | Name |
| `role` | [`Role`](#role) | yes |  |  |

### StaffInviteCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `role` | [`Role`](#role) | no | `'trainer'` |  |
| `email` | `string`? | no |  | Email |

### StaffInviteOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `code` | `string` | yes |  | Code |
| `role` | `string` | yes |  | Role |
| `email` | `string`? | yes |  | Email |
| `used` | `boolean` | yes |  | Used |

### StaffInviteRedeem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | yes |  | Code |
| `full_name` | `string` | yes |  | Full Name |
| `password` | `string` | yes |  | Password |
| `mfa_code` | `string`? | no |  | Mfa Code |

### TaskCreateIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | no |  | Description |
| `assignee_member_id` | `string`? | no |  | Assignee Member Id |
| `deadline` | `string` (date-time)? | no |  | Deadline |

### TaskOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | yes |  | Description |
| `assignee_member_id` | `string`? | yes |  | Assignee Member Id |
| `deadline` | `string` (date-time)? | yes |  | Deadline |
| `done` | `boolean` | yes |  | Done |

### TaskUpdateIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string`? | no |  | Title |
| `description` | `string`? | no |  | Description |
| `assignee_member_id` | `string`? | no |  | Assignee Member Id |
| `deadline` | `string` (date-time)? | no |  | Deadline |

### TrainerAvailabilityCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |
| `weekday` | `integer` | yes |  | Weekday |
| `start_time` | `string` (time) | yes |  | Start Time |
| `end_time` | `string` (time) | yes |  | End Time |

### TrainerAvailabilityOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |
| `weekday` | `integer` | yes |  | Weekday |
| `start_time` | `string` (time) | yes |  | Start Time |
| `end_time` | `string` (time) | yes |  | End Time |

### TrainerMatchOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |
| `name` | `string` | yes |  | Name |
| `assigned_clients` | `integer` | yes |  | Assigned Clients |
| `already_assigned` | `boolean` | yes |  | Already Assigned |

### TrainerPackageCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |
| `name` | `string` | yes |  | Name |
| `total_sessions` | `integer` | yes |  | Total Sessions |
| `expires_at` | `string` (date-time)? | no |  | Expires At |

### TrainerPackageOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string` | yes |  | Member Name |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |
| `trainer_name` | `string` | yes |  | Trainer Name |
| `name` | `string` | yes |  | Name |
| `total_sessions` | `integer` | yes |  | Total Sessions |
| `used_sessions` | `integer` | yes |  | Used Sessions |
| `remaining_sessions` | `integer` | yes |  | Remaining Sessions |
| `expires_at` | `string` (date-time)? | yes |  | Expires At |
| `status` | `string` | yes |  | Status |

### TrainerSessionCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `client_member_id` | `string` | yes |  | Client Member Id |
| `package_id` | `string`? | no |  | Package Id |
| `performed_at` | `string` (date-time) | yes |  | Performed At |
| `duration_minutes` | `integer` | yes |  | Duration Minutes |
| `focus` | `string` | yes |  | Focus |
| `notes` | `string` | no | `''` | Notes |

### TrainerSessionOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `client_member_id` | `string` | yes |  | Client Member Id |
| `client_name` | `string` | yes |  | Client Name |
| `performed_at` | `string` (date-time) | yes |  | Performed At |
| `duration_minutes` | `integer` | yes |  | Duration Minutes |
| `focus` | `string` | yes |  | Focus |
| `notes` | `string` | yes |  | Notes |
| `package_id` | `string`? | no |  | Package Id |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### LoginUserOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `user_id` | `string` | yes |  | User Id |
| `email` | `string` | yes |  | Email |
| `role` | `string` | yes |  | Role |
| `org_id` | `string` | yes |  | Org Id |
| `member_id` | `string`? | no |  | Member Id |
| `member_status` | `string`? | no |  | Member Status |

### Role

Allowed values: `owner`, `manager`, `trainer`, `front_desk`, `member`
