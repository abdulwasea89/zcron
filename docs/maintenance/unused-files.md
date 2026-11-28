# Unused files and documents

Snapshot of `main` at commit `d8261ac` (2026-11-21). Nothing listed here has
been deleted. Each entry gives the evidence and a suggested action so you can
decide.

## How this was determined

| Area | Method | Limits |
| --- | --- | --- |
| Backend modules | Import graph of every `backend/app/**/*.py`, plus string references such as Celery task paths. | A module loaded only through a name built at runtime would be missed. |
| Backend functions and classes | A top-level name that appears exactly once across `app`, `tests` and `scripts`. | Name-based. Dynamic lookups (`getattr`, plugin registries) can hide a use. |
| Mobile and web | Import graph from every source file, resolving the `@/` alias and platform suffixes (`.web.tsx`). Route files (`app/**/page`, `layout`) are entry points. | Each hit was confirmed with a name search. Configuration files that refer to a file by path were checked by hand. |
| Documents | Whether any other tracked file mentions the document's file name. | A document with no link is *orphaned*, which is not the same as wrong. |
| Duplicates | SHA-256 of every tracked file over 1 KB. | Exact copies only. |

## Source code

### Backend

Every module under `backend/app` is imported somewhere. The files that the
import graph reports as unreferenced are Alembic migrations and
`migrations/env.py`, which Alembic loads by itself.

These definitions are never referenced again after their own line:

| Location | Definition | Suggested action |
| --- | --- | --- |
| `backend/app/agent/checkpointer.py:73` | `reset_checkpointer_for_tests` | Delete, or add the test that needs it. |
| `backend/app/agent/tools/_serialize.py:108` | `payroll_entry_row` | Delete. |
| `backend/app/schemas/gamification.py:85` | `SweepOut` | Delete. |
| `backend/app/schemas/inbox_channels.py:14` | `InboxChannelConnectionOut` | Delete. |
| `backend/app/services/assistant_service.py:186` | `last_message` | Delete. |
| `backend/app/services/membership_changes_service.py:133` | `_refund_change_difference` | Check first: a refund helper that nothing calls may mean a missing refund path. |
| `backend/app/utils/pdf.py:33` | `render_simple_pdf` | Delete, or confirm a pay-stub or receipt flow should use it. |

### Mobile (`mobileapp/src`)

| File | Evidence | Suggested action |
| --- | --- | --- |
| `components/ambient-background.tsx` | No importer and no name match. | Delete. |
| `components/ui/calendar-time-picker.tsx` | No importer and no name match. | Delete. |
| `stores/ui-store.ts` | No importer. `useUiStore` is never used. | Delete. |

`lib/web-stubs/stripe-react-native.tsx` looks unused but is required:
`metro.config.js:16` substitutes it for the Stripe package on web.

### Web (`frontend`)

| File | Evidence | Suggested action |
| --- | --- | --- |
| `app/app/leads/StageHistory.tsx` | Exported component is never imported. | Delete, or mount it on the lead page if the feature was intended. |
| `components/LeadCaptureIntegrationsSection.tsx` | Never imported. | Same. |
| `components/LeadFollowupTemplatesSection.tsx` | Never imported. | Same. |
| `components/settings/InboxChannelsSettings.tsx` | Never imported. | Same. The backend has inbox channel endpoints, so this may be unfinished UI. |
| `components/ui/card.tsx` | Never imported. | Delete, or keep as part of the shadcn set. |
| `lib/dashboard-format.test.mjs` | `frontend/package.json` has no `test` script, so nothing runs it. | Add a test script, or delete. |
| `lib/offline-mutations.test.mjs` | Same. | Same. |

### Shared types (`shared/types`)

All 13 files are unreferenced. Neither `frontend` nor `mobileapp` imports from
`shared`, and the project guide describes `shared/types/api.ts` as generated
from OpenAPI, which does not exist. Either wire the folder in (generate the
types from the OpenAPI document) or remove it.

## Repository root and infrastructure

### Zero-byte placeholders

These are tracked but empty. They imply a feature that does not exist, for
example a Docker Compose file and a Makefile that the project guide documents.

| File | Note |
| --- | --- |
| `docker-compose.yml`, `docker/docker-compose.prod.yml`, `docker/.dockerignore` | The guide says `pnpm dev:backend` starts Postgres, Redis and the API through Compose. The file is empty. |
| `Makefile`, `backend/Makefile` | Empty. |
| `.env.example` | Empty. `backend/.env.example` has the real content. |
| `deploy/deploy.sh`, `backups/backup_db.sh`, `scripts/dev_setup.sh` | Empty scripts. |
| `nginx/nginx.conf`, `monitoring/alerts.yml` | Empty configuration. |
| `infra/prod/README.md`, `infra/staging/README.md` | Empty. |
| `requirements/functional_requirements.md`, `requirements/non_functional_requirements.md`, `requirements/open_decisions.md` | Empty. |

Suggested action: delete them, or fill them. An empty file reads as "done"
when it is not. The empty `__init__.py` files and `.gitkeep` are intentional.

### Other files

| File | Evidence | Suggested action |
| --- | --- | --- |
| `package.json`, `package-lock.json`, `pnpm-lock.yaml`, `pnpm-workspace.yaml` at the root | Two lock files for two package managers. `headroom-ai` is referenced nowhere. `pnpm-workspace.yaml` holds the placeholder `esbuild: set this to true or false`. The root has no scripts, although the guide lists `pnpm dev:*` commands. | Pick one package manager. Remove `headroom-ai`. Resolve or remove the placeholder. |
| `learn/main.py`, `learn/README.md` | A 65-byte file with two unused imports. | Delete the folder. |
| `docker/Dockerfile` | Referenced nowhere. It differs from `backend/Dockerfile`, which the Vercel and worker setup uses. | Keep one. |
| `requirements/Pastedimage.png` (586 KB) | Referenced nowhere. | Delete. |
| `requirements/gen_gaps_pdf.py` | Referenced nowhere. It only produced `Frontend_Launch_Gaps.pdf`. | Delete if the PDF is final. |
| `skills-lock.json` | Tooling lock file for an agent skill. | Keep if you use that skill. |
| `scripts/seed_db.py` | Only `docs/architecture/multi-industry.md` mentions it. `backend/scripts/seed_demo.py` does a similar job. | Consolidate into `backend/scripts`. |
| `backend/scripts/init_cloud_schema.py`, `make_demo_receipt.py` | No references. They are one-off helpers. | Document them in the setup guide, or delete. |
| `mobileapp/.git` | `mobileapp` contains its own nested repository (a single `Initial commit` from the Expo template), while the root repository also tracks its files. | Remove the nested `.git` to avoid committing to the wrong repository. |

## Documents

### Empty

| Document | Suggested action |
| --- | --- |
| `docs/api.md` | Done: deleted (it was empty). The [API reference](../api/reference/README.md) is generated from the code. |
| `docs/architecture.md` | Delete. The folder `docs/architecture/` is the real home. |
| `docs/decisions.md` | Delete. The decisions are in `docs/adr/`. |

### Exact duplicates

| Keep | Duplicate |
| --- | --- |
| `docs/research/gym-crm-40-product-comparison.md` | `docs/backend/gym-market-30-product-report.md` |
| `docs/research/gym-crm-40-product-comparison.pdf` | `docs/backend/gym-market-30-product-report.pdf` |

The files are byte-identical. The "30 product" name no longer matches the
content.

### Overlapping or superseded

| Document | Problem | Suggested action |
| --- | --- | --- |
| `docs/data_model.md`, `docs/architecture/data-model.md`, `docs/architecture/database-schema.md` | Three hand-written descriptions of the same schema. None is generated, so they drift from `backend/app/models`. | Keep one, generated from the models. |
| `docs/blueprint-feature-audit.md` | Its own header says it is superseded by `BLUEPRINT_AUDIT.md`. | Move to `docs/archive/`. |
| `docs/mobile-api-reference.md` | Overlaps the new [API overview](../api/overview.md). Its transport notes are still accurate. | Keep only the mobile-specific guidance and link to the reference. |

### Orphaned (nothing links to them)

| Document | Suggested action |
| --- | --- |
| `docs/user-gap-audit.md`, `docs/gym-crm-feature-comparison.md`, `docs/research/base-report.md` | Link from the index under research, or archive. |
| `docs/design/sidebar.md`, `docs/design/assistant-agent.md` | Link from the index, or merge `assistant-agent.md` into [ADR 018](../adr/018-assistant-agent.md). |
| `docs/architecture/globalization.md`, `docs/architecture/payment-flows.md` | Link from the index. |
| `docs/review-checklist.md`, `docs/STYLE.md` | Link from the index under contributing. |
| `docs/reference/*.pdf`, `docs/tools/build_launch_report.py` | Link from the index, or archive. |

## Findings outside the file list

- **Realtime events.** The mobile app listens for `attendance.recorded` and
  `invoice.sent`. The backend never emits them, so the screens that subscribe
  do not live-update. See the [API overview](../api/overview.md#realtime).
- **Idempotency.** The project guide says every state-changing request needs
  an `Idempotency-Key`. The code requires it per endpoint, on 24 route modules.
  The [API overview](../api/overview.md#idempotency) documents the real rule.
