# Acron backend

The FastAPI backend supplies Acron's organization-scoped API, business services, persistence, integrations and background jobs. It serves the web portal and mobile app.

## Local development

Requires Python 3.12+ and [`uv`](https://docs.astral.sh/uv/). From this directory:

```bash
uv sync
uv run uvicorn app.main:app --reload
```

The API listens at `http://localhost:8000`. In development, `/docs` provides interactive OpenAPI documentation and `/health` provides a basic health response. The default local database is SQLite; its tables are initialized at startup. `backend/.env.example` lists optional settings and placeholders. Configure Redis if using workers, and configure external providers only when needed.

For PostgreSQL, set `USE_CLOUD_DB=yes` and `CLOUD_DATABASE_URL`, then run:

```bash
uv run alembic upgrade head
```

Run a worker after starting Redis:

```bash
uv run celery -A app.workers.celery_app.celery_app worker --loglevel=info
```

Scheduled tasks additionally need Celery beat or another configured scheduler; running a worker alone does not schedule them. Receipt OCR may require ImageMagick and Tesseract. Receipt images and expense receipts are stored in the database, and OCR does not prove a transfer settled.

## Verify

```bash
uv run pytest
uv run ruff check .
uv run mypy app
```

Test fixtures stub Stripe and email. PostgreSQL-specific tests require a migrated disposable database through `TEST_POSTGRES_URL`; see the test file for details.

## Code and reference

- `app/api/v1/routes/`: API endpoints and request authorization.
- `app/services/`: domain workflows; `app/models/` and `app/schemas/`: persistence and API contracts.
- `app/db/migrations/`: Alembic migrations and PostgreSQL tenant policies.
- `app/workers/`: Celery tasks; `app/integrations/`: provider adapters.
- [`tests/`](tests/): unit and integration coverage.
- [Backend feature reference](../docs/backend/FEATURE_REFERENCE.md) and [delivery ledger](../docs/backend/FEATURE_DELIVERY_LEDGER.md): historical implementation inventories.
- [Deployment configuration](../docs/backend-vercel-deployment.md): production variables, worker and scheduler considerations.

Production requires stable secret and encryption keys, a persistent database, and correctly configured providers and webhooks. Keep secrets out of Git and verify each integration in its target environment.
