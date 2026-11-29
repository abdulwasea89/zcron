# Backend deployment configuration

## Live addresses

| Address | Vercel project | What it serves |
| --- | --- | --- |
| `https://zcron.online` (`www` redirects here) | `acron-web` (`frontend/`) | Public website |
| `https://app.zcron.online` | `acron-web` (`frontend/`) | Signed-in app; the address used in emails |
| `https://api.zcron.online` | `acron` (`backend/`) | API and payment webhooks |

Set `APP_HOST=app.zcron.online`, `NEXT_PUBLIC_SITE_URL=https://zcron.online` and
`NEXT_PUBLIC_APP_URL=https://app.zcron.online` on `acron-web`: sign-in, sign-up and dashboard
pages opened on the website then move to the app address (`frontend/lib/hosts.ts`).

To add another subdomain: add it to a Vercel project (Settings → Domains), then
create the DNS record Vercel shows (usually a CNAME) in Cloudflare.

DNS is managed in Cloudflare. Database: Neon Postgres. Redis: Upstash. Email: Resend
(`zcron.online`). `deploy/vercel-env.sh` uploads backend settings and redeploys.

There are two supported ways to run Acron in production:

- **Single server with Docker Compose** (API, workers, Postgres, Redis, web app and
  nginx with HTTPS on one host): see [deploy/README.md](../deploy/README.md).
- **Managed hosting** (backend on Vercel, Postgres on Neon, a managed Redis): this page.

The variables below apply to both; the Docker setup generates the secrets for you.

The backend uses FastAPI, PostgreSQL and Redis. Apply the Alembic migrations before serving traffic, and run the Celery worker and scheduler separately from the request-serving API. Do not deploy local SQLite files or `.env` files.

Set these backend variables as secrets in the target Vercel environment:

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | `production` for production deployments. |
| `USE_CLOUD_DB` | `yes`. |
| `CLOUD_DATABASE_URL` | Neon PostgreSQL connection string; keep its password private. |
| `REDIS_URL` | Private Redis connection URL for the API and Celery. |
| `SECRET_KEY` | A random secret of at least 32 characters; keep it stable. |
| `MFA_ENCRYPTION_KEY` | Stable Fernet key used to encrypt MFA secrets. Existing secrets require the original encryption key. |
| `PAYROLL_ENCRYPTION_KEY` | Stable Fernet key for payroll bank details. |
| `INBOX_ENCRYPTION_KEY` | Stable Fernet key for inbox provider credentials. |
| `FRONTEND_URL` | Public frontend URL used in email links. |
| `INBOX_PUBLIC_WEBHOOK_BASE_URL` | Public API origin used for inbox provider callbacks. |

Optional error tracking: set `SENTRY_DSN` for the API and workers (and `SENTRY_DSN` plus `NEXT_PUBLIC_SENTRY_DSN` for the web app). Reports never include request bodies, headers, cookies, query strings or IP addresses; see `backend/app/core/observability.py` and `frontend/lib/sentry-privacy.ts`.

Configure Stripe keys and both webhook signing secrets when using payments, an email provider and verified sender for email, and `GROQ_API_KEY` for live assistant responses. See `backend/.env.example` for the exact optional variable names. These are server secrets; do not put them in mobile public environment variables or Git.

Set the mobile build variable `EXPO_PUBLIC_API_URL` to the public API origin. The frontend server uses `BACKEND_URL`. Test authentication, database access, email, payments and webhooks, scheduled jobs and realtime connections separately; `/health` alone does not check these dependencies.
