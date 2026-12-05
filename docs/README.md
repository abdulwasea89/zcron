# Documentation

Start here. Historical inventories describe their stated snapshot dates and are
not current guarantees. The [root README](../README.md) describes the
application and quick start.

## Run and operate

| Document | Use it to |
| --- | --- |
| [Development setup](setup/development.md) | Start the API, web portal and mobile app. |
| [Environment variables](setup/environment.md) | Configure each service. |
| [Production deployment (Docker)](../deploy/README.md) | Deploy everything to one server with HTTPS, staging, backups and restores. |
| [Backend deployment (managed)](backend-vercel-deployment.md) | Deploy the API to Vercel with Neon Postgres. |
| [Monitoring alerts](../monitoring/alerts.yml) | Load the Prometheus alert rules (uptime, TLS, backups, disk). |
| [Safepay payments](runbook/safepay.md) | Connect a gym's Safepay account and test payments. |
| [Testing](testing.md) | Run every test suite, read coverage, and know what CI checks. |
| [Production release checklist](runbook/production-release.md) | Validate the website, build and attach the production APK, publish, and roll back. |
| [Releases and changelog](releasing.md) | Cut a versioned release; see what changed in each version. |
| [Slow first request](runbook/slow-first-request.md) | Diagnose slow sign-in after idle. |
| [Assistant runbook](runbook/assistant.md) | Operate the AI assistant. |
| [Inbox channels](runbook/inbox-social-channels.md) | Connect social inbox channels. |

## API

| Document | Use it to |
| --- | --- |
| [API overview](api/overview.md) | Learn authentication, tenancy, idempotency, errors and realtime. |
| [API reference](api/reference/README.md) | Look up any of the 441 endpoints: auth, permissions, parameters, responses and the errors each can return, with its source file and line. Generated from the code. |
| [Admin flows](api/admin-flows.md), [member flows](api/member-flows.md) | Follow end-to-end sequences. |
| [Mobile API notes](mobile-api-reference.md) | Build against the API from the Expo app. |

## Architecture and decisions

| Document | Use it to |
| --- | --- |
| [Data model](architecture/data-model.md), [database schema](architecture/database-schema.md) | Understand entities and tables. |
| [Security model](architecture/security-model.md), [role capabilities](architecture/rbac-matrix.md) | Review isolation and permissions. |
| [Payment flows](architecture/payment-flows.md) | Trace money movement. |
| [Multi-industry](architecture/multi-industry.md), [globalization](architecture/globalization.md) | See how verticals and regions are handled. |
| [Architecture decision records](adr/) | Read why each decision was made. |

## Product, design and research

| Document | Use it to |
| --- | --- |
| [Feature audit](BLUEPRINT_AUDIT.md), [feature table](full-feature-table.md), [V1 admin plan](V1_GYM_ADMIN_PLAN.md) | Check what is built. |
| [User gap audit](user-gap-audit.md) | See open user-facing gaps. |
| [Design guidelines](design-guideline.md), [sidebar](design/sidebar.md), [assistant agent](design/assistant-agent.md) | Follow the interface direction. |
| [Research reports](research/README.md), [competitor comparison](gym-crm-feature-comparison.md), [reference PDFs](reference/) | Review market research. |
| [Backend inventories](backend/FEATURE_REFERENCE.md), [delivery ledger](backend/FEATURE_DELIVERY_LEDGER.md), [strategy report](backend/STRATEGY_BLUEPRINT_MASTER_REPORT.md) | Read the detailed backend records. |

## Contributing and maintenance

| Document | Use it to |
| --- | --- |
| [Changelog](../CHANGELOG.md) | See what changed in each released version (added, changed, fixed, security). |
| [Commit log](history/commit-log.md) | See every commit since the first one, with date and time. Generated. |
| [Documentation style](STYLE.md), [review checklist](review-checklist.md) | Write and review consistently. |
| [Unused files and documents](maintenance/unused-files.md) | Decide what to delete or consolidate. |

## Regenerating generated documents

```bash
cd backend && .venv/bin/python scripts/generate_api_docs.py   # API reference
python3 docs/tools/generate_changelog.py                      # docs/history/commit-log.md
```

The `archive/` directory holds older design material kept for reference.
