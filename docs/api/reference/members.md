# Members API

> Generated from `backend/app/api/v1/routes/members.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

27 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/members/{member_id}/credits` | Member Credit Summary |
| GET | `/api/v1/members/change-requests` | Membership Change Queue |
| POST | `/api/v1/members/change-requests/{request_id}/decision` | Decide Membership Change |
| GET | `/api/v1/members` | List Directory |
| GET | `/api/v1/members/assigned-to-me` | Assigned To Me |
| GET | `/api/v1/members/approval-queue` | Approval Queue |
| GET | `/api/v1/members/freeze-requests` | Freeze Request Queue |
| POST | `/api/v1/members/freeze-requests/{request_id}/decision` | Decide Freeze Request |
| GET | `/api/v1/members/{member_id}` | Member Detail |
| GET | `/api/v1/members/{member_id}/activity` | Member Activity |
| POST | `/api/v1/members/{member_id}/notes` | Add Member Note |
| PUT | `/api/v1/members/{member_id}/tags` | Update Member Tags |
| POST | `/api/v1/members/{member_id}/family` | Add Family Member |
| DELETE | `/api/v1/members/{member_id}/family/{dependent_id}` | Remove Family Member |
| PATCH | `/api/v1/members/{member_id}/profile` | Update Profile |
| POST | `/api/v1/members/{member_id}/approval` | Decide Approval |
| POST | `/api/v1/members/{member_id}/status` | Change Status |
| PATCH | `/api/v1/members/{member_id}/role` | Change Role |
| PATCH | `/api/v1/members/{member_id}/email` | Change Email |
| DELETE | `/api/v1/members/{member_id}` | Delete Member |
| GET | `/api/v1/members/{member_id}/trainers` | List Member Trainers |
| POST | `/api/v1/members/{member_id}/trainers` | Assign Trainer |
| DELETE | `/api/v1/members/{member_id}/trainers/{trainer_member_id}` | Unassign Trainer |
| POST | `/api/v1/members/invite` | Invite Member |
| POST | `/api/v1/members/{member_id}/resend-invite` | Resend Invite |
| POST | `/api/v1/members/import/preview` | Preview Import |
| POST | `/api/v1/members/import` | Bulk Import |

---

## GET `/api/v1/members/{member_id}/credits`

**Member Credit Summary**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `process_refunds` |
| Handler | `backend/app/api/v1/routes/members.py:62` |
| Operation ID | `member_credit_summary_api_v1_members__member_id__credits_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/member_vault_service.py:116` — `summary`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/change-requests`

**Membership Change Queue**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:84` |
| Operation ID | `membership_change_queue_api_v1_members_change_requests_get` |

**Calls into**

- `backend/app/schemas/members.py:228` — `MembershipChangeQueueOut`
- `backend/app/services/membership_changes_service.py:97` — `queue`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `status` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MembershipChangeQueueOut`](#membershipchangequeueout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/change-requests/{request_id}/decision`

**Decide Membership Change**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:104` |
| Operation ID | `decide_membership_change_api_v1_members_change_requests__request_id__decision_post` |

**Calls into**

- `backend/app/services/membership_changes_service.py:163` — `decide`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`MembershipChangeDecision`](#membershipchangedecision)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MembershipChangeOut`](#membershipchangeout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members`

**List Directory**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_members` |
| Handler | `backend/app/api/v1/routes/members.py:158` |
| Operation ID | `list_directory_api_v1_members_get` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/members_service.py:55` — `directory`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `status` | query | [`MemberStatus`](#memberstatus)? | no |  |
| `role` | query | [`Role`](#role)? | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDirectoryItem`](#memberdirectoryitem)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/assigned-to-me`

**Assigned To Me**

Trainers see the members assigned to them; admins see the whole roster.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_assigned_members` |
| Handler | `backend/app/api/v1/routes/members.py:200` |
| Operation ID | `assigned_to_me_api_v1_members_assigned_to_me_get` |

**Calls into**

- `backend/app/schemas/members.py:115` — `ClientAssignment`
- `backend/app/services/member_trainers_service.py:178` — `clients_for_trainer`
- `backend/app/services/member_trainers_service.py:186` — `all_clients`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ClientAssignment`](#clientassignment)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/approval-queue`

**Approval Queue**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:235` |
| Operation ID | `approval_queue_api_v1_members_approval_queue_get` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/members_service.py:431` — `approval_queue`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDirectoryItem`](#memberdirectoryitem)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/freeze-requests`

**Freeze Request Queue**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:251` |
| Operation ID | `freeze_request_queue_api_v1_members_freeze_requests_get` |

**Calls into**

- `backend/app/schemas/members.py:164` — `FreezeRequestQueueOut`
- `backend/app/services/members_service.py:322` — `freeze_request_queue`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `status` | query | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`FreezeRequestQueueOut`](#freezerequestqueueout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/freeze-requests/{request_id}/decision`

**Decide Freeze Request**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:269` |
| Operation ID | `decide_freeze_request_api_v1_members_freeze_requests__request_id__decision_post` |

**Calls into**

- `backend/app/services/members_service.py:336` — `decide_freeze_request`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`FreezeRequestDecision`](#freezerequestdecision)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`FreezeRequestOut`](#freezerequestout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/{member_id}`

**Member Detail**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_members` |
| Handler | `backend/app/api/v1/routes/members.py:285` |
| Operation ID | `member_detail_api_v1_members__member_id__get` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/schemas/members.py:105` — `TrainerAssignment`
- `backend/app/schemas/members.py:262` — `MemberSubscriptionOut`
- `backend/app/schemas/members.py:284` — `FamilyMemberOut`
- `backend/app/schemas/members.py:306` — `MemberDetailOut`
- `backend/app/schemas/members.py:89` — `MemberProfileOut`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/family_service.py:41` — `family_members`
- `backend/app/services/member_trainers_service.py:144` — `list_for_member`
- `backend/app/services/members_service.py:102` — `profile_summary`
- `backend/app/services/members_service.py:1026` — `member_detail`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDetailOut`](#memberdetailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/{member_id}/activity`

**Member Activity**

One newest-first stream of everything recorded about this member.

``types`` is a comma-separated subset of the timeline categories; ``cursor``
is the ``next_cursor`` from the previous page.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_private_member_profile` |
| Handler | `backend/app/api/v1/routes/members.py:389` |
| Operation ID | `member_activity_api_v1_members__member_id__activity_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/member_timeline_service.py:266` — `parse_categories`
- `backend/app/services/member_timeline_service.py:276` — `build_timeline`
- `backend/app/services/members_service.py:72` — `_get_member`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `types` | query | `string`? | no |  |
| `cursor` | query | `string`? | no |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberActivityPage`](#memberactivitypage) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/{member_id}/notes`

**Add Member Note**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:420` |
| Operation ID | `add_member_note_api_v1_members__member_id__notes_post` |

**Calls into**

- `backend/app/services/member_timeline_service.py:309` — `add_note`
- `backend/app/services/members_service.py:72` — `_get_member`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`MemberNoteCreate`](#membernotecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`MemberNoteOut`](#membernoteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## PUT `/api/v1/members/{member_id}/tags`

**Update Member Tags**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:434` |
| Operation ID | `update_member_tags_api_v1_members__member_id__tags_put` |

**Calls into**

- `backend/app/schemas/members.py:43` — `MemberTagsUpdate`
- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/members_service.py:72` — `_get_member`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`MemberTagsUpdate`](#membertagsupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberTagsUpdate`](#membertagsupdate) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/{member_id}/family`

**Add Family Member**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:453` |
| Operation ID | `add_family_member_api_v1_members__member_id__family_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/family_service.py:67` — `set_family_member`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`FamilyLinkRequest`](#familylinkrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## DELETE `/api/v1/members/{member_id}/family/{dependent_id}`

**Remove Family Member**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:477` |
| Operation ID | `remove_family_member_api_v1_members__member_id__family__dependent_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/family_service.py:67` — `set_family_member`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `dependent_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## PATCH `/api/v1/members/{member_id}/profile`

**Update Profile**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:501` |
| Operation ID | `update_profile_api_v1_members__member_id__profile_patch` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/schemas/members.py:89` — `MemberProfileOut`
- `backend/app/services/members_service.py:102` — `profile_summary`
- `backend/app/services/members_service.py:1026` — `member_detail`
- `backend/app/services/members_service.py:79` — `update_member_profile`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`MemberProfileUpdate`](#memberprofileupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberProfileOut`](#memberprofileout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/{member_id}/approval`

**Decide Approval**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:527` |
| Operation ID | `decide_approval_api_v1_members__member_id__approval_post` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/services/members_service.py:435` — `decide_approval`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`ApprovalDecision`](#approvaldecision)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDirectoryItem`](#memberdirectoryitem) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/{member_id}/status`

**Change Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:540` |
| Operation ID | `change_status_api_v1_members__member_id__status_post` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/services/members_service.py:119` — `change_status`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`MemberStatusChange`](#memberstatuschange)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDirectoryItem`](#memberdirectoryitem) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## PATCH `/api/v1/members/{member_id}/role`

**Change Role**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:553` |
| Operation ID | `change_role_api_v1_members__member_id__role_patch` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/services/members_service.py:370` — `change_role`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`RoleChange`](#rolechange)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDirectoryItem`](#memberdirectoryitem) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## PATCH `/api/v1/members/{member_id}/email`

**Change Email**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:566` |
| Operation ID | `change_email_api_v1_members__member_id__email_patch` |

**Calls into**

- `backend/app/core/permissions.py:129` — `role_has`
- `backend/app/services/members_service.py:398` — `update_email`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`EmailUpdate`](#emailupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberDirectoryItem`](#memberdirectoryitem) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## DELETE `/api/v1/members/{member_id}`

**Delete Member**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:579` |
| Operation ID | `delete_member_api_v1_members__member_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/members_service.py:1000` — `delete_member`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## GET `/api/v1/members/{member_id}/trainers`

**List Member Trainers**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Handler | `backend/app/api/v1/routes/members.py:591` |
| Operation ID | `list_member_trainers_api_v1_members__member_id__trainers_get` |

**Calls into**

- `backend/app/schemas/members.py:105` — `TrainerAssignment`
- `backend/app/services/member_trainers_service.py:144` — `list_for_member`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`TrainerAssignment`](#trainerassignment)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/{member_id}/trainers`

**Assign Trainer**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:608` |
| Operation ID | `assign_trainer_api_v1_members__member_id__trainers_post` |

**Calls into**

- `backend/app/schemas/members.py:105` — `TrainerAssignment`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/member_trainers_service.py:42` — `assign`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`TrainerAssign`](#trainerassign)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`TrainerAssignment`](#trainerassignment) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## DELETE `/api/v1/members/{member_id}/trainers/{trainer_member_id}`

**Unassign Trainer**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `assign_trainers` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:640` |
| Operation ID | `unassign_trainer_api_v1_members__member_id__trainers__trainer_member_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/member_trainers_service.py:118` — `unassign`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |
| `trainer_member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/invite`

**Invite Member**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `invite_members` |
| Handler | `backend/app/api/v1/routes/members.py:666` |
| Operation ID | `invite_member_api_v1_members_invite_post` |

**Calls into**

- `backend/app/services/members_service.py:521` — `invite_member`

**Request body** (`application/json`): [`MemberInvite`](#memberinvite)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`MemberInviteOut`](#memberinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/{member_id}/resend-invite`

**Resend Invite**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `invite_members` |
| Handler | `backend/app/api/v1/routes/members.py:677` |
| Operation ID | `resend_invite_api_v1_members__member_id__resend_invite_post` |

**Calls into**

- `backend/app/services/members_service.py:587` — `resend_invite`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `member_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberInviteOut`](#memberinviteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/import/preview`

**Preview Import**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Handler | `backend/app/api/v1/routes/members.py:713` |
| Operation ID | `preview_import_api_v1_members_import_preview_post` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/members_service.py:850` — `preview_import`

**Request body** (`multipart/form-data`): [`Body_preview_import_api_v1_members_import_preview_post`](#body-preview-import-api-v1-members-import-preview-post)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/members/import`

**Bulk Import**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `manage_members` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/members.py:726` |
| Operation ID | `bulk_import_api_v1_members_import_post` |

**Calls into**

- `backend/app/schemas/organizations.py:191` — `BulkImportResult`
- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/members_service.py:883` — `bulk_import_csv`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`multipart/form-data`): [`Body_bulk_import_api_v1_members_import_post`](#body-bulk-import-api-v1-members-import-post)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`BulkImportResult`](#bulkimportresult) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

---

## Schemas

### ApprovalDecision

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `approve` | `boolean` | yes |  | Approve |
| `reason` | `string`? | no |  | Reason |

### Body_bulk_import_api_v1_members_import_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `file` | `string` | yes |  | File |
| `column_mapping` | `string` | no | `'null'` | Column Mapping |
| `fill_missing` | `boolean` | no | `False` | Fill Missing |

### Body_preview_import_api_v1_members_import_preview_post

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `file` | `string` | yes |  | File |
| `column_mapping` | `string` | no | `'null'` | Column Mapping |

### BulkImportResult

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `created` | `integer` | yes |  | Created |
| `updated` | `integer` | no | `0` | Updated |
| `memberships` | `integer` | no | `0` | Memberships |
| `skipped` | `integer` | yes |  | Skipped |
| `errors` | object[] | yes |  | Errors |

### ClientAssignment

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string`? | yes |  | Member Name |
| `member_email` | `string` | yes |  | Member Email |
| `member_status` | `string` | yes |  | Member Status |
| `assigned_at` | `string` (date-time) | yes |  | Assigned At |

### EmailUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |

### FamilyLinkRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `billing_mode` | enum(`shared_plan`, `independent`) | no | `'shared_plan'` | Billing Mode |

### FreezeRequestDecision

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `approve` | `boolean` | yes |  | Approve |
| `note` | `string`? | no |  | Note |

### FreezeRequestOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `reason` | `string` | yes |  | Reason |
| `requested_until` | `string` (date-time)? | yes |  | Requested Until |
| `source` | `string` | yes |  | Source |
| `status` | `string` | yes |  | Status |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `reviewed_at` | `string` (date-time)? | yes |  | Reviewed At |
| `decision_note` | `string`? | yes |  | Decision Note |

### FreezeRequestQueueOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `reason` | `string` | yes |  | Reason |
| `requested_until` | `string` (date-time)? | yes |  | Requested Until |
| `source` | `string` | yes |  | Source |
| `status` | `string` | yes |  | Status |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `reviewed_at` | `string` (date-time)? | yes |  | Reviewed At |
| `decision_note` | `string`? | yes |  | Decision Note |
| `member_name` | `string` | yes |  | Member Name |
| `member_email` | `string` | yes |  | Member Email |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### MemberActivityPage

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `items` | [`MemberActivityItem`](#memberactivityitem)[] | yes |  | Items |
| `next_cursor` | `string`? | no |  | Next Cursor |
| `categories` | enum(`visits`, `classes`, `billing`, `membership`, `messages`, `notes`, `staff`)[] | yes |  | Categories |

### MemberDetailOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member` | [`MemberDirectoryItem`](#memberdirectoryitem) | yes |  |  |
| `profile` | [`MemberProfileOut`](#memberprofileout) | yes |  |  |
| `subscription` | [`MemberSubscriptionOut`](#membersubscriptionout)? | no |  |  |
| `payments` | [`PaymentOut`](#paymentout)[] | no | `[]` | Payments |
| `pending_payments` | [`PendingPaymentItem`](#pendingpaymentitem)[] | no | `[]` | Pending Payments |
| `trainer_assignments` | [`TrainerAssignment`](#trainerassignment)[] | no | `[]` | Trainer Assignments |
| `family_owner` | [`FamilyMemberOut`](#familymemberout)? | no |  |  |
| `family_members` | [`FamilyMemberOut`](#familymemberout)[] | no | `[]` | Family Members |

### MemberDirectoryItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `user_id` | `string` | yes |  | User Id |
| `email` | `string` | yes |  | Email |
| `full_name` | `string`? | yes |  | Full Name |
| `display_name` | `string`? | no |  | Display Name |
| `photo_url` | `string`? | no |  | Photo Url |
| `role` | `string` | yes |  | Role |
| `member_status` | `string` | yes |  | Member Status |
| `phone` | `string`? | yes |  | Phone |
| `profile_complete` | `boolean` | yes |  | Profile Complete |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `fixed_monthly_salary` | `number`? | no |  | Fixed Monthly Salary |
| `hourly_rate` | `number`? | no |  | Hourly Rate |
| `per_class_rate` | `number`? | no |  | Per Class Rate |
| `commission_rate` | `number`? | no |  | Commission Rate |
| `assigned_trainers` | `string`[] | no | `[]` | Assigned Trainers |
| `tags` | `string`[] | no | `[]` | Tags |
| `plan_name` | `string`? | no |  | Plan Name |

### MemberInvite

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |

### MemberInviteOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `email` | `string` | yes |  | Email |
| `invite_code` | `string` | yes |  | Invite Code |
| `member_status` | `string` | yes |  | Member Status |
| `email_delivered` | `boolean` | no | `False` | Email Delivered |

### MemberNoteCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `body` | `string` | yes |  | Body |

### MemberNoteOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `body` | `string` | yes |  | Body |
| `created_at` | `string` (date-time) | yes |  | Created At |

### MemberProfileOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `display_name` | `string`? | no |  | Display Name |
| `phone` | `string`? | no |  | Phone |
| `photo_url` | `string`? | no |  | Photo Url |
| `emergency_contact` | `string`? | no |  | Emergency Contact |
| `goals` | `string`? | no |  | Goals |
| `health_notes` | `string`? | no |  | Health Notes |
| `id_document_type` | `string`? | no |  | Id Document Type |
| `id_document_last4` | `string`? | no |  | Id Document Last4 |
| `summary` | `string` | yes |  | Summary |

### MemberProfileUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `display_name` | `string`? | no |  | Display Name |
| `phone` | `string`? | no |  | Phone |
| `photo_url` | `string`? | no |  | Photo Url |
| `emergency_contact` | `string`? | no |  | Emergency Contact |
| `goals` | `string`? | no |  | Goals |
| `health_notes` | `string`? | no |  | Health Notes |
| `id_document_type` | `string`? | no |  | Id Document Type |
| `id_document_last4` | `string`? | no |  | Id Document Last4 |

### MemberStatus

Allowed values: `pending_payment`, `pending_approval`, `pending_activation`, `active`, `grace`, `expired`, `frozen`, `cancelled`, `banned`

### MemberStatusChange

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `action` | `string` | yes |  | Action |
| `reason` | `string`? | no |  | Reason |

### MemberTagsUpdate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `tags` | `string`[] | yes |  | Tags |

### MembershipChangeDecision

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `approve` | `boolean` | no | `False` | Approve |
| `offer_pause` | `boolean` | no | `False` | Offer Pause |
| `offer_type` | `string`? | no |  | Offer Type |
| `offer_plan_id` | `string`? | no |  | Offer Plan Id |
| `offer_discount_percent` | `number`? | no |  | Offer Discount Percent |
| `offer_discount_months` | `integer`? | no |  | Offer Discount Months |
| `effective_timing` | `string` | no | `'now'` | Effective Timing |
| `note` | `string`? | no |  | Note |

### MembershipChangeOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `subscription_id` | `string` | yes |  | Subscription Id |
| `request_type` | `string` | yes |  | Request Type |
| `target_plan_id` | `string`? | yes |  | Target Plan Id |
| `reason` | `string` | yes |  | Reason |
| `status` | `string` | yes |  | Status |
| `save_offer` | `string`? | yes |  | Save Offer |
| `offer_type` | `string`? | no |  | Offer Type |
| `offer_plan_id` | `string`? | no |  | Offer Plan Id |
| `offer_discount_percent` | `number`? | no |  | Offer Discount Percent |
| `amount_due` | `number` | no | `0.0` | Amount Due |
| `effective_at` | `string` (date-time)? | no |  | Effective At |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `reviewed_at` | `string` (date-time)? | yes |  | Reviewed At |
| `decision_note` | `string`? | yes |  | Decision Note |

### MembershipChangeQueueOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string` | yes |  | Member Id |
| `subscription_id` | `string` | yes |  | Subscription Id |
| `request_type` | `string` | yes |  | Request Type |
| `target_plan_id` | `string`? | yes |  | Target Plan Id |
| `reason` | `string` | yes |  | Reason |
| `status` | `string` | yes |  | Status |
| `save_offer` | `string`? | yes |  | Save Offer |
| `offer_type` | `string`? | no |  | Offer Type |
| `offer_plan_id` | `string`? | no |  | Offer Plan Id |
| `offer_discount_percent` | `number`? | no |  | Offer Discount Percent |
| `amount_due` | `number` | no | `0.0` | Amount Due |
| `effective_at` | `string` (date-time)? | no |  | Effective At |
| `created_at` | `string` (date-time) | yes |  | Created At |
| `reviewed_at` | `string` (date-time)? | yes |  | Reviewed At |
| `decision_note` | `string`? | yes |  | Decision Note |
| `member_name` | `string` | yes |  | Member Name |
| `member_email` | `string` | yes |  | Member Email |
| `current_plan_name` | `string` | yes |  | Current Plan Name |
| `target_plan_name` | `string`? | yes |  | Target Plan Name |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### Role

Allowed values: `owner`, `manager`, `trainer`, `front_desk`, `member`

### RoleChange

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `role` | `string` | yes |  | Role |

### TrainerAssign

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |

### TrainerAssignment

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `trainer_member_id` | `string` | yes |  | Trainer Member Id |
| `trainer_name` | `string` | yes |  | Trainer Name |
| `assigned_at` | `string` (date-time) | yes |  | Assigned At |
| `active` | `boolean` | yes |  | Active |

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### MemberActivityItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `category` | enum(`visits`, `classes`, `billing`, `membership`, `messages`, `notes`, `staff`) | yes |  | Category |
| `at` | `string` (date-time) | yes |  | At |
| `title` | `string` | yes |  | Title |
| `detail` | `string` | yes |  | Detail |
| `actor_name` | `string`? | no |  | Actor Name |
| `link` | `string`? | no |  | Link |

### FamilyMemberOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `name` | `string` | yes |  | Name |
| `billing_mode` | `string` | no | `'shared_plan'` | Billing Mode |

### MemberSubscriptionOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `subscription_id` | `string` | yes |  | Subscription Id |
| `plan_id` | `string` | yes |  | Plan Id |
| `plan_name` | `string` | yes |  | Plan Name |
| `plan_price` | `number` | yes |  | Plan Price |
| `price_snapshot` | `number` | yes |  | Price Snapshot |
| `currency` | `string` | yes |  | Currency |
| `billing_type` | `string` | yes |  | Billing Type |
| `status` | `string` | yes |  | Status |
| `started_at` | `string` (date-time) | yes |  | Started At |
| `current_period_end` | `string` (date-time)? | yes |  | Current Period End |
| `grace_until` | `string` (date-time)? | yes |  | Grace Until |
| `frozen_until` | `string` (date-time)? | yes |  | Frozen Until |
| `cancelled_at` | `string` (date-time)? | yes |  | Cancelled At |
| `classes_remaining` | `integer`? | yes |  | Classes Remaining |
| `credits_allowance` | `integer`? | no |  | Credits Allowance |
| `audience` | `string` | no | `'standard'` | Audience |
| `family_capacity` | `integer`? | no |  | Family Capacity |

### PaymentOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `member_id` | `string`? | yes |  | Member Id |
| `plan_id` | `string`? | yes |  | Plan Id |
| `kind` | `string` | yes |  | Kind |
| `method` | `string` | yes |  | Method |
| `stripe_payment_method_type` | `string`? | no |  | Stripe Payment Method Type |
| `status` | `string` | yes |  | Status |
| `amount` | `number` | yes |  | Amount |
| `tax_amount` | `number` | yes |  | Tax Amount |
| `tax_included` | `boolean` | no | `False` | Tax Included |
| `plan_price_amount` | `number`? | no |  | Plan Price Amount |
| `joining_fee_amount` | `number` | no | `0.0` | Joining Fee Amount |
| `discount_amount` | `number` | no | `0.0` | Discount Amount |
| `promo_code` | `string`? | no |  | Promo Code |
| `currency` | `string` | yes |  | Currency |
| `refunded_amount` | `number` | yes |  | Refunded Amount |
| `paid_at` | `string` (date-time)? | yes |  | Paid At |
| `created_at` | `string` (date-time) | yes |  | Created At |

### PendingPaymentItem

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `kind` | `string` | yes |  | Kind |
| `label` | `string` | yes |  | Label |
| `amount` | `number`? | no |  | Amount |
| `currency` | `string`? | no |  | Currency |
| `due_at` | `string` (date-time)? | no |  | Due At |
| `payment_id` | `string`? | no |  | Payment Id |
