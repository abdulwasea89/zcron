# Testing

How to run every test suite, what each one covers, and what CI checks on every
pull request. Test changes are listed with everything else in
[CHANGELOG.md](../CHANGELOG.md); there is no separate test changelog.

## Backend (FastAPI)

```bash
cd backend
uv sync --group dev
uv run ruff check app tests                         # lint
uv run pytest -q                                    # all tests (about 6 minutes)
uv run pytest -q tests/unit                         # fast unit tests only
uv run pytest -q --cov --cov-report=term            # with coverage
uv run pytest -q tests/unit/test_api_docs_coverage.py   # API docs ratchet
```

- `tests/unit/` (76 files) test services, permissions, validation and security
  rules in isolation; `tests/integration/` (51 files) drive the HTTP API against
  an in-memory SQLite database. Stripe and email are stubbed, so passing tests
  don't prove real provider connections.
- Coverage: **73.0%** of `app/` (lines and branches, migrations excluded).
  CI fails if it drops below **72%**; raise the floor in
  `.github/workflows/backend-ci.yml` as coverage improves.
- Guard tests worth knowing:
  - `test_error_tracking_privacy.py`: error reports never carry passwords,
    tokens, cookies, IPs or member data.
  - `test_private_read_policy.py`: reads of private member data are audited.
  - `test_api_docs_coverage.py`: new endpoints must be documented.

Row-level security only exists on Postgres. To exercise it locally:
`docker compose --profile postgres up -d`, point `backend/.env` at it (see the
comment in `docker-compose.yml`), and run `uv run alembic upgrade head`.

## Web app (Next.js)

```bash
cd frontend
npm ci
npm run lint
npm run typecheck
npm test                     # unit tests in lib/*.test.mjs
npm run build && npm start   # then: node scripts/production-smoke.mjs
```

`lib/errors.test.mjs` proves error messages never show endpoints, hosts, stack
traces or internals; the smoke test checks public pages and that signed-out
users are redirected away from `/app`.

## Mobile app (Expo)

```bash
cd mobileapp
npm ci
npm run lint
npx tsc --noEmit
node --experimental-strip-types --test scripts/errors.test.mjs
```

## What CI runs on every pull request

`.github/workflows/backend-ci.yml`:

| Job | Checks |
| --- | --- |
| backend (Python 3.12 and 3.13) | lint · dependency vulnerability audit · all tests with coverage floor |
| frontend | dependency audit (fails on high/critical) · lint · unit tests · type-check · production build · smoke test |
| mobile | dependency audit (fails on high/critical) · lint · type-check · error-message tests |

Dependabot opens weekly update pull requests (`.github/dependabot.yml`); they go
through the same checks.
