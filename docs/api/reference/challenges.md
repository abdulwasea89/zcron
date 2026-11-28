# Challenges API

> Generated from `backend/app/api/v1/routes/challenges.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

6 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/challenges/me` | My Gamification |
| GET | `/api/v1/challenges/leaderboard` | Leaderboard |
| POST | `/api/v1/challenges` | Create Challenge |
| POST | `/api/v1/challenges/{challenge_id}/status` | Set Status |
| GET | `/api/v1/challenges/admin` | List Challenges |
| GET | `/api/v1/challenges/admin/{challenge_id}` | Challenge Detail |

---

## GET `/api/v1/challenges/me`

**My Gamification**

My streaks and the challenges relevant to me.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/challenges.py:51` |
| Operation ID | `my_gamification_api_v1_challenges_me_get` |

**Calls into**

- `backend/app/schemas/gamification.py:66` — `MemberGamificationOut`
- `backend/app/services/gamification_service.py:305` — `member_self`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberGamificationOut`](#membergamificationout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Member not found in this organization.; You are not a member of this gym. |

## GET `/api/v1/challenges/leaderboard`

**Leaderboard**

Top members by check-ins in a period. Visible to any member.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/challenges.py:64` |
| Operation ID | `leaderboard_api_v1_challenges_leaderboard_get` |

**Calls into**

- `backend/app/schemas/gamification.py:71` — `LeaderboardEntryOut`
- `backend/app/services/gamification_service.py:378` — `leaderboard`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `period` | query | enum(`week`, `month`, `all`) | no |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LeaderboardEntryOut`](#leaderboardentryout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `422` | period must be 'week', 'month' or 'all'. |

## POST `/api/v1/challenges`

**Create Challenge**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/challenges.py:78` |
| Operation ID | `create_challenge_api_v1_challenges_post` |

**Calls into**

- `backend/app/services/gamification_service.py:138` — `create_challenge`

**Request body** (`application/json`): [`ChallengeCreateIn`](#challengecreatein)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`ChallengeOut`](#challengeout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `422` | ends_at must be after starts_at.; goal_target must be at least 1. |

## POST `/api/v1/challenges/{challenge_id}/status`

**Set Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/challenges.py:100` |
| Operation ID | `set_status_api_v1_challenges__challenge_id__status_post` |

**Calls into**

- `backend/app/services/gamification_service.py:182` — `set_challenge_status`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `challenge_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`ChallengeStatusIn`](#challengestatusin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ChallengeOut`](#challengeout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Challenge not found in this organization. |
| `409` | Cannot move '…' to '…'. |

## GET `/api/v1/challenges/admin`

**List Challenges**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/challenges.py:117` |
| Operation ID | `list_challenges_api_v1_challenges_admin_get` |

**Calls into**

- `backend/app/schemas/gamification.py:54` — `ChallengeCountOut`
- `backend/app/services/gamification_service.py:277` — `list_challenges`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ChallengeCountOut`](#challengecountout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/challenges/admin/{challenge_id}`

**Challenge Detail**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `view_retention` |
| Handler | `backend/app/api/v1/routes/challenges.py:127` |
| Operation ID | `challenge_detail_api_v1_challenges_admin__challenge_id__get` |

**Calls into**

- `backend/app/schemas/gamification.py:28` — `ChallengeParticipantOut`
- `backend/app/schemas/gamification.py:81` — `ChallengeDetailOut`
- `backend/app/services/gamification_service.py:245` — `challenge_detail`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `challenge_id` | path | `string` | yes |  |
| `limit` | query | `integer` | no |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ChallengeDetailOut`](#challengedetailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |
| `404` | Challenge not found in this organization. |

---

## Schemas

### ChallengeCountOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | no |  | Description |
| `goal_type` | `string` | yes |  | Goal Type |
| `goal_target` | `integer` | yes |  | Goal Target |
| `reward` | `string`? | no |  | Reward |
| `status` | `string` | yes |  | Status |
| `is_public` | `boolean` | yes |  | Is Public |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |
| `published_at` | `string` (date-time)? | no |  | Published At |
| `participants` | `integer` | yes |  | Participants |

### ChallengeCreateIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | no |  | Description |
| `goal_type` | [`ChallengeGoalType`](#challengegoaltype) | no | `'visits'` |  |
| `goal_target` | `integer` | yes |  | Goal Target |
| `reward` | `string`? | no |  | Reward |
| `is_public` | `boolean` | no | `True` | Is Public |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |

### ChallengeDetailOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | no |  | Description |
| `goal_type` | `string` | yes |  | Goal Type |
| `goal_target` | `integer` | yes |  | Goal Target |
| `reward` | `string`? | no |  | Reward |
| `status` | `string` | yes |  | Status |
| `is_public` | `boolean` | yes |  | Is Public |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |
| `published_at` | `string` (date-time)? | no |  | Published At |
| `participants` | [`ChallengeParticipantOut`](#challengeparticipantout)[] | yes |  | Participants |

### ChallengeOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | no |  | Description |
| `goal_type` | `string` | yes |  | Goal Type |
| `goal_target` | `integer` | yes |  | Goal Target |
| `reward` | `string`? | no |  | Reward |
| `status` | `string` | yes |  | Status |
| `is_public` | `boolean` | yes |  | Is Public |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |
| `published_at` | `string` (date-time)? | no |  | Published At |

### ChallengeStatusIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `status` | [`ChallengeStatus`](#challengestatus) | yes |  |  |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LeaderboardEntryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `rank` | `integer` | yes |  | Rank |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string` | yes |  | Member Name |
| `check_ins` | `integer` | yes |  | Check Ins |

### MemberGamificationOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `streak` | object | yes |  | Streak |
| `challenges` | [`MemberChallengeOut`](#memberchallengeout)[] | yes |  | Challenges |

### ChallengeGoalType

Allowed values: `visits`, `classes`, `streak`

### ChallengeParticipantOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `member_name` | `string` | yes |  | Member Name |
| `progress` | `integer` | yes |  | Progress |
| `status` | `string` | yes |  | Status |
| `completed_at` | `string` (date-time)? | no |  | Completed At |

### ChallengeStatus

Allowed values: `draft`, `published`, `paused`, `completed`, `archived`

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |

### MemberChallengeOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `title` | `string` | yes |  | Title |
| `description` | `string`? | no |  | Description |
| `goal_type` | `string` | yes |  | Goal Type |
| `goal_target` | `integer` | yes |  | Goal Target |
| `reward` | `string`? | no |  | Reward |
| `status` | `string` | yes |  | Status |
| `is_public` | `boolean` | yes |  | Is Public |
| `starts_at` | `string` (date-time) | yes |  | Starts At |
| `ends_at` | `string` (date-time) | yes |  | Ends At |
| `published_at` | `string` (date-time)? | no |  | Published At |
| `active` | `boolean` | yes |  | Active |
| `progress` | `integer` | yes |  | Progress |
| `challenge_status` | `string` | yes |  | Challenge Status |
| `completed` | `boolean` | yes |  | Completed |
| `completed_at` | `string` (date-time)? | no |  | Completed At |
