<div align="center">

# Acron

### A clearer way to run your gym.

A connected workspace for gym teams and their members — from the first sign-up to the daily check-in.

**[Explore the platform](#the-platform)** · **[Get started](#get-started)** · **[Architecture](#architecture)** · **[Documentation](#documentation)**

![FastAPI](https://img.shields.io/badge/API-FastAPI-009688?logo=fastapi&logoColor=white)
![Next.js](https://img.shields.io/badge/Web-Next.js%2016-000000?logo=nextdotjs&logoColor=white)
![Expo](https://img.shields.io/badge/Mobile-Expo%20SDK%2058-1B1F23?logo=expo&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/Database-PostgreSQL-4169E1?logo=postgresql&logoColor=white)

</div>

---

## One platform, connected experiences

Running a gym means keeping people, payments and daily operations in sync. Acron brings those workflows together in a multi-tenant platform: each organization has its own workspace, members, plans and operational data.

| Experience | Who it's for | What it supports |
| --- | --- | --- |
| **Web portal** | Owners, managers and staff | Manage members, plans, finances, staff and day-to-day operations. |
| **Mobile app** | Members, trainers, front-desk staff and owners | Access role-specific workflows for membership, attendance, classes and gym operations. |
| **Backend API** | Both clients and integrations | Apply business rules, organization-scoped access, persistence and background processing. |

## The platform

| Area | Capabilities |
| --- | --- |
| **Members & memberships** | Enrollment, invitations, plans, profiles, renewals and membership changes. |
| **The gym floor** | Attendance, class bookings, visitors, front-desk workflows, cash logging and payment-proof review. |
| **Finance & people** | Platform billing and gym-payment integrations, payment history, expenses, payroll workflows and reporting. |
| **Engagement & insight** | Onboarding, retention, campaigns, notifications, analytics and an organization-aware assistant. |

> Acron is under active development. Code in this repository does not by itself guarantee that an external provider or a particular deployment has been configured and verified.

## Architecture

```mermaid
flowchart LR
    Web[Next.js web portal] --> API[FastAPI backend]
    Mobile[Expo mobile app] --> API
    API --> DB[(SQLite or PostgreSQL)]
    API --> Redis[(Redis)]
    Redis --> Workers[Celery workers]
    API --> Providers[Stripe · email · AI · push]
```

| Layer | Technology |
| --- | --- |
| Web | Next.js 16, React 19, TypeScript, Tailwind CSS |
| Mobile | Expo SDK 58, React Native, Expo Router, TypeScript |
| API | Python 3.12+, FastAPI, Pydantic, SQLAlchemy / SQLModel |
| Data & jobs | SQLite locally, PostgreSQL for cloud deployments, Alembic, Redis, Celery |
| Integrations | Stripe Billing and Connect, email, push notifications and a configurable assistant provider |

The API uses an organization context and role capabilities to scope access. Platform billing and gym member-payment flows are separate integrations. Provider-dependent behavior requires its own credentials, configuration and testing.

## Get started

### Prerequisites

- **Python 3.12+** and [`uv`](https://docs.astral.sh/uv/) for the API.
- **Node.js and npm** for the clients. The mobile app specifies Node 24 in `.nvmrc`.
- **Redis** for background workers and Redis-backed functionality; **PostgreSQL** when using the cloud database configuration.

Run the services in separate terminals. The commands below use the included npm lockfiles.

### 1. Start the backend

```bash
cd backend
uv sync
uv run uvicorn app.main:app --reload
```

The API runs at **http://localhost:8000**. In development, interactive API documentation is available at **http://localhost:8000/docs**. The default local database is SQLite and its tables are initialized at startup.

Review [`backend/.env.example`](backend/.env.example) before configuring integrations. Its example values are placeholders, not ready-to-use credentials.

### 2. Start the web portal

```bash
cd frontend
cp .env.local.example .env.local
npm ci
npm run dev
```

Open **http://localhost:3000**. The example environment file points at the local API; update `BACKEND_URL` and `NEXT_PUBLIC_BACKEND_URL` for your environment.

### 3. Start the mobile app

```bash
cd mobileapp
npm ci
npx expo start
```

Set `EXPO_PUBLIC_API_URL` in `mobileapp/.env` to the API origin reachable by the device, without `/api/v1`. For a physical phone, `localhost` refers to the phone; use a reachable network address instead. Native features may require a development build.

> The EAS **preview** profile enables labeled Stripe simulations. They do not charge a card, connect a Stripe account or activate a membership. The **production** profile disables these simulations.

## Development checks

Run each group from its application directory:

| Application | Commands |
| --- | --- |
| Backend | `uv run pytest` · `uv run ruff check .` |
| Web | `npm run lint` · `npm run build` |
| Mobile | `npx tsc --noEmit` · `npm run lint` |

Some integration tests require external services or a migrated disposable PostgreSQL database. The standard test fixtures stub Stripe and email; passing them does not verify real provider connections.

## Deploying & operating

1. Configure a persistent PostgreSQL database with `USE_CLOUD_DB=yes` and `CLOUD_DATABASE_URL`, then run `uv run alembic upgrade head` from `backend/`.
2. Configure Redis and run the Celery worker. Scheduled jobs also need a scheduler; a worker alone does not schedule them.
3. Set stable application and encryption secrets, client origins, and the credentials and webhooks for each provider you intend to use.
4. Verify authentication, tenant isolation, migrations, backups, payment and email flows, webhooks, background jobs and realtime behavior in the target environment.

Uploaded member receipts, expense receipts and signed-form evidence are stored in database binary columns. Profile photos are stored as URLs; Stripe dispute evidence is uploaded to Stripe. A `/health` response is a basic availability check, not a verification of every dependency.

See the [backend deployment guide](docs/backend-vercel-deployment.md) for configuration details. Keep secrets out of Git and do not put private keys in `EXPO_PUBLIC_` variables.

## Repository map

```text
acron/
├── backend/       FastAPI routes, services, models, migrations, workers and tests
├── frontend/      Next.js web portal and public pages
├── mobileapp/     Expo mobile app
├── docs/          Setup, architecture, API references and research
├── requirements/  Product and engineering requirements
└── shared/        Shared project contracts and resources
```

Each application also has its own guide: [backend](backend/README.md) · [web](frontend/README.md) · [mobile](mobileapp/README.md).

## Documentation

| Looking for | Start here |
| --- | --- |
| Setup and configuration | [Development setup](docs/setup/development.md) · [Environment variables](docs/setup/environment.md) |
| API and workflows | [Endpoint catalog](docs/api/endpoint-catalog.md) · [Admin flows](docs/api/admin-flows.md) · [Member flows](docs/api/member-flows.md) |
| Architecture and security | [Security model](docs/architecture/security-model.md) · [Role capabilities](docs/architecture/rbac-matrix.md) · [Architecture decisions](docs/adr/) |
| Operations and research | [Deployment notes](docs/backend-vercel-deployment.md) · [Research reports](docs/research/README.md) · [Documentation index](docs/README.md) |
