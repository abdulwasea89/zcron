# Environment Variables

## Backend (.env)
| Variable | Description | Default |
|----------|-------------|---------|
| DATABASE_URL | PostgreSQL connection string | postgresql+asyncpg://localhost/gym_ops |
| REDIS_URL | Redis connection string | redis://localhost:6379 |
| SECRET_KEY | JWT signing secret | (required) |
| INBOX_ENCRYPTION_KEY | Fernet key that encrypts saved inbox provider tokens | (required to connect inbox channels) |
| INBOX_PUBLIC_WEBHOOK_BASE_URL | Public HTTPS origin of the API that providers call, such as https://api.example.com | (required for inbound channels) |
| INBOX_META_GRAPH_VERSION | Meta Graph API version for Instagram and Messenger | v25.0 |
| PAYROLL_ENCRYPTION_KEY | Fernet key that encrypts staff bank account numbers for payroll bank files | (required in production; derived from SECRET_KEY in development) |
| STRIPE_SECRET_KEY | Platform Stripe secret key | (required) |
| STRIPE_WEBHOOK_SECRET | Platform webhook signing secret | (required) |
| STRIPE_CONNECT_CLIENT_ID | Stripe Connect OAuth client ID | (required) |
| SENTRY_DSN | Error tracking | None |
| RESEND_API_KEY | Email delivery | None |
| APP_NAME | Application name | Acron |
| CORS_ORIGINS | Allowed CORS origins | http://localhost:3000 |

## Frontend (.env.local)
| Variable | Description | Default |
|----------|-------------|---------|
| NEXT_PUBLIC_API_URL | Backend API URL | http://localhost:8000 |
| NEXT_PUBLIC_WS_URL | WebSocket URL | ws://localhost:8000/ws |
| NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY | Platform Stripe publishable key | (required) |
| NEXT_PUBLIC_SUPPORT_EMAIL | Support address on the public site, contact page, and footer | (empty: link hidden) |
| NEXT_PUBLIC_LEGAL_ENTITY | Legal company name used in the privacy policy and terms | Zcron |
