# Payroll API

> Generated from `backend/app/api/v1/routes/payroll.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

18 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/api/v1/payroll/me` | My Pay Statements |
| POST | `/api/v1/payroll/runs` | Create Run |
| GET | `/api/v1/payroll/runs` | List Runs |
| PATCH | `/api/v1/payroll/runs/{run_id}/entries/{entry_id}` | Adjust Entry |
| POST | `/api/v1/payroll/runs/{run_id}/lock` | Lock Run |
| POST | `/api/v1/payroll/runs/{run_id}/finalize` | Finalize Run |
| POST | `/api/v1/payroll/runs/{run_id}/pay` | Pay Run |
| POST | `/api/v1/payroll/runs/{run_id}/entries/{entry_id}/reconcile` | Reconcile Payout |
| GET | `/api/v1/payroll/me/{run_id}/stub` | My Pay Stub |
| GET | `/api/v1/payroll/runs/{run_id}/entries/{entry_id}/stub` | Staff Pay Stub |
| GET | `/api/v1/payroll/runs/{run_id}/bank-transfers.csv` | Bank Transfer File |
| GET | `/api/v1/payroll/bank-accounts` | List Bank Accounts |
| PUT | `/api/v1/payroll/bank-accounts/{staff_member_id}` | Set Bank Account |
| DELETE | `/api/v1/payroll/bank-accounts/{staff_member_id}` | Delete Bank Account |
| POST | `/api/v1/payroll/advances` | Request Advance |
| GET | `/api/v1/payroll/advances/me` | My Advances |
| GET | `/api/v1/payroll/advances` | List Advances |
| POST | `/api/v1/payroll/advances/{advance_id}/decide` | Decide Advance |

---

## GET `/api/v1/payroll/me`

**My Pay Statements**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/payroll.py:39` |
| Operation ID | `my_pay_statements_api_v1_payroll_me_get` |

**Calls into**

- `backend/app/schemas/payroll.py:61` — `MyPayStatementOut`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`MyPayStatementOut`](#mypaystatementout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/payroll/runs`

**Create Run**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:95` |
| Operation ID | `create_run_api_v1_payroll_runs_post` |

**Calls into**

- `backend/app/services/payroll_service.py:52` — `create_draft`

**Request body** (`application/json`): [`PayrollRunCreate`](#payrollruncreate)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`PayrollRunOut`](#payrollrunout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `422` | period_end before period_start. |

## GET `/api/v1/payroll/runs`

**List Runs**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Handler | `backend/app/api/v1/routes/payroll.py:105` |
| Operation ID | `list_runs_api_v1_payroll_runs_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/payroll_service.py:78` — `list_runs`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PayrollRunOut`](#payrollrunout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## PATCH `/api/v1/payroll/runs/{run_id}/entries/{entry_id}`

**Adjust Entry**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:120` |
| Operation ID | `adjust_entry_api_v1_payroll_runs__run_id__entries__entry_id__patch` |

**Calls into**

- `backend/app/services/payroll_service.py:102` — `adjust_entry`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |
| `entry_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`EntryAdjust`](#entryadjust)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PayrollEntryOut`](#payrollentryout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Entry not found.; Payroll run not found. |
| `409` | Payroll is locked; cannot edit. |
| `422` | A note is required for manual changes. |

## POST `/api/v1/payroll/runs/{run_id}/lock`

**Lock Run**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:133` |
| Operation ID | `lock_run_api_v1_payroll_runs__run_id__lock_post` |

**Calls into**

- `backend/app/services/payroll_service.py:134` — `lock`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PayrollRunOut`](#payrollrunout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Payroll run not found. |
| `409` | Only a draft can be locked. |

## POST `/api/v1/payroll/runs/{run_id}/finalize`

**Finalize Run**

Lock if needed, generate pay stubs, email trainers, mark finalized. _(from `payroll_service.finalize`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:143` |
| Operation ID | `finalize_run_api_v1_payroll_runs__run_id__finalize_post` |

**Calls into**

- `backend/app/services/payroll_service.py:146` — `finalize`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PayrollRunOut`](#payrollrunout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Payroll run not found. |
| `409` | Payroll already finalized. |

## POST `/api/v1/payroll/runs/{run_id}/pay`

**Pay Run**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:153` |
| Operation ID | `pay_run_api_v1_payroll_runs__run_id__pay_post` |

**Calls into**

- `backend/app/services/payroll_service.py:192` — `mark_paid`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PayrollRunOut`](#payrollrunout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `409` | Record and reconcile each staff payout before the run can be marked paid. |

## POST `/api/v1/payroll/runs/{run_id}/entries/{entry_id}/reconcile`

**Reconcile Payout**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:163` |
| Operation ID | `reconcile_payout_api_v1_payroll_runs__run_id__entries__entry_id__reconcile_post` |

**Calls into**

- `backend/app/services/payroll_service.py:196` — `reconcile_entry`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |
| `entry_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`PayoutReconcile`](#payoutreconcile)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`PayrollRunOut`](#payrollrunout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Payroll entry not found.; Payroll run not found. |
| `409` | Finalize payroll before reconciling payouts.; Payout amount must match net pay (…).; Payroll run has no staff payouts to reconcile.; This staff payout has already been reconciled. |

## GET `/api/v1/payroll/me/{run_id}/stub`

**My Pay Stub**

Render the stub for one finalized entry. Returns (pdf_bytes, filename). _(from `payroll_service.pay_stub`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/payroll.py:194` |
| Operation ID | `my_pay_stub_api_v1_payroll_me__run_id__stub_get` |

**Calls into**

- `backend/app/services/payroll_service.py:371` — `pay_stub`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |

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
| `404` | Pay stub not found.; Payroll entry not found. |
| `409` | Pay stubs are available after payroll is finalized. |

## GET `/api/v1/payroll/runs/{run_id}/entries/{entry_id}/stub`

**Staff Pay Stub**

Render the stub for one finalized entry. Returns (pdf_bytes, filename). _(from `payroll_service.pay_stub`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Handler | `backend/app/api/v1/routes/payroll.py:214` |
| Operation ID | `staff_pay_stub_api_v1_payroll_runs__run_id__entries__entry_id__stub_get` |

**Calls into**

- `backend/app/services/audit_service.py:47` — `record_audit`
- `backend/app/services/payroll_service.py:371` — `pay_stub`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |
| `entry_id` | path | `string` | yes |  |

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
| `404` | Payroll entry not found. |
| `409` | Pay stubs are available after payroll is finalized. |

## GET `/api/v1/payroll/runs/{run_id}/bank-transfers.csv`

**Bank Transfer File**

Unpaid bank-transfer payouts of a finalized run, for the bank's bulk upload. _(from `payroll_service.bank_export_rows`)_

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Handler | `backend/app/api/v1/routes/payroll.py:240` |
| Operation ID | `bank_transfer_file_api_v1_payroll_runs__run_id__bank_transfers_csv_get` |

**Calls into**

- `backend/app/services/payroll_service.py:464` — `bank_export_rows`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `run_id` | path | `string` | yes |  |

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
| `404` | Payroll run not found. |
| `409` | Export the bank file after finalizing and before all payouts are recorded. |

## GET `/api/v1/payroll/bank-accounts`

**List Bank Accounts**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Handler | `backend/app/api/v1/routes/payroll.py:262` |
| Operation ID | `list_bank_accounts_api_v1_payroll_bank_accounts_get` |

**Calls into**

- `backend/app/services/payroll_service.py:417` — `list_bank_accounts`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`StaffBankAccountOut`](#staffbankaccountout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## PUT `/api/v1/payroll/bank-accounts/{staff_member_id}`

**Set Bank Account**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:270` |
| Operation ID | `set_bank_account_api_v1_payroll_bank_accounts__staff_member_id__put` |

**Calls into**

- `backend/app/services/payroll_service.py:422` — `set_bank_account`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `staff_member_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`StaffBankAccountIn`](#staffbankaccountin)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`StaffBankAccountOut`](#staffbankaccountout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Staff member not found. |

## DELETE `/api/v1/payroll/bank-accounts/{staff_member_id}`

**Delete Bank Account**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:283` |
| Operation ID | `delete_bank_account_api_v1_payroll_bank_accounts__staff_member_id__delete` |

**Calls into**

- `backend/app/schemas/common.py:8` — `Message`
- `backend/app/services/payroll_service.py:448` — `delete_bank_account`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `staff_member_id` | path | `string` | yes |  |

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
| `404` | No bank account on file. |

## POST `/api/v1/payroll/advances`

**Request Advance**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:305` |
| Operation ID | `request_advance_api_v1_payroll_advances_post` |

**Calls into**

- `backend/app/services/idempotency_service.py:116` — `complete`
- `backend/app/services/idempotency_service.py:40` — `claim`
- `backend/app/services/payroll_service.py:243` — `request_advance`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `Idempotency-Key` | header | `string` | no |  |

**Request body** (`application/json`): [`AdvanceRequest`](#advancerequest)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `201` | Successful Response | [`AdvanceOut`](#advanceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `400` | Idempotency-Key header is required.; Idempotency-Key must be 512 characters or fewer. |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; Only active staff can request a pay advance.; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Membership not found. |
| `409` | Request already in progress. Retry shortly.; Request is being claimed. Retry shortly.; Request status is unavailable. Retry shortly.; You already have an advance request waiting for review. |
| `422` | Amount and repayment must be positive.; Idempotency key reused with a different request body.; Repayment per pay period cannot exceed the advance. |

## GET `/api/v1/payroll/advances/me`

**My Advances**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `check_in_shift` |
| Handler | `backend/app/api/v1/routes/payroll.py:323` |
| Operation ID | `my_advances_api_v1_payroll_advances_me_get` |

**Calls into**

- `backend/app/services/payroll_service.py:344` — `list_my_advances`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AdvanceOut`](#advanceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## GET `/api/v1/payroll/advances`

**List Advances**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Handler | `backend/app/api/v1/routes/payroll.py:331` |
| Operation ID | `list_advances_api_v1_payroll_advances_get` |

**Calls into**

- `backend/app/services/payroll_service.py:333` — `list_advances`
- `backend/app/services/payroll_service.py:355` — `staff_names`

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AdvanceOut`](#advanceout)[] |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; This action is not permitted for your role. |

## POST `/api/v1/payroll/advances/{advance_id}/decide`

**Decide Advance**

| | |
| --- | --- |
| Authentication | Bearer JWT + `X-Organization-Id` (tenant-scoped) |
| Required capability | `run_payroll` |
| Organization state | Must be writable (not read-only, suspended or cancelled) |
| Handler | `backend/app/api/v1/routes/payroll.py:341` |
| Operation ID | `decide_advance_api_v1_payroll_advances__advance_id__decide_post` |

**Calls into**

- `backend/app/services/payroll_service.py:294` — `decide_advance`
- `backend/app/services/payroll_service.py:355` — `staff_names`

**Parameters**

| Name | In | Type | Required | Description |
| --- | --- | --- | --- | --- |
| `advance_id` | path | `string` | yes |  |

**Request body** (`application/json`): [`AdvanceDecision`](#advancedecision)

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | [`AdvanceOut`](#advanceout) |
| `422` | Validation Error | [`HTTPValidationError`](#httpvalidationerror) |

**Errors** (body: `{"detail": "…"}`)

| Status | When |
| --- | --- |
| `401` | Missing, invalid or expired access token, or the session was revoked |
| `403` | No access to organization; The gym's subscription is past due; the account is read-only.; This action is not permitted for your role. |
| `404` | Advance not found. |
| `409` | Advance already decided. |
| `422` | Repayment per pay period cannot exceed the advance. |

---

## Schemas

### AdvanceDecision

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `approve` | `boolean` | yes |  | Approve |
| `repayment_per_period` | `number` \| `string`? | no |  | Repayment Per Period |

### AdvanceOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `staff_member_id` | `string` | yes |  | Staff Member Id |
| `staff_name` | `string`? | no |  | Staff Name |
| `amount` | `number` | yes |  | Amount |
| `status` | `string` | yes |  | Status |
| `repayment_per_period` | `number` | yes |  | Repayment Per Period |
| `repaid_amount` | `number` | yes |  | Repaid Amount |
| `remaining` | `number` | yes |  | Remaining |
| `reason` | `string`? | no |  | Reason |
| `requested_at` | `string` (date-time) | yes |  | Requested At |

### AdvanceRequest

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `amount` | `number` \| `string` | yes |  | Amount |
| `repayment_per_period` | `number` \| `string` | yes |  | Repayment Per Period |
| `reason` | `string`? | no |  | Reason |

### EntryAdjust

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `bonus` | `number` \| `string`? | no |  | Bonus |
| `deductions` | `number` \| `string`? | no |  | Deductions |
| `payout_method` | [`PayoutMethod`](#payoutmethod)? | no |  |  |
| `note` | `string` | yes |  | Note |

### HTTPValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `detail` | [`ValidationError`](#validationerror)[] | no |  | Detail |

### Message

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `message` | `string` | yes |  | Message |

### MyPayStatementOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payroll_run_id` | `string` | yes |  | Payroll Run Id |
| `period_start` | `string` (date) | yes |  | Period Start |
| `period_end` | `string` (date) | yes |  | Period End |
| `run_status` | `string` | yes |  | Run Status |
| `paid_at` | `string` (date-time)? | yes |  | Paid At |
| `fixed` | `number`? | yes |  | Fixed |
| `hourly_amount` | `number`? | yes |  | Hourly Amount |
| `hours_worked` | `number` | yes |  | Hours Worked |
| `class_amount` | `number`? | yes |  | Class Amount |
| `classes_taught` | `integer` | yes |  | Classes Taught |
| `commission_amount` | `number`? | yes |  | Commission Amount |
| `bonus` | `number`? | yes |  | Bonus |
| `deductions` | `number`? | yes |  | Deductions |
| `advance_repayment` | `number`? | yes |  | Advance Repayment |
| `net` | `number`? | yes |  | Net |
| `payout_method` | `string` | yes |  | Payout Method |
| `entry_paid_at` | `string` (date-time)? | no |  | Entry Paid At |
| `payout_reference` | `string`? | no |  | Payout Reference |
| `paid_amount` | `number`? | no |  | Paid Amount |

### PayoutReconcile

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `payout_reference` | `string` | yes |  | Payout Reference |
| `paid_amount` | `number` \| `string` | yes |  | Paid Amount |

### PayrollEntryOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `staff_member_id` | `string` | yes |  | Staff Member Id |
| `fixed` | `number`? | yes |  | Fixed |
| `hourly_amount` | `number`? | yes |  | Hourly Amount |
| `hours_worked` | `number` | yes |  | Hours Worked |
| `class_amount` | `number`? | yes |  | Class Amount |
| `classes_taught` | `integer` | yes |  | Classes Taught |
| `commission_amount` | `number`? | yes |  | Commission Amount |
| `bonus` | `number`? | yes |  | Bonus |
| `deductions` | `number`? | yes |  | Deductions |
| `advance_repayment` | `number`? | yes |  | Advance Repayment |
| `net` | `number`? | yes |  | Net |
| `payout_method` | `string` | yes |  | Payout Method |
| `paid_at` | `string` (date-time)? | no |  | Paid At |
| `payout_reference` | `string`? | no |  | Payout Reference |
| `paid_amount` | `number`? | no |  | Paid Amount |
| `pay_stub_url` | `string`? | yes |  | Pay Stub Url |
| `notes` | `string`? | yes |  | Notes |

### PayrollRunCreate

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `period_start` | `string` (date) | yes |  | Period Start |
| `period_end` | `string` (date) | yes |  | Period End |

### PayrollRunOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `id` | `string` | yes |  | Id |
| `period_start` | `string` (date) | yes |  | Period Start |
| `period_end` | `string` (date) | yes |  | Period End |
| `status` | `string` | yes |  | Status |
| `total_gross` | `number` | yes |  | Total Gross |
| `total_deductions` | `number` | yes |  | Total Deductions |
| `total_net` | `number` | yes |  | Total Net |
| `entries` | [`PayrollEntryOut`](#payrollentryout)[] | no | `[]` | Entries |

### StaffBankAccountIn

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `account_holder` | `string` | yes |  | Account Holder |
| `bank_name` | `string` | yes |  | Bank Name |
| `account_number` | `string` | yes |  | Account Number |
| `routing_code` | `string`? | no |  | Routing Code |

### StaffBankAccountOut

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `staff_member_id` | `string` | yes |  | Staff Member Id |
| `account_holder` | `string` | yes |  | Account Holder |
| `bank_name` | `string` | yes |  | Bank Name |
| `account_last4` | `string` | yes |  | Account Last4 |
| `updated_at` | `string` (date-time) | yes |  | Updated At |

### PayoutMethod

Allowed values: `bank_transfer`, `cash`, `mobile_wallet`

### ValidationError

| Field | Type | Required | Default | Description |
| --- | --- | --- | --- | --- |
| `loc` | `string` \| `integer`[] | yes |  | Location |
| `msg` | `string` | yes |  | Message |
| `type` | `string` | yes |  | Error Type |
| `input` | any | no |  | Input |
| `ctx` | object | no |  | Context |
