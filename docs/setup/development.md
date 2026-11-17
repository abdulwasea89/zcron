# Development setup

## Requirements

- Python 3.12+ and [`uv`](https://docs.astral.sh/uv/) for the backend.
- Node.js and npm for the web and mobile apps; the mobile app specifies Node 24 in `.nvmrc`.
- Redis for background workers and other Redis-backed behavior. PostgreSQL is needed when using the cloud database configuration.

The checked-in root `docker-compose.yml` is empty; it does not start development services.

## Start the applications

Run each application in its own terminal:

```bash
# API: defaults to local SQLite
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

```bash
# Web portal
cd frontend
cp .env.local.example .env.local
npm ci
npm run dev
```

```bash
# Mobile app
cd mobileapp
npm ci
npx expo start
```

The API is at `http://localhost:8000`, and development OpenAPI docs are at `/docs`. The web portal is at `http://localhost:3000`. Set `EXPO_PUBLIC_API_URL` to an API origin reachable by the mobile device. See the [backend](../../backend/README.md), [web](../../frontend/README.md), and [mobile](../../mobileapp/README.md) READMEs for details.

## Useful checks

```bash
cd backend && uv run pytest
cd frontend && npm run build
cd mobileapp && npx tsc --noEmit
```

Run these commands from the repository root in separate shells. Some tests and features require configured external services; the default test fixtures stub email and Stripe.

For production settings and the worker/scheduler distinction, see [backend deployment](../backend-vercel-deployment.md).
