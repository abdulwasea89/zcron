# Health API

> Generated from `backend/app/main.py`. Do not edit by hand — run `backend/scripts/generate_api_docs.py`.

2 endpoints. See the [API overview](../overview.md) for authentication, tenancy, idempotency and error conventions.

| Method | Path | Summary |
| --- | --- | --- |
| GET | `/health` | Health |
| GET | `/health/ready` | Health Ready |

---

## GET `/health`

**Health**

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/main.py:167` |
| Operation ID | `health_health_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | map<string, `string`> |

## GET `/health/ready`

**Health Ready**

Warm-up probe: boots the function and wakes the database.

Serverless cold starts and a sleeping Neon compute cost many seconds on
the first real request. Clients call this at launch, while the user is
still typing, so sign-in finds both already warm. No tenant data is read.

| | |
| --- | --- |
| Authentication | No access token required |
| Handler | `backend/app/main.py:172` |
| Operation ID | `health_ready_health_ready_get` |

**Responses**

| Status | Description | Body |
| --- | --- | --- |
| `200` | Successful Response | map<string, `string`> |
