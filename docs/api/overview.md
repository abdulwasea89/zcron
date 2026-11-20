# API overview

Conventions shared by every endpoint. The per-endpoint details are in the
[API reference](reference/README.md), which is generated from the code.

- Base URL: `https://<host>/api/v1` (configured by `api_v1_prefix` in
  `backend/app/core/config.py`).
- Content type: `application/json`, except file uploads (`multipart/form-data`).
- Interactive docs: `/docs` and `/openapi.json` when `APP_ENV` is not
  `production`. Production serves neither.

## Authentication

Sign in with one of the routes in the [auth module](reference/auth.md). A
successful sign-in returns an access token and a refresh token.

| Token | Lifetime | Source |
| --- | --- | --- |
| Access token (JWT) | 15 minutes | `access_token_expire_minutes` |
| Refresh token | 7 days, longer with `remember` | `refresh_token_expire_days` |

Send the access token on every authenticated request:

```http
Authorization: Bearer <access_token>
X-Organization-Id: <organization_id>
```

If the account has multi-factor authentication enabled, sign-in returns `200` with
`requires_mfa: true` and empty tokens. Repeat the call with `mfa_code`.

When the access token expires, call `POST /api/v1/auth/refresh` with the
refresh token. If the session was revoked, the call returns `401`.

Each endpoint page states which of three modes applies:

| Mode shown in the reference | Meaning |
| --- | --- |
| Bearer JWT + `X-Organization-Id` (tenant-scoped) | A signed-in user acting inside one organization. |
| Bearer JWT (not scoped to an organization) | A signed-in user, before choosing an organization. |
| No access token required | Sign-in, signup steps, public forms and the industry catalog. |

Webhook routes are public but verify the provider's signature or secret token.

### Roles and capabilities

Tenant-scoped endpoints list a **Required capability** (for example
`run_payroll`) or **Allowed roles**. The capability matrix lives in
`backend/app/core/permissions.py`, and the role is read from the member's
current row, so a role change applies before the access token expires.

## Tenancy

Every tenant-scoped request must carry `X-Organization-Id`. The server rejects
the request with `403 Organization mismatch` when the header differs from the
`org_id` inside the token, and with `403 No access to organization` when the
user is not a member or is banned.

Row-level security on PostgreSQL is a second line of defense. It does not
replace the header check. See [security model](../architecture/security-model.md).

## Idempotency

Endpoints that change money or create records accept an `Idempotency-Key`
header. Generate one UUID per user action and reuse it when you retry. The
header is listed under **Parameters** on each endpoint that supports it.

| Situation | Response |
| --- | --- |
| First request with a key | Processed, and the result is stored. |
| Retry after success | The stored response is returned. |
| Retry while the first is running | `409 Request already in progress`. |
| Same key, different body | `422 Idempotency key reused with a different request body`. |
| Key missing on an endpoint that requires it | `400 Idempotency-Key header is required`. |
| Key longer than 512 characters | `400`. |

Implementation: `backend/app/services/idempotency_service.py`. See
[ADR 003](../adr/003-idempotency.md).

## Errors

Errors use the FastAPI shape. A handled error has a string `detail`:

```json
{ "detail": "Organization mismatch" }
```

A request body that fails validation returns `422` with a list in `detail`:

```json
{ "detail": [{ "loc": ["body", "email"], "msg": "Field required", "type": "missing" }] }
```

An unexpected failure returns `500 {"detail": "Internal server error"}` and the
traceback goes to the server log only.

| Status | Typical cause |
| --- | --- |
| `400` | Bad input that passed schema validation, or a missing idempotency key. |
| `401` | Missing, invalid or expired token, or a revoked session. Sign-in failures use one vague message on purpose. |
| `403` | Organization mismatch, missing capability, banned user, setup or MFA not completed, or a read-only organization. |
| `404` | The record does not exist in your organization. |
| `409` | A conflicting state, or an idempotent request still in progress. |
| `422` | Schema validation failed, or a reused idempotency key. |
| `423` | The account is temporarily locked after failed sign-ins. |
| `429` | Too many sign-in attempts. |
| `503` | Rate limiting is unavailable in production. |

## Pagination and filtering

There is no global pagination convention. Each list endpoint declares its own
parameters (for example `limit` and `cursor` on timelines). Check the
**Parameters** table of the endpoint.

## Realtime

Connect a WebSocket to `/api/v1/ws`. The handshake is:

1. Open the socket. The server accepts it.
2. Within 5 seconds, send the access token as the first text message. A token
   over 4096 characters, or a failed check, closes the socket with code `1008`.
3. The server replies `{"type": "connected", "organization_id": "..."}`.
4. Send the text `ping` at least every 25 seconds. The server answers
   `{"type": "pong"}` and re-checks the session about every 25 seconds. A
   revoked session closes the socket with `1008`.

Events are JSON objects with a `type` and a small payload of identifiers.
Clients use them as a signal to refetch, not as the source of data.

| Event type | Emitted from |
| --- | --- |
| `attendance.checked_in` | `backend/app/realtime/events.py:42` |
| `class.changed` | `backend/app/realtime/events.py:22` |
| `gym_status.changed` | `backend/app/realtime/events.py:26` |
| `inbox.changed` | `backend/app/realtime/events.py:46` |
| `lead.changed` | `backend/app/api/v1/routes/leads.py:287` |
| `membership.changed` | `backend/app/realtime/events.py:62` |
| `notification.created` | `backend/app/realtime/events.py:66` (delivered to one user) |
| `payment.recorded` | `backend/app/realtime/events.py:34` |
| `plan.changed` | `backend/app/realtime/events.py:18` |
| `receipt.processed` | `backend/app/realtime/events.py:30` |
| `saas.payment_failed` | `backend/app/services/saas_billing_service.py:245` |
| `saas.status_changed` | `backend/app/services/saas_billing_service.py:326` |
| `sessions.changed` | `backend/app/realtime/events.py:54` |
| `shift.check_in` | `backend/app/realtime/events.py:38` |
| `shift.check_out` | `backend/app/services/staff_service.py:299` |
| `task.changed` | `backend/app/realtime/events.py:58` |
| `visitor.changed` | `backend/app/realtime/events.py:50` |

Known gap: the mobile app subscribes to `attendance.recorded` and
`invoice.sent`, which the backend does not emit. Screens that depend on those
two types do not live-update. The backend event for a check-in is
`attendance.checked_in`.

Implementation: `backend/app/api/v1/routes/ws.py` and
`backend/app/realtime/manager.py`. See [ADR 008](../adr/008-websocket-sync.md).

## Health checks

| Path | Use |
| --- | --- |
| `GET /health` | Liveness. Does not touch the database. |
| `GET /health/ready` | Readiness and warm-up. Runs `SELECT 1`. See [slow first request](../runbook/slow-first-request.md). |

## Regenerating the reference

```bash
cd backend
.venv/bin/python scripts/generate_api_docs.py
```

Commit the result. A diff after regenerating means an endpoint, parameter or
schema changed.
