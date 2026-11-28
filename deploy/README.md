# Deploy

Single-host production deployment with Docker Compose. Everything is driven by
`deploy/deploy.sh` and `docker/docker-compose.prod.yml`.

```
internet ──► nginx :80/:443 ──► frontend (Next.js)   https://APP_DOMAIN
                     │       └► backend  /api/v1/ws (realtime)
                     └────────► backend (FastAPI)    https://API_DOMAIN  (mobile app, webhooks)
           private network:  postgres · redis · worker (Celery) · beat (scheduler) · migrate
```

## First deploy

1. **Server:** a Linux host with Docker, `git` and `openssl`. Open ports 80 and 443 only.
2. **DNS:** point `APP_DOMAIN` and `API_DOMAIN` (A/AAAA records) at the server.
3. **Settings:**
   ```bash
   cp .env.production.example .env.production && chmod 600 .env.production
   $EDITOR .env.production          # domains, Stripe live keys, email, etc.
   deploy/deploy.sh secrets         # generates every key and password
   deploy/deploy.sh check           # must pass before anything else
   ```
   Store an offline copy of the `*_ENCRYPTION_KEY` values. Without them, MFA,
   payroll and inbox data cannot be decrypted, even from a backup.
4. **HTTPS:** `deploy/deploy.sh init-certs` (one certificate for both domains).
5. **Start:** `deploy/deploy.sh up` builds images, runs migrations, then starts everything.
6. **Mobile app:** build it with `EXPO_PUBLIC_API_URL=https://<API_DOMAIN>`.
7. **Cron** (as the deploy user):
   ```
   15 2 * * *  /opt/acron/backups/backup_db.sh >> /var/log/acron-backup.log 2>&1
   30 3 * * *  /opt/acron/deploy/deploy.sh renew >/dev/null 2>&1
   ```
8. **Off-site backups:** sync `BACKUP_DIR` to object storage or another machine, and
   set `BACKUP_AGE_RECIPIENT` so dumps are encrypted before they leave the server.
9. **Monitoring:** load `monitoring/alerts.yml` into Prometheus with blackbox probes on
   `https://APP_DOMAIN/login` and `https://API_DOMAIN/health/ready`.

## Staging

Run a copy of production with its own domains, data and test Stripe keys, and
deploy there first:

```bash
cp .env.production.example .env.staging && chmod 600 .env.staging
$EDITOR .env.staging                     # staging domains, Stripe *test* keys
DEPLOY_ENV=staging deploy/deploy.sh secrets
DEPLOY_ENV=staging deploy/deploy.sh init-certs
DEPLOY_ENV=staging deploy/deploy.sh up
```

Staging runs as a separate Compose project (`acron-staging`) with its own
volumes, so it can never read or overwrite production data. Run it on its own
server: both stacks publish ports 80 and 443, so they can't share a host.

## Error tracking (optional)

Set `SENTRY_DSN` and `NEXT_PUBLIC_SENTRY_DSN` in `.env.production` (and
`.env.staging`), then `deploy/deploy.sh up`. Events are labelled with the
environment and the deployed commit. Reports never contain request bodies,
headers, cookies, query strings, IP addresses or member data; this is enforced
in `backend/app/core/observability.py` and `frontend/lib/sentry-privacy.ts`
and checked by `backend/tests/unit/test_error_tracking_privacy.py`.

## Updates

```bash
git pull && deploy/deploy.sh up
```

Migrations run before the new API starts; if they fail, the old containers keep running.

## Security notes

- The app connects to Postgres as `APP_DB_USER`, never the superuser: superusers
  bypass row-level security, which keeps each gym's data separate.
- Only nginx publishes ports. Postgres and Redis have no public ports, and Redis
  requires a password.
- Containers run as non-root, with read-only filesystems where possible.
- `TRUSTED_PROXY_HOPS=1`: nginx is the only proxy in front of the API. Change it if
  you add a load balancer or CDN in front of nginx.
- Demo seed scripts are not in the production image, and they refuse to run with
  `APP_ENV=production`.

## Restore

```bash
backups/backup_db.sh restore /var/backups/acron/acron-<timestamp>.dump
```

Stops the app, restores in a single transaction, and starts it again. Practise
this on a staging copy before you need it.
