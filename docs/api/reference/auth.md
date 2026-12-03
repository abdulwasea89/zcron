# Auth API

> Generated from `backend/app/api/v1/routes/auth.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

25 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/auth/me` | Get Me |
| GET | `/api/v1/auth/me/profile` | Get Profile |
| PATCH | `/api/v1/auth/me/profile` | Update Profile |
| GET | `/api/v1/auth/my-organizations` | Get My Organizations |
| POST | `/api/v1/auth/switch-org` | Switch Org |
| POST | `/api/v1/auth/recover-codes` | Recover Codes |
| POST | `/api/v1/auth/register` | Register Owner |
| POST | `/api/v1/auth/verify-email` | Verify Email |
| POST | `/api/v1/auth/resend-code` | Resend Code |
| POST | `/api/v1/auth/login` | Login |
| POST | `/api/v1/auth/member-login` | Member Login |
| POST | `/api/v1/auth/magic-link/request` | Magic Link Request |
| POST | `/api/v1/auth/magic-link/verify` | Magic Link Verify |
| POST | `/api/v1/auth/refresh` | Refresh |
| POST | `/api/v1/auth/password-reset/request` | Password Reset Request |
| POST | `/api/v1/auth/password-reset/confirm` | Password Reset Confirm |
| GET | `/api/v1/auth/sessions` | List Sessions |
| DELETE | `/api/v1/auth/sessions/{session_id}` | Revoke Session |
| GET | `/api/v1/auth/admin/sessions` | Admin List Sessions |
| DELETE | `/api/v1/auth/admin/sessions/{session_id}` | Admin Revoke Session |
| POST | `/api/v1/auth/ws-ticket` | Websocket Ticket |
| GET | `/api/v1/auth/mfa` | Mfa Status |
| POST | `/api/v1/auth/mfa/enroll` | Mfa Enroll |
| POST | `/api/v1/auth/mfa/confirm` | Mfa Confirm |
| POST | `/api/v1/auth/mfa/disable` | Mfa Disable |

---

## GET `/api/v1/auth/me`

**Get Me**

Return the current user's identity and role within the active org.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/auth.py:48` |
| Operation ID | `get_me_api_v1_auth_me_get` |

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

## GET `/api/v1/auth/me/profile`

**Get Profile**

The signed-in user's profile in the current gym: name, contact details and, for owners and managers, daily-brief email preferences.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/auth.py:68` |
| Operation ID | `get_profile_api_v1_auth_me_profile_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ProfileOut`](#profileout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | User not found |

## PATCH `/api/v1/auth/me/profile`

**Update Profile**

Update the signed-in user's own profile. Only fields present in the body change.

Daily-brief settings (email, time, days, interval) are limited to owners and
managers; changes to them are recorded in the audit log.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/auth.py:112` |
| Operation ID | `update_profile_api_v1_auth_me_profile_patch` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/members_service.py:107` — `update_member_profile`

**Request body** (`application/json`): [`ProfileUpdate`](#profileupdate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`ProfileOut`](#profileout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Daily owner brief preferences require owner or manager access.; No access to organization |
| `404` | Member not found.; User not found |

## GET `/api/v1/auth/my-organizations`

**Get My Organizations**

List all organizations the current user belongs to (org switcher).

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:166` |
| Operation ID | `get_my_organizations_api_v1_auth_my_organizations_get` |

**Calls into**

- `backend/app/services/auth_service.py:741` — `list_user_organizations`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |

## POST `/api/v1/auth/switch-org`

**Switch Org**

Switch to a different organization and get new tokens.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:175` |
| Operation ID | `switch_org_api_v1_auth_switch_org_post` |

**Calls into**

- `backend/app/schemas/auth.py:132` — `LoginResponse`
- `backend/app/services/auth_service.py:764` — `switch_organization`

**Request body** (`application/json`): [`SwitchOrgRequest`](#switchorgrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Access denied.; You don't have access to that organization. |

## POST `/api/v1/auth/recover-codes`

**Recover Codes**

C — Email the user a list of all their gyms and org codes.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:191` |
| Operation ID | `recover_codes_api_v1_auth_recover_codes_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:713` — `recover_org_codes`

**Request body** (`application/json`): [`RecoverCodesRequest`](#recovercodesrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/auth/register`

**Register Owner**

Step 1 — owner account. Sends a 6-digit email verification code.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:198` |
| Operation ID | `register_owner_api_v1_auth_register_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:89` — `register_owner_start`

**Request body** (`application/json`): [`OwnerRegisterStart`](#ownerregisterstart)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `409` | Email already registered. |
| `422` | See message |

## POST `/api/v1/auth/verify-email`

**Verify Email**

Finish owner registration (Section 4.1, step 1.5). _(from `auth_service.verify_email`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:206` |
| Operation ID | `verify_email_api_v1_auth_verify_email_post` |

**Calls into**

- `backend/app/services/auth_service.py:120` — `verify_email`

**Request body** (`application/json`): [`EmailVerifyRequest`](#emailverifyrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`VerifyEmailOut`](#verifyemailout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid or expired code. |

## POST `/api/v1/auth/resend-code`

**Resend Code**

Send a new email verification code. Always answers the same way, so it can't reveal whether an account exists.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:216` |
| Operation ID | `resend_code_api_v1_auth_resend_code_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:147` — `resend_email_code`

**Request body** (`application/json`): [`ResendCodeRequest`](#resendcoderequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `429` | See message |

## POST `/api/v1/auth/login`

**Login**

Unified login. Vague errors throughout (Security Rule #4). _(from `auth_service.login`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:224` |
| Operation ID | `login_api_v1_auth_login_post` |

**Calls into**

- `backend/app/services/auth_service.py:283` — `login`

**Request body** (`application/json`): [`LoginRequest`](#loginrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Invalid credentials. |
| `403` | Access denied.; Email not verified. |
| `423` | Account temporarily locked. Try again later. |
| `429` | Too many login attempts. Try again later. |
| `503` | Rate limiting is temporarily unavailable. |

## POST `/api/v1/auth/member-login`

**Member Login**

Returning member login — validates org_code + email + password together.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:239` |
| Operation ID | `member_login_api_v1_auth_member_login_post` |

**Calls into**

- `backend/app/services/auth_service.py:283` — `login`

**Request body** (`application/json`): [`MemberLoginRequest`](#memberloginrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Invalid credentials. |
| `403` | Access denied.; Email not verified. |
| `423` | Account temporarily locked. Try again later. |
| `429` | Too many login attempts. Try again later. |
| `503` | Rate limiting is temporarily unavailable. |

## POST `/api/v1/auth/magic-link/request`

**Magic Link Request**

Mobile login Method B (Section 5.4) — email an admin a single-use link.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:257` |
| Operation ID | `magic_link_request_api_v1_auth_magic_link_request_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:498` — `request_magic_link`

**Request body** (`application/json`): [`MagicLinkRequest`](#magiclinkrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/auth/magic-link/verify`

**Magic Link Verify**

Consume the magic-link token and issue an org-scoped session (Section 5.4).

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:265` |
| Operation ID | `magic_link_verify_api_v1_auth_magic_link_verify_post` |

**Calls into**

- `backend/app/services/auth_service.py:543` — `verify_magic_link`

**Request body** (`application/json`): [`MagicLinkVerify`](#magiclinkverify)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | See message |
| `401` | Invalid credentials. |
| `403` | Access denied. |

## POST `/api/v1/auth/refresh`

**Refresh**

Issue a new access token and a new refresh token (rotation).

Store the returned refresh token; the one you sent stops working. If several
requests refresh with the same token at once, they all get the same new one
(30-second grace). Sending an older, already-replaced token revokes the
whole session, because it means the token was copied.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:283` |
| Operation ID | `refresh_api_v1_auth_refresh_post` |

**Calls into**

- `backend/app/services/auth_service.py:417` — `refresh_tokens`

**Request body** (`application/json`): [`RefreshRequest`](#refreshrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Invalid refresh token.; Invalid session.; Session expired.; Session revoked or invalid. |

## POST `/api/v1/auth/password-reset/request`

**Password Reset Request**

Email a password-reset link. Always answers the same way, so it can't reveal whether an account exists.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:296` |
| Operation ID | `password_reset_request_api_v1_auth_password_reset_request_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:609` — `request_password_reset`

**Request body** (`application/json`): [`PasswordResetRequest`](#passwordresetrequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

## POST `/api/v1/auth/password-reset/confirm`

**Password Reset Confirm**

Set a new password using the token from the reset email. The new password must meet the password policy.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/auth.py:306` |
| Operation ID | `password_reset_confirm_api_v1_auth_password_reset_confirm_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:621` — `confirm_password_reset`

**Request body** (`application/json`): [`PasswordResetConfirm`](#passwordresetconfirm)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | See message |
| `404` | User not found. |
| `422` | See message |

## GET `/api/v1/auth/sessions`

**List Sessions**

The signed-in user's sign-in sessions (device, OS, IP, last activity), with the current one marked.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:318` |
| Operation ID | `list_sessions_api_v1_auth_sessions_get` |

**Calls into**

- `backend/app/schemas/auth.py:151` — `SessionInfo`
- `backend/app/services/auth_service.py:642` — `list_sessions`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SessionInfo`](#sessioninfo)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |

## DELETE `/api/v1/auth/sessions/{session_id}`

**Revoke Session**

Sign out one of the user's own sessions, for example a lost phone. Its tokens stop working immediately.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:342` |
| Operation ID | `revoke_session_api_v1_auth_sessions__session_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:652` — `revoke_session`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `session_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `404` | Session not found. |

## GET `/api/v1/auth/admin/sessions`

**Admin List Sessions**

List all sessions in an org with user info. Owner/manager only. _(from `auth_service.admin_list_sessions`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner, manager |
| Handler | `backend/app/api/v1/routes/auth.py:355` |
| Operation ID | `admin_list_sessions_api_v1_auth_admin_sessions_get` |

**Calls into**

- `backend/app/schemas/auth.py:161` — `AdminSessionInfo`
- `backend/app/services/auth_service.py:671` — `admin_list_sessions`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AdminSessionInfo`](#adminsessioninfo)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Insufficient role; No access to organization |

## DELETE `/api/v1/auth/admin/sessions/{session_id}`

**Admin Revoke Session**

Revoke ANY session within the org. Owner/manager only. _(from `auth_service.admin_revoke_session`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Allowed roles | owner, manager |
| Handler | `backend/app/api/v1/routes/auth.py:369` |
| Operation ID | `admin_revoke_session_api_v1_auth_admin_sessions__session_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/auth_service.py:699` — `admin_revoke_session`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `session_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Insufficient role; No access to organization |
| `404` | Session not found. |

## POST `/api/v1/auth/ws-ticket`

**Websocket Ticket**

A short-lived, single-purpose ticket for opening the realtime WebSocket (`/api/v1/ws`); send it as the first message.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/auth.py:387` |
| Operation ID | `websocket_ticket_api_v1_auth_ws_ticket_post` |

**Calls into**

- `backend/app/core/security.py:160` — `create_websocket_ticket`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked; Refresh your session before connecting. |
| `403` | No access to organization |

## GET `/api/v1/auth/mfa`

**Mfa Status**

Whether two-factor authentication (TOTP) is enabled for the signed-in user.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:408` |
| Operation ID | `mfa_status_api_v1_auth_mfa_get` |

**Calls into**

- `backend/app/schemas/auth.py:102` — `MfaStatus`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MfaStatus`](#mfastatus) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |

## POST `/api/v1/auth/mfa/enroll`

**Mfa Enroll**

Begin TOTP enrollment — returns the secret + otpauth URI for a QR code.

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:415` |
| Operation ID | `mfa_enroll_api_v1_auth_mfa_enroll_post` |

**Calls into**

- `backend/app/schemas/auth.py:97` — `MfaEnrollResponse`
- `backend/app/services/mfa_service.py:29` — `begin_enrollment`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MfaEnrollResponse`](#mfaenrollresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `409` | MFA is already enabled. |

## POST `/api/v1/auth/mfa/confirm`

**Mfa Confirm**

Verify a code against the provisional secret and enable MFA. _(from `mfa_service.confirm_enrollment`)_

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:425` |
| Operation ID | `mfa_confirm_api_v1_auth_mfa_confirm_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/mfa_service.py:45` — `confirm_enrollment`

**Request body** (`application/json`): [`MfaConfirm`](#mfaconfirm)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Invalid MFA code. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `409` | Start MFA enrollment first. |

## POST `/api/v1/auth/mfa/disable`

**Mfa Disable**

Disable MFA. Re-auth with the password (sensitive action, Section 5.6). _(from `mfa_service.disable`)_

| | |
| --- | --- |
| Authentication | Bearer JWT (not scoped to an organization) |
| Handler | `backend/app/api/v1/routes/auth.py:435` |
| Operation ID | `mfa_disable_api_v1_auth_mfa_disable_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/mfa_service.py:58` — `disable`

**Request body** (`application/json`): [`MfaDisable`](#mfadisable)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Password is incorrect. |

---

## Schemas

### AdminSessionInfo

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `user_id` | `string` | yes |  | User Id |
| `user_email` | `string` | yes |  | User Email |
| `user_name` | `string`? | no |  | User Name |
| `device_type` | `string`? | no |  | Device Type |
| `os` | `string`? | no |  | Os |
| `ip_address` | `string`? | no |  | Ip Address |
| `user_agent` | `string`? | no |  | User Agent |
| `last_activity_at` | `string`? | no |  | Last Activity At |
| `revoked` | `boolean` | no | `False` | Revoked |
| `current` | `boolean` | no | `False` | Current |

### EmailVerifyRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |
| `code` | `string` | yes |  | Code |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### LoginRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |
| `password` | `string` | yes |  | Password |
| `org_code` | `string`? | no |  | Org Code |
| `organization_id` | `string`? | no |  | Organization Id |
| `remember` | `boolean` | no | `False` | Remember |
| `mfa_code` | `string`? | no |  | Mfa Code |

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

### MagicLinkRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |

### MagicLinkVerify

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `token` | `string` | yes |  | Token |
| `remember` | `boolean` | no | `False` | Remember |
| `mfa_code` | `string`? | no |  | Mfa Code |

### MemberLoginRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `password` | `string` | yes |  | Password |
| `remember` | `boolean` | no | `False` | Remember |
| `mfa_code` | `string`? | no |  | Mfa Code |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### MfaConfirm

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `code` | `string` | yes |  | Code |

### MfaDisable

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `password` | `string` | yes |  | Password |

### MfaEnrollResponse

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `secret` | `string` | yes |  | Secret |
| `otpauth_uri` | `string` | yes |  | Otpauth Uri |

### MfaStatus

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `mfa_enabled` | `boolean` | yes |  | Mfa Enabled |

### OwnerRegisterStart

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |
| `password` | `string` | yes |  | Password |
| `confirm_password` | `string` | yes |  | Confirm Password |

### PasswordResetConfirm

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |
| `token` | `string` | yes |  | Token |
| `new_password` | `string` | yes |  | New Password |

### PasswordResetRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |

### ProfileOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `full_name` | `string`? | no |  | Full Name |
| `email` | `string` | yes |  | Email |
| `phone` | `string`? | no |  | Phone |
| `address` | `string`? | no |  | Address |
| `city` | `string`? | no |  | City |
| `occupation` | `string`? | no |  | Occupation |
| `education` | `string`? | no |  | Education |
| `emergency_contact` | `string`? | no |  | Emergency Contact |
| `date_of_birth` | `string`? | no |  | Date Of Birth |
| `gender` | `string`? | no |  | Gender |
| `photo_url` | `string`? | no |  | Photo Url |
| `goals` | `string`? | no |  | Goals |
| `health_notes` | `string`? | no |  | Health Notes |
| `id_document_type` | `string`? | no |  | Id Document Type |
| `id_document_last4` | `string`? | no |  | Id Document Last4 |
| `summary` | `string`? | no |  | Summary |
| `daily_brief_email` | `boolean` | no | `False` | Daily Brief Email |
| `daily_brief_time` | `integer` | no | `540` | Daily Brief Time |
| `daily_brief_days` | `integer` | no | `127` | Daily Brief Days |
| `daily_brief_interval` | `integer` | no | `0` | Daily Brief Interval |

### ProfileUpdate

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
| `full_name` | `string`? | no |  | Full Name |
| `address` | `string`? | no |  | Address |
| `city` | `string`? | no |  | City |
| `occupation` | `string`? | no |  | Occupation |
| `education` | `string`? | no |  | Education |
| `daily_brief_email` | `boolean`? | no |  | Daily Brief Email |
| `daily_brief_time` | `integer`? | no |  | Daily Brief Time |
| `daily_brief_days` | `integer`? | no |  | Daily Brief Days |
| `daily_brief_interval` | `integer`? | no |  | Daily Brief Interval |

### RecoverCodesRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |

### RefreshRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `refresh_token` | `string` | yes |  | Refresh Token |
| `organization_id` | `string`? | no |  | Organization Id |

### ResendCodeRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `email` | `string` (email) | yes |  | Email |

### SessionInfo

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `device_type` | `string`? | no |  | Device Type |
| `os` | `string`? | no |  | Os |
| `ip_address` | `string`? | no |  | Ip Address |
| `last_activity_at` | `string`? | no |  | Last Activity At |
| `revoked` | `boolean` | no | `False` | Revoked |
| `current` | `boolean` | no | `False` | Current |

### SwitchOrgRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `organization_id` | `string` | yes |  | Organization Id |

### VerifyEmailOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |
| `access_token` | `string` | yes |  | Access Token |
| `refresh_token` | `string` | yes |  | Refresh Token |
| `organization_id` | `string` | yes |  | Organization Id |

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
