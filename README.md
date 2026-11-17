# Acron

**A connected workspace for running a gym and supporting its members.**

Acron brings membership management, front-desk operations, payments, staff workflows and member engagement together in a multi-tenant platform. Gym teams work in a web portal; members, trainers and staff use an Expo mobile app; a shared FastAPI backend handles the business logic and integrations.

## What it covers

- **Memberships:** enrollment and invitations, plans, member profiles, renewals and membership changes.
- **Daily operations:** attendance, classes, visitor management, cash logging and payment-proof review.
- **Finance and staff:** gym payments, platform subscriptions, expenses, payroll workflows and reporting.
- **Engagement:** campaigns, onboarding, retention, notifications and an organization-aware assistant.
- **Multiple organizations:** organization-scoped access and roles for owners, managers, trainers, front-desk staff and members.

The repository contains active development and historical planning documents. An implemented workflow is not a guarantee that every external integration has been configured or verified in a particular deployment.

## Repository

| Directory | Purpose |
| --- | --- |
| [`backend/`](backend/README.md) | FastAPI API, domain services, database migrations, workers and tests |
| [`frontend/`](frontend/README.md) | Next.js web portal and public pages |
| [`mobileapp/`](mobileapp/README.md) | Expo / React Native app |
| [`docs/`](docs/README.md) | Setup, architecture, API references, decisions and historical reports |
| [`requirements/`](requirements/functional_requirements.md) | Product and engineering requirements |

**Stack:** Python 3.12+, FastAPI, SQLAlchemy/SQLModel and Alembic; Next.js 16, React 19 and TypeScript; Expo SDK 58 and React Native; SQLite for local development or PostgreSQL for cloud deployments; Redis and Celery for background work. Stripe integrations support platform billing and gym payments.

## Get started

Use separate terminals for the API and each client. The repository uses `uv` for Python and npm lockfiles for the clients. Node 24 is specified for the mobile app.

### 1. Start the API

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

The local API runs at `http://localhost:8000`; interactive API documentation is at `http://localhost:8000/docs` in development. Local SQLite tables are initialized at startup. For optional settings, consult [`backend/.env.example`](backend/.env.example); replace placeholders with appropriate local values before using them. Never commit credentials.

### 2. Start the web portal

```bash
cd frontend
cp .env.local.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`. Set `BACKEND_URL` and `NEXT_PUBLIC_BACKEND_URL` in `.env.local` if the API is elsewhere.

### 3. Start the mobile app

```bash
cd mobileapp
npm ci
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `mobileapp/.env` to the API origin reachable from the device. A physical phone normally needs a reachable LAN address instead of `localhost`. See the [mobile README](mobileapp/README.md) for preview-build behavior.

## Checks

```bash
# Backend
cd backend
uv run pytest
uv run ruff check .

# Web
cd ../frontend
npm run build

# Mobile
cd ../mobileapp
npx tsc --noEmit
npm run lint
```

Some integration tests require external services or a disposable PostgreSQL database; test results depend on the environment. The standard test fixtures use stubbed email and Stripe integrations.

## Operations and security

- Set `USE_CLOUD_DB=yes` and `CLOUD_DATABASE_URL` for PostgreSQL, then apply migrations with `uv run alembic upgrade head` from `backend/`.
- Redis and a Celery worker are needed for background work; scheduled jobs also require a scheduler. See the [backend README](backend/README.md) and [deployment notes](docs/backend-vercel-deployment.md).
- Receipts and signed-form evidence are stored in database binary columns; profile photos are stored as URLs. Stripe dispute evidence is uploaded to Stripe.
- Stripe, email, AI, push and other provider integrations require appropriate configuration and independent verification. Preview payment simulations do not charge cards or connect real Stripe accounts.
- Protect production secrets, use tenant-scoped authorization, and test migrations, webhooks and backups before rollout. A health response alone does not verify those dependencies.

## Documentation

Start with the [documentation index](docs/README.md), [development setup](docs/setup/development.md), [API endpoint catalog](docs/api/endpoint-catalog.md), [security model](docs/architecture/security-model.md), [architecture decisions](docs/adr/) and [backend deployment notes](docs/backend-vercel-deployment.md).
