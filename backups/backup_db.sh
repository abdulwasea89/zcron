#!/usr/bin/env bash
# Timestamped, compressed PostgreSQL backup of the Acron database, with rotation.
#
#   backups/backup_db.sh            take a backup now
#   backups/backup_db.sh restore <file>   restore into the running database (asks first)
#
# Schedule daily from the host's crontab, e.g.:
#   15 2 * * *  /opt/acron/backups/backup_db.sh >> /var/log/acron-backup.log 2>&1
#
# Settings come from .env.production (DEPLOY_ENV=staging: .env.staging): BACKUP_DIR, BACKUP_KEEP_DAYS and, optionally,
# BACKUP_AGE_RECIPIENT (an age public key) to encrypt every dump. Copy the
# backup directory off this server (object storage, another machine); a backup
# that lives only next to the database is lost with it.
set -euo pipefail
umask 077

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_ENV="${DEPLOY_ENV:-production}"   # or staging
export DEPLOY_ENV
ENV_FILE="$ROOT/.env.$DEPLOY_ENV"
PROJECT="${COMPOSE_PROJECT_NAME:-acron}"; [[ "$DEPLOY_ENV" == staging && -z "${COMPOSE_PROJECT_NAME:-}" ]] && PROJECT="acron-staging"
COMPOSE=(docker compose -p "$PROJECT" -f "$ROOT/docker/docker-compose.prod.yml" --env-file "$ENV_FILE")

[[ -f "$ENV_FILE" ]] || { echo "error: $ENV_FILE not found" >&2; exit 1; }
env_get() { { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2- | sed -E 's/[[:space:]]+#.*$//; s/^"(.*)"$/\1/'; }

DB_NAME="$(env_get APP_DB_NAME)"
DB_SUPER="$(env_get POSTGRES_SUPERUSER)"; DB_SUPER="${DB_SUPER:-postgres}"
BACKUP_DIR="$(env_get BACKUP_DIR)"; BACKUP_DIR="${BACKUP_DIR:-/var/backups/acron}"
KEEP_DAYS="$(env_get BACKUP_KEEP_DAYS)"; KEEP_DAYS="${KEEP_DAYS:-14}"
AGE_RECIPIENT="$(env_get BACKUP_AGE_RECIPIENT)"

log() { echo "[$(date -u +%Y-%m-%dT%H:%M:%SZ)] $*"; }

backup() {
  mkdir -p "$BACKUP_DIR"
  local stamp file tmp
  stamp="$(date -u +%Y%m%dT%H%M%SZ)"
  file="$BACKUP_DIR/acron-$stamp.dump"
  tmp="$file.partial"
  trap 'rm -f "$tmp"' EXIT

  log "Dumping database '$DB_NAME'"
  # Custom format: compressed, consistent snapshot, restorable table by table.
  "${COMPOSE[@]}" exec -T postgres pg_dump -U "$DB_SUPER" -d "$DB_NAME" \
    --format=custom --compress=9 --no-owner --no-privileges > "$tmp"

  # A dump that cannot be listed is not a backup.
  "${COMPOSE[@]}" exec -T postgres pg_restore --list < "$tmp" > /dev/null

  if [[ -n "$AGE_RECIPIENT" ]]; then
    command -v age >/dev/null || { echo "error: BACKUP_AGE_RECIPIENT is set but 'age' is not installed" >&2; exit 1; }
    age -r "$AGE_RECIPIENT" -o "$file.age" "$tmp"
    rm -f "$tmp"
    file="$file.age"
  else
    mv "$tmp" "$file"
  fi
  trap - EXIT
  log "Wrote $file ($(du -h "$file" | cut -f1))"

  find "$BACKUP_DIR" -maxdepth 1 -name 'acron-*.dump*' -type f -mtime +"$KEEP_DAYS" -print -delete \
    | sed 's/^/removed old backup: /'

  # For monitoring (node_exporter textfile collector): alert if this goes stale.
  local metrics="$BACKUP_DIR/acron_backup.prom"
  printf '# HELP acron_backup_last_success_timestamp_seconds Last successful database backup.\n# TYPE acron_backup_last_success_timestamp_seconds gauge\nacron_backup_last_success_timestamp_seconds %s\n' \
    "$(date +%s)" > "$metrics.tmp" && mv "$metrics.tmp" "$metrics"
}

restore() {
  local src="${1:?usage: backup_db.sh restore <file>}"
  [[ -f "$src" ]] || { echo "error: $src not found" >&2; exit 1; }
  echo "This REPLACES the contents of database '$DB_NAME' with $src."
  read -r -p "Type the database name to continue: " answer
  [[ "$answer" == "$DB_NAME" ]] || { echo "aborted"; exit 1; }
  local input="$src"
  if [[ "$src" == *.age ]]; then
    command -v age >/dev/null || { echo "error: 'age' is required to decrypt" >&2; exit 1; }
    input="$(mktemp)"; trap 'rm -f "$input"' EXIT
    age -d -o "$input" "$src"   # prompts for the identity / passphrase
  fi
  log "Stopping app containers during restore"
  "${COMPOSE[@]}" stop backend worker beat frontend
  "${COMPOSE[@]}" exec -T postgres pg_restore -U "$DB_SUPER" -d "$DB_NAME" \
    --clean --if-exists --no-owner --role="$(env_get APP_DB_USER)" --single-transaction < "$input"
  log "Restore complete; starting app containers"
  "${COMPOSE[@]}" start backend worker beat frontend
}

case "${1:-backup}" in
  backup) backup ;;
  restore) shift; restore "$@" ;;
  *) sed -n '2,13p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
