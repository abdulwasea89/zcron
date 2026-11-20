# Slow sign-in and first request after idle

Use this runbook when sign-in or the first screen after opening the app takes
many seconds, but later requests are fast.

## Symptom

- Sign-in and the first data load take 20–30 seconds.
- The same actions a minute later take about a second.
- Local development (`localhost:8000`) is fast.

## Cause

The mobile app talks to the hosted API (`EXPO_PUBLIC_API_URL`), not to your
local backend. A request after an idle period pays for three separate costs:

| Cost | Typical size | Where it comes from |
| --- | --- | --- |
| Function cold start | 6–9 s | Vercel boots Python and imports the app. FastAPI compiles the dependency graph and response models of all 429 routes at import time. |
| Database wake-up | 2–6 s | The Neon compute scales to zero when idle. The first connection wakes it. |
| Network distance | about 0.5 s per request | The function runs in `iad1` (Virginia), next to Neon. Clients in Asia reach it through the nearest edge, so every request crosses an ocean. |

Nothing limited how long these waits could last. The database connect timeout
was 60 seconds, Redis had no timeout, and the app had no request timeout.

Database statement counts are not the cause. A request runs 5–11 statements,
and each costs about 2 ms when the function and database share a region.

## How to confirm

1. Check where the function runs. The second region in the `x-vercel-id`
   header is the function region:

   ```bash
   curl -sI https://<your-api>/health | grep -i x-vercel-id
   # x-vercel-id: bom1::iad1::...   (edge::function)
   ```

2. Time the first request, then the next ones:

   ```bash
   for i in 1 2 3; do
     curl -s -o /dev/null -w "%{time_starttransfer}s\n" https://<your-api>/health/ready
   done
   ```

   If the first call is several seconds slower than the rest, the cause is
   cold start or database wake-up.

## What the code does about it

### Warm-up endpoint

`GET /health/ready` (`backend/app/main.py`) runs `SELECT 1` and returns
`{"status": "ok"}`. It needs no authentication and reads no tenant data. Calling
it boots the function and wakes Neon.

### Client pre-warm

`warmBackend()` (`mobileapp/src/lib/api.ts`) calls `/health/ready` when the app
starts (`mobileapp/src/app/_layout.tsx`). The cold start then overlaps with the
time the user spends on the splash and login screens. Failures are ignored,
because the call is only an optimization.

### Bounded waits

- `backend/app/db/session.py`: the asyncpg connect timeout is 15 s instead of
  60 s, so an unreachable database fails fast.
- `backend/app/core/rate_limit.py` and `backend/app/realtime/manager.py`: Redis
  connects with a 2 s timeout. The rate limiter also uses a 2 s socket timeout.
  The realtime manager does not, because its subscription blocks while idle.
- `mobileapp/src/lib/api.ts`: every request times out after 30 s with the
  message "The server is taking too long to respond." A timeout is not retried,
  because retrying queues a second slow request behind the first. Dropped
  connections are still retried twice.

### One copy of each route

`backend/app/api/v1/router.py` collects the domain routers and
`register_v1(app, prefix)` mounts each one directly on the app. Nesting them in
an intermediate `APIRouter` made FastAPI rebuild every route twice. The route
table is unchanged, and the app builds in about 6.6 s instead of 8.2 s.

## What remains

Cold start is still 6–7 s, because route compilation is inherent to FastAPI.
Remove it with one of these:

- Turn off scale-to-zero on the Neon compute (paid plans).
- Enable Vercel Fluid compute, or keep the function warm with a scheduled ping
  to `/health/ready`.
- Place the function and database in a region close to your users. This moves
  the database, so plan it as a migration.

## Verify after a change

```bash
cd backend
.venv/bin/python -m pytest -q            # full suite
.venv/bin/python -m pytest -q tests/unit/test_health_ready.py

cd ../mobileapp
npx tsc --noEmit
```

To confirm the route table did not change, list `app.routes` before and after
and compare. The only expected difference is `/health/ready`.

## Related

- [Backend deployment](../backend-vercel-deployment.md)
