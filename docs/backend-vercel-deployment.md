# Backend deployment configuration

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

Configure Stripe keys and both webhook signing secrets when using payments, an email provider and verified sender for email, and `GROQ_API_KEY` for live assistant responses. See `backend/.env.example` for the exact optional variable names. These are server secrets; do not put them in mobile public environment variables or Git.

Set the mobile build variable `EXPO_PUBLIC_API_URL` to the public API origin. The frontend server uses `BACKEND_URL`. Test authentication, database access, email, payments and webhooks, scheduled jobs and realtime connections separately; `/health` alone does not check these dependencies.
