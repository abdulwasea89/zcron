# Environment variables

Keep secrets in local environment files or your deployment's secret manager; never commit them. [`backend/.env.example`](../../backend/.env.example) and [`frontend/.env.local.example`](../../frontend/.env.local.example) are the authoritative templates. Example values are placeholders and must be reviewed before use.

## Backend

| Variable | Purpose |
| --- | --- |
| `APP_ENV` | Application environment. Production enables stricter secret requirements and disables public OpenAPI docs. |
| `SECRET_KEY` | Signing secret; production requires a stable secret of at least 32 characters. |
| `MFA_ENCRYPTION_KEY`, `PAYROLL_ENCRYPTION_KEY` | Stable Fernet keys required in production for encrypted MFA and payroll data. |
| `USE_CLOUD_DB`, `CLOUD_DATABASE_URL` | Enable and connect to PostgreSQL. The default local database is SQLite. |
| `LOCAL_DATABASE_URL` | Local SQLite database URL. |
| `REDIS_URL` | Redis connection used for worker and realtime-related services. |
| `STRIPE_SECRET_KEY`, `STRIPE_PUBLISHABLE_KEY` | Stripe platform credentials. |
| `STRIPE_WEBHOOK_SECRET`, `STRIPE_CONNECT_WEBHOOK_SECRET`, `STRIPE_CONNECT_CLIENT_ID` | Payment webhooks and Connect configuration. |
| `FRONTEND_URL` | Web origin used in generated links. |
| `INBOX_ENCRYPTION_KEY`, `INBOX_PUBLIC_WEBHOOK_BASE_URL` | Inbox credential encryption and provider callback origin. |
| `RESEND_API_KEY`, `SMTP_HOST` and related SMTP settings | Email provider configuration. |
| `GROQ_API_KEY`, `ASSISTANT_MODEL` | Assistant model provider configuration. |

The backend example contains intentionally incomplete values: review Stripe, Redis and SMTP placeholders rather than assuming they are functional credentials. Apply migrations and validate each integration before serving production traffic. See [backend deployment](../backend-vercel-deployment.md).

## Web

`frontend/.env.local.example` defines `BACKEND_URL`, `NEXT_PUBLIC_BACKEND_URL`, `COOKIE_SECURE` and optional public site settings. Set `COOKIE_SECURE=1` for HTTPS deployments.

## Mobile

`EXPO_PUBLIC_API_URL` is the API origin without `/api/v1`; the client appends the API prefix. Values prefixed `EXPO_PUBLIC_` are embedded in the client and must not contain secrets. EAS preview builds set `EXPO_PUBLIC_STRIPE_DEMO=true`; the production profile sets it to `false`.
