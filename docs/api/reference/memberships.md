# Memberships API

> Generated from `backend/app/api/v1/routes/memberships.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

30 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/memberships/me/vault` | My Membership Vault |
| GET | `/api/v1/memberships/me/payment-config` | My Membership Payment Config |
| POST | `/api/v1/memberships/me/cancel` | Cancel My Membership |
| POST | `/api/v1/memberships/me/resume` | Resume My Membership |
| GET | `/api/v1/memberships/me/change-requests` | My Membership Change Requests |
| GET | `/api/v1/memberships/me/change-options` | Membership Change Options |
| POST | `/api/v1/memberships/me/change-requests` | Request Membership Change |
| POST | `/api/v1/memberships/me/change-requests/{request_id}/offer-response` | Respond To Membership Save Offer |
| POST | `/api/v1/memberships/me/change-requests/{request_id}/payment-intent` | Start Membership Change Payment |
| POST | `/api/v1/memberships/me/change-requests/{request_id}/confirm-payment` | Confirm Membership Change Payment |
| GET | `/api/v1/memberships/me/freeze-requests` | My Freeze Requests |
| POST | `/api/v1/memberships/me/freeze-requests` | Request Membership Pause |
| DELETE | `/api/v1/memberships/me/freeze-requests/{request_id}` | Withdraw Membership Pause |
| POST | `/api/v1/memberships/signup/start` | Signup Start |
| POST | `/api/v1/memberships/signup/request-email` | Signup Request Email |
| POST | `/api/v1/memberships/signup/verify-email` | Signup Verify Email |
| POST | `/api/v1/memberships/signup/set-password` | Signup Set Password |
| POST | `/api/v1/memberships/invite/redeem` | Redeem Invite |
| GET | `/api/v1/memberships/signup/plans` | Signup Plans |
| POST | `/api/v1/memberships/signup/quote` | Signup Quote |
| POST | `/api/v1/memberships/signup/pay` | Signup Pay |
| POST | `/api/v1/memberships/me/signup/payment-intent` | Start Web Signup Payment |
| GET | `/api/v1/memberships/me/renewal` | Renewal Options |
| POST | `/api/v1/memberships/me/renewal/payment-intent` | Start Renewal Payment |
| POST | `/api/v1/memberships/me/renewal/confirm-payment` | Confirm Renewal Payment |
| POST | `/api/v1/memberships/me/signup/confirm-payment` | Confirm Web Signup Payment |
| GET | `/api/v1/memberships/me/recurring-billing` | Recurring Billing Status |
| POST | `/api/v1/memberships/me/recurring-billing/setup-intent` | Start Recurring Method Setup |
| POST | `/api/v1/memberships/me/recurring-billing/confirm` | Confirm Recurring Method Setup |
| POST | `/api/v1/memberships/me/profile` | Complete Profile |

---

## GET `/api/v1/memberships/me/vault`

**My Membership Vault**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:73` |
| Operation ID | `my_membership_vault_api_v1_memberships_me_vault_get` |

**Calls into**

- `backend/app/services/member_vault_service.py:116` — `summary`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member not found. |

## GET `/api/v1/memberships/me/payment-config`

**My Membership Payment Config**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:86` |
| Operation ID | `my_membership_payment_config_api_v1_memberships_me_payment_config_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `503` | Secure member payments are not configured for this gym. |

## POST `/api/v1/memberships/me/cancel`

**Cancel My Membership**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:98` |
| Operation ID | `cancel_my_membership_api_v1_memberships_me_cancel_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/member_vault_service.py:167` — `cancel`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`MembershipCancelIn`](#membershipcancelin)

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
| `403` | Member access required.; No access to organization |
| `404` | Member not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; There is no active membership to cancel. |
| `422` | Idempotency key reused with a different request body. |

## POST `/api/v1/memberships/me/resume`

**Resume My Membership**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:120` |
| Operation ID | `resume_my_membership_api_v1_memberships_me_resume_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/member_vault_service.py:130` — `resume`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`MembershipResumeIn`](#membershipresumein)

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
| `403` | Member access required.; No access to organization |
| `404` | Member not found.; Published plan not found. |
| `409` | Credit request does not match the earlier operation.; No credit is available in this plan's currency.; Not enough vault credit. Refresh your balance.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; The available credit is too small to fund membership time.; You already have an active membership. Use a plan change instead. |
| `422` | Idempotency key reused with a different request body.; Vault-funded time is available for recurring plans without visit limits. |

## GET `/api/v1/memberships/me/change-requests`

**My Membership Change Requests**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:142` |
| Operation ID | `my_membership_change_requests_api_v1_memberships_me_change_requests_get` |

**Calls into**

- `backend/app/services/membership_changes_service.py:83` — `list_member_requests`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MembershipChangeOut`](#membershipchangeout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member not found. |

## GET `/api/v1/memberships/me/change-options`

**Membership Change Options**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:151` |
| Operation ID | `membership_change_options_api_v1_memberships_me_change_options_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member not found. |

## POST `/api/v1/memberships/me/change-requests`

**Request Membership Change**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:186` |
| Operation ID | `request_membership_change_api_v1_memberships_me_change_requests_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/membership_changes_service.py:36` — `create_request`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | yes |  |

**Request body** (`application/json`): [`MembershipChangeCreate`](#membershipchangecreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`MembershipChangeOut`](#membershipchangeout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Available target plan not found.; Member not found. |
| `409` | No current membership plan can be changed.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; You already have a membership change awaiting a response. |
| `422` | A downgrade must cost less than the current plan.; An upgrade must cost more than the current plan.; Choose a target membership plan.; Choose an upgrade, downgrade, transfer, or cancellation.; Idempotency key reused with a different request body.; Membership changes must use the current plan currency. |

## POST `/api/v1/memberships/me/change-requests/{request_id}/offer-response`

**Respond To Membership Save Offer**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:209` |
| Operation ID | `respond_to_membership_save_offer_api_v1_memberships_me_change_requests__request_id__offer_response_post` |

**Calls into**

- `backend/app/services/membership_changes_service.py:412` — `respond_to_offer`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |
| `accept` | query | `boolean` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MembershipChangeOut`](#membershipchangeout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Membership change offer not found.; Membership subscription not found. |
| `409` | The discount offer is incomplete.; The offer period ended; ask the gym for a new offer.; The offered plan is no longer available.; There is no cancellation save offer awaiting a response.; This membership cannot be paused right now.; This save offer is no longer available. |
| `422` | Discount offers require a plan with a billing cycle. |

## POST `/api/v1/memberships/me/change-requests/{request_id}/payment-intent`

**Start Membership Change Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:222` |
| Operation ID | `start_membership_change_payment_api_v1_memberships_me_change_requests__request_id__payment_intent_post` |

**Calls into**

- `backend/app/services/membership_changes_service.py:275` — `start_upgrade_payment`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MembershipChangePaymentOut`](#membershipchangepaymentout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Membership change request not found. |
| `409` | The gym has not enabled member payments.; The requested plan is no longer available.; The subscription or target plan is no longer available.; This request does not have a payment due. |
| `502` | Could not start the Stripe payment.; Stripe returned an unexpected payment amount. |

## POST `/api/v1/memberships/me/change-requests/{request_id}/confirm-payment`

**Confirm Membership Change Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:234` |
| Operation ID | `confirm_membership_change_payment_api_v1_memberships_me_change_requests__request_id__confirm_payment_post` |

**Calls into**

- `backend/app/services/membership_changes_service.py:366` — `confirm_upgrade_payment`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`MembershipChangePaymentConfirm`](#membershipchangepaymentconfirm)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MembershipChangeOut`](#membershipchangeout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Stripe has not confirmed the prorated payment. |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Upgrade payment not found. |
| `409` | Gym card payment account is unavailable.; The subscription or target plan is no longer available. |
| `422` | Payment intent does not match this request. |
| `502` | Could not verify the Stripe payment. |

## GET `/api/v1/memberships/me/freeze-requests`

**My Freeze Requests**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:248` |
| Operation ID | `my_freeze_requests_api_v1_memberships_me_freeze_requests_get` |

**Calls into**

- `backend/app/services/members_service.py:315` — `member_freeze_requests`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`FreezeRequestOut`](#freezerequestout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member not found. |

## POST `/api/v1/memberships/me/freeze-requests`

**Request Membership Pause**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:258` |
| Operation ID | `request_membership_pause_api_v1_memberships_me_freeze_requests_post` |

**Calls into**

- `backend/app/services/members_service.py:232` — `create_freeze_request`

**Request body** (`application/json`): [`FreezeRequestCreate`](#freezerequestcreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`FreezeRequestOut`](#freezerequestout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Member not found. |
| `409` | Only active memberships can request a pause.; You already have a pause request awaiting review. |
| `422` | Choose an end date within the next 12 months. |

## DELETE `/api/v1/memberships/me/freeze-requests/{request_id}`

**Withdraw Membership Pause**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:270` |
| Operation ID | `withdraw_membership_pause_api_v1_memberships_me_freeze_requests__request_id__delete` |

**Calls into**

- `backend/app/services/members_service.py:330` — `cancel_freeze_request`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `request_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`FreezeRequestOut`](#freezerequestout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Pause request not found. |
| `409` | Only pending pause requests can be withdrawn. |

## POST `/api/v1/memberships/signup/start`

**Signup Start**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:283` |
| Operation ID | `signup_start_api_v1_memberships_signup_start_post` |

**Calls into**

- `backend/app/schemas/memberships.py:16` — `SignupStartOut`
- `backend/app/services/memberships_service.py:182` — `start_signup`

**Request body** (`application/json`): [`SignupStart`](#signupstart)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SignupStartOut`](#signupstartout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | This gym is invite-only.; This gym is not accepting signups.; This office only accepts invited seat-holders. Ask your office manager for an invitation. |
| `404` | Invalid org code. |
| `409` | This gym is not accepting signups yet. |

## POST `/api/v1/memberships/signup/request-email`

**Signup Request Email**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:299` |
| Operation ID | `signup_request_email_api_v1_memberships_signup_request_email_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/memberships_service.py:207` — `request_email_verification`

**Request body** (`application/json`): [`SignupEmail`](#signupemail)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `403` | This office only accepts invited seat-holders. Ask your office manager for an invitation. |
| `404` | Invalid org code. |
| `409` | This email is already a member. Please log in. |
| `429` | Signups are temporarily frozen for this gym.; This gym has reached its daily signup limit.; Too many signup attempts for this email today.; Too many signup attempts. Try again later. |

## POST `/api/v1/memberships/signup/verify-email`

**Signup Verify Email**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:310` |
| Operation ID | `signup_verify_email_api_v1_memberships_signup_verify_email_post` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/memberships_service.py:231` — `verify_signup_email`

**Request body** (`application/json`): [`SignupVerify`](#signupverify)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`Message`](#message) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | See message |
| `404` | Invalid org code. |

## POST `/api/v1/memberships/signup/set-password`

**Signup Set Password**

Create (or reuse) the user and a pending_payment / pending_approval member. _(from `memberships_service.set_password`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:318` |
| Operation ID | `signup_set_password_api_v1_memberships_signup_set_password_post` |

**Calls into**

- `backend/app/schemas/memberships.py:46` — `SignupSetPasswordOut`
- `backend/app/services/memberships_service.py:112` — `issue_signup_token`
- `backend/app/services/memberships_service.py:245` — `set_password`

**Request body** (`application/json`): [`SignupSetPassword`](#signupsetpassword)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SignupSetPasswordOut`](#signupsetpasswordout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | This account uses two-step sign-in. Log in first, then join this gym from the app.; This email already has an Acron account. Enter that account's password to join. |
| `403` | Verify your email first. |
| `404` | Invalid org code. |
| `409` | Already a member of this gym. |
| `422` | See message |

## POST `/api/v1/memberships/invite/redeem`

**Redeem Invite**

Invited member claims their invite code + sets a password (Section 8.4).

After this they proceed to /signup/plans -> /signup/pay like any member.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:334` |
| Operation ID | `redeem_invite_api_v1_memberships_invite_redeem_post` |

**Calls into**

- `backend/app/schemas/memberships.py:46` — `SignupSetPasswordOut`
- `backend/app/services/memberships_service.py:112` — `issue_signup_token`
- `backend/app/services/memberships_service.py:342` — `redeem_invite`

**Request body** (`application/json`): [`RedeemInvite`](#redeeminvite)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`SignupSetPasswordOut`](#signupsetpasswordout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | See message |
| `401` | This account uses two-step sign-in. Log in first, then accept the invite from the app.; This email already has an Acron account. Enter that account's password to accept the invite. |
| `404` | Invalid org code.; Invite is not linked to this gym.; Invited account not found. |
| `422` | See message |

## GET `/api/v1/memberships/signup/plans`

**Signup Plans**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:351` |
| Operation ID | `signup_plans_api_v1_memberships_signup_plans_get` |

**Calls into**

- `backend/app/schemas/memberships.py:76` — `PublicPlanOut`
- `backend/app/services/memberships_service.py:443` — `public_plans`
- `backend/app/services/memberships_service.py:82` — `_org_by_code`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `org_code` | query | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PublicPlanOut`](#publicplanout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `404` | Invalid org code. |

## POST `/api/v1/memberships/signup/quote`

**Signup Quote**

Return (user_id, member_id) from a valid signup token for this gym. _(from `memberships_service.require_signup_token`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:372` |
| Operation ID | `signup_quote_api_v1_memberships_signup_quote_post` |

**Calls into**

- `backend/app/services/memberships_service.py:116` — `require_signup_token`
- `backend/app/services/memberships_service.py:82` — `_org_by_code`
- `backend/app/services/pricing_service.py:37` — `quote_member_payment`

**Request body** (`application/json`): [`SignupQuote`](#signupquote)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PriceQuoteOut`](#pricequoteout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Your signup session expired. Please start again. |
| `404` | Invalid org code.; Plan not found. |
| `422` | Plan pricing is invalid.; Plan tax settings are invalid.; Promo code is invalid or expired. |

## POST `/api/v1/memberships/signup/pay`

**Signup Pay**

Step 6 — idempotent member payment -> activation -> logged in. _(from `memberships_service.pay_and_activate`)_

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/api/v1/routes/memberships.py:388` |
| Operation ID | `signup_pay_api_v1_memberships_signup_pay_post` |

**Calls into**

- `backend/app/services/memberships_service.py:795` — `pay_and_activate`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`SignupPay`](#signuppay)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`LoginResponse`](#loginresponse) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Your signup session expired. Please start again. |
| `402` | Payment failed. Please retry.; This gym cannot accept payments yet.; This gym has reached its member capacity. Please contact the gym. |
| `403` | Awaiting admin approval before payment. |
| `404` | Invalid org code.; Plan not found. |
| `409` | Please log in to manage this membership.; Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly. |
| `422` | Idempotency key reused with a different request body.; Plan pricing is invalid.; Promo code is invalid or expired. |

## POST `/api/v1/memberships/me/signup/payment-intent`

**Start Web Signup Payment**

Prepare the member's first purchase for Stripe Payment Element. _(from `memberships_service.create_web_signup_payment`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:402` |
| Operation ID | `start_web_signup_payment_api_v1_memberships_me_signup_payment_intent_post` |

**Calls into**

- `backend/app/services/memberships_service.py:544` — `create_web_signup_payment`

**Request body** (`application/json`): [`WebSignupPaymentIntent`](#websignuppaymentintent)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; Your application is waiting for gym approval. |
| `404` | Member account not found.; Membership plan not found.; Plan not found.; Signup payment not found. |
| `409` | A signup payment is already in progress. Finish it before changing plans or discount codes.; The signup payment is not linked to an active account and plan.; This account is not waiting for a signup payment.; This gym has not enabled online member payments.; This member is not waiting for signup payment.; This plan is not available for public signup. |
| `422` | Automatic renewal requires a paid first membership term. Turn off automatic renewal to use a fully discounted signup.; Plan pricing is invalid.; Promo code is invalid or expired.; This plan cannot be set up for automatic renewal. |
| `502` | Could not set up secure recurring billing.; Could not start the secure signup payment.; Stripe returned an unexpected signup amount. |

## GET `/api/v1/memberships/me/renewal`

**Renewal Options**

Plans a member can renew on, with what each costs today.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:416` |
| Operation ID | `renewal_options_api_v1_memberships_me_renewal_get` |

**Calls into**

- `backend/app/services/memberships_service.py:968` — `renewal_options`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member account not found.; Plan not found. |
| `422` | Plan pricing is invalid.; Promo code is invalid or expired. |

## POST `/api/v1/memberships/me/renewal/payment-intent`

**Start Renewal Payment**

Card payment for the next term, on the gym's own Stripe account.

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/memberships.py:428` |
| Operation ID | `start_renewal_payment_api_v1_memberships_me_renewal_payment_intent_post` |

**Calls into**

- `backend/app/services/memberships_service.py:999` — `create_renewal_payment`

**Request body** (`application/json`): [`RenewalPaymentIn`](#renewalpaymentin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization; The gym's subscription is past due; the account is read-only. |
| `404` | Member account not found.; Plan not found.; This plan is not available for renewal. |
| `409` | This account cannot renew a membership here. Contact your gym.; This gym does not take card payments in the app yet. Pay at the front desk or upload a receipt. |
| `422` | Plan pricing is invalid.; Promo code is invalid or expired.; This plan has nothing to pay. Ask your gym to renew it for you. |
| `502` | Could not start the secure payment.; Stripe returned an unexpected amount. |

## POST `/api/v1/memberships/me/renewal/confirm-payment`

**Confirm Renewal Payment**

Ask Stripe whether the renewal was paid; extend the membership if so. _(from `memberships_service.confirm_renewal_payment`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:441` |
| Operation ID | `confirm_renewal_payment_api_v1_memberships_me_renewal_confirm_payment_post` |

**Calls into**

- `backend/app/services/memberships_service.py:1063` — `confirm_renewal_payment`

**Request body** (`application/json`): [`RenewalConfirmIn`](#renewalconfirmin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Stripe has not confirmed this payment. |
| `403` | Member access required.; No access to organization |
| `404` | Member account not found.; Renewal payment not found. |
| `409` | The renewal is not linked to a member and plan.; This payment can no longer be confirmed. |
| `502` | Could not verify the Stripe payment. |

## POST `/api/v1/memberships/me/signup/confirm-payment`

**Confirm Web Signup Payment**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:453` |
| Operation ID | `confirm_web_signup_payment_api_v1_memberships_me_signup_confirm_payment_post` |

**Calls into**

- `backend/app/services/memberships_service.py:643` — `confirm_web_signup_payment`

**Request body** (`application/json`): [`WebSignupPaymentConfirm`](#websignuppaymentconfirm)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Stripe has not confirmed this payment. |
| `403` | Member access required.; No access to organization |
| `404` | Member account not found.; Signup payment not found. |
| `409` | Gym payment account is unavailable.; The signup payment is not linked to an active account and plan.; This member is not waiting for signup payment.; This payment has been refunded and cannot be confirmed again. |
| `502` | Could not verify the Stripe payment. |

## GET `/api/v1/memberships/me/recurring-billing`

**Recurring Billing Status**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:467` |
| Operation ID | `recurring_billing_status_api_v1_memberships_me_recurring_billing_get` |

**Calls into**

- `backend/app/services/memberships_service.py:702` — `recurring_billing_status`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member account not found. |

## POST `/api/v1/memberships/me/recurring-billing/setup-intent`

**Start Recurring Method Setup**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:476` |
| Operation ID | `start_recurring_method_setup_api_v1_memberships_me_recurring_billing_setup_intent_post` |

**Calls into**

- `backend/app/services/memberships_service.py:733` — `create_recurring_setup_intent`

**Request body** (`application/json`): [`RecurringSetupConsent`](#recurringsetupconsent)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | Member access required.; No access to organization |
| `404` | Member account not found. |
| `409` | An active recurring membership is required.; This gym has not enabled online member payments.; This plan does not support automatic renewal. |
| `422` | Consent is required to authorize recurring payments. |
| `502` | Could not open secure payment-method setup. |

## POST `/api/v1/memberships/me/recurring-billing/confirm`

**Confirm Recurring Method Setup**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:488` |
| Operation ID | `confirm_recurring_method_setup_api_v1_memberships_me_recurring_billing_confirm_post` |

**Calls into**

- `backend/app/services/memberships_service.py:758` — `confirm_recurring_setup`

**Request body** (`application/json`): [`RecurringSetupConfirm`](#recurringsetupconfirm)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response |  |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `402` | Stripe has not confirmed the reusable payment method. |
| `403` | Member access required.; No access to organization |
| `404` | Member account not found. |
| `409` | An active recurring membership is required.; Recurring billing is not configured for this gym.; This plan does not support automatic renewal. |
| `502` | Could not verify the payment-method setup. |

## POST `/api/v1/memberships/me/profile`

**Complete Profile**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Handler | `backend/app/api/v1/routes/memberships.py:500` |
| Operation ID | `complete_profile_api_v1_memberships_me_profile_post` |

**Calls into**

- `backend/app/schemas/memberships.py:145` — `MemberOut`
- `backend/app/services/memberships_service.py:940` — `complete_profile`

**Request body** (`application/json`): [`ProfileComplete`](#profilecomplete)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MemberOut`](#memberout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization |
| `404` | Membership not found. |

---

## Schemas

### FreezeRequestCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `reason` | `string` | yes |  | Reason |
| `requested_until` | `string` (date-time)? | no |  | Requested Until |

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

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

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

### MemberOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `user_id` | `string` | yes |  | User Id |
| `email` | `string` | yes |  | Email |
| `full_name` | `string`? | yes |  | Full Name |
| `role` | `string` | yes |  | Role |
| `member_status` | `string` | yes |  | Member Status |
| `profile_complete` | `boolean` | yes |  | Profile Complete |

### MembershipCancelIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `timing` | enum(`now`, `period_end`) | no | `'period_end'` | Timing |

### MembershipChangeCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `request_type` | `string` | yes |  | Request Type |
| `target_plan_id` | `string`? | no |  | Target Plan Id |
| `reason` | `string` | yes |  | Reason |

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

### MembershipChangePaymentConfirm

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_intent_id` | `string` | yes |  | Payment Intent Id |

### MembershipChangePaymentOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_required` | `boolean` | yes |  | Payment Required |
| `payment_id` | `string`? | no |  | Payment Id |
| `payment_intent_id` | `string`? | no |  | Payment Intent Id |
| `client_secret` | `string`? | no |  | Client Secret |
| `amount` | `number` | no | `0.0` | Amount |
| `currency` | `string` | no | `'USD'` | Currency |

### MembershipResumeIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### PriceQuoteOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `tax_included` | `boolean` | no | `False` | Tax Included |
| `plan_price` | `number` | yes |  | Plan Price |
| `joining_fee` | `number` | yes |  | Joining Fee |
| `discount_amount` | `number` | yes |  | Discount Amount |
| `tax_amount` | `number` | yes |  | Tax Amount |
| `total` | `number` | yes |  | Total |
| `currency` | `string` | yes |  | Currency |
| `promo_code` | `string`? | yes |  | Promo Code |
| `first_purchase` | `boolean` | yes |  | First Purchase |

### ProfileComplete

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `full_name` | `string` | yes |  | Full Name |
| `photo_url` | `string`? | no |  | Photo Url |
| `phone` | `string`? | no |  | Phone |
| `emergency_contact` | `string`? | no |  | Emergency Contact |

### PublicPlanOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `name` | `string` | yes |  | Name |
| `public_description` | `string`? | yes |  | Public Description |
| `price` | `number` | yes |  | Price |
| `renewal_total` | `number` | yes |  | Renewal Total |
| `joining_fee` | `number` | no | `0.0` | Joining Fee |
| `currency` | `string` | yes |  | Currency |
| `billing_type` | `string` | yes |  | Billing Type |
| `featured` | `boolean` | yes |  | Featured |
| `audience` | `string` | no | `'standard'` | Audience |
| `family_capacity` | `integer`? | no |  | Family Capacity |
| `cycle_length` | `integer`? | no |  | Cycle Length |
| `cycle_unit` | `string`? | no |  | Cycle Unit |
| `auto_renew` | `boolean` | no | `True` | Auto Renew |
| `pack_size` | `integer`? | no |  | Pack Size |
| `validity_days` | `integer`? | no |  | Validity Days |
| `included_credits` | `integer`? | no |  | Included Credits |
| `off_peak_start` | `string`? | no |  | Off Peak Start |
| `off_peak_end` | `string`? | no |  | Off Peak End |

### RecurringSetupConfirm

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `setup_intent_id` | `string` | yes |  | Setup Intent Id |

### RecurringSetupConsent

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `consent` | `boolean` | yes |  | Consent |

### RedeemInvite

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `code` | `string` | yes |  | Code |
| `password` | `string` | yes |  | Password |

### RenewalConfirmIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_intent_id` | `string` | yes |  | Payment Intent Id |

### RenewalPaymentIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |

### SignupEmail

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `captcha_token` | `string`? | no |  | Captcha Token |

### SignupPay

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `plan_id` | `string` | yes |  | Plan Id |
| `signup_token` | `string` | yes |  | Signup Token |
| `payment_token` | `string` | no | `'tok_stub'` | Payment Token |
| `promo_code` | `string`? | no |  | Promo Code |

### SignupQuote

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `plan_id` | `string` | yes |  | Plan Id |
| `signup_token` | `string` | yes |  | Signup Token |
| `promo_code` | `string`? | no |  | Promo Code |

### SignupSetPassword

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `password` | `string` | yes |  | Password |
| `referral_code` | `string`? | no |  | Referral Code |

### SignupSetPasswordOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `member_id` | `string` | yes |  | Member Id |
| `organization_id` | `string` | yes |  | Organization Id |
| `member_status` | `string` | yes |  | Member Status |
| `signup_token` | `string`? | no |  | Signup Token |

### SignupStart

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `captcha_token` | `string`? | no |  | Captcha Token |
| `referral_code` | `string`? | no |  | Referral Code |

### SignupStartOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `organization_id` | `string` | yes |  | Organization Id |
| `organization_name` | `string` | yes |  | Organization Name |
| `enrollment_mode` | `string` | yes |  | Enrollment Mode |
| `accepting_signups` | `boolean` | yes |  | Accepting Signups |

### SignupVerify

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `org_code` | `string` | yes |  | Org Code |
| `email` | `string` (email) | yes |  | Email |
| `code` | `string` | yes |  | Code |

### WebSignupPaymentConfirm

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payment_intent_id` | `string` | yes |  | Payment Intent Id |

### WebSignupPaymentIntent

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `plan_id` | `string` | yes |  | Plan Id |
| `promo_code` | `string`? | no |  | Promo Code |
| `auto_renew` | `boolean` | no | `False` | Auto Renew |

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
