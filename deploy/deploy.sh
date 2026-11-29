#!/usr/bin/env bash
# Acron deploy helper for a single Docker host.
#
# Environment: production by default. For staging, prefix any command with
# DEPLOY_ENV=staging; it then reads .env.staging and runs as a separate Compose
# project (acron-staging), so it never shares containers, volumes or data with
# production. Run staging on its own server when you can.
#
#   deploy/deploy.sh secrets      fill empty generated secrets in .env.<env>
#   deploy/deploy.sh check        validate .env.<env> (no changes)
#   deploy/deploy.sh init-certs   first-time TLS certificate (DNS must point here)
#   deploy/deploy.sh up           build, migrate, start / update everything
#   deploy/deploy.sh renew        reload nginx after certificate renewal
#   deploy/deploy.sh status       container status and health
#   deploy/deploy.sh logs [svc]   follow logs
#
# Run from anywhere; paths resolve from the repo root.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
DEPLOY_ENV="${DEPLOY_ENV:-production}"
case "$DEPLOY_ENV" in production|staging) ;; *) echo "error: DEPLOY_ENV must be production or staging" >&2; exit 1 ;; esac
export DEPLOY_ENV
ENV_FILE="$ROOT/.env.$DEPLOY_ENV"
PROJECT="acron"; [[ "$DEPLOY_ENV" == staging ]] && PROJECT="acron-staging"
COMPOSE=(docker compose -p "$PROJECT" -f "$ROOT/docker/docker-compose.prod.yml" --env-file "$ENV_FILE")

die() { echo "error: $*" >&2; exit 1; }
info() { echo "==> $*"; }

env_get() { { grep -E "^$1=" "$ENV_FILE" || true; } | tail -1 | cut -d= -f2- | sed -E 's/[[:space:]]+#.*$//; s/^"(.*)"$/\1/'; }

need_env_file() {
  [[ -f "$ENV_FILE" ]] || die ".env.$DEPLOY_ENV not found. Start with: cp .env.production.example .env.$DEPLOY_ENV && chmod 600 .env.$DEPLOY_ENV"
  local mode; mode=$(stat -c %a "$ENV_FILE" 2>/dev/null || stat -f %Lp "$ENV_FILE")
  [[ "$mode" == "600" || "$mode" == "400" ]] || die ".env.$DEPLOY_ENV must be private: chmod 600 .env.$DEPLOY_ENV"
}

cmd_secrets() {
  need_env_file
  command -v openssl >/dev/null || die "openssl is required"
  # Fernet key = 32 random bytes, URL-safe base64 (44 characters).
  local fernet="openssl rand 32 | base64 | tr '+/' '-_'"
  local -A gen=(
    [SECRET_KEY]="openssl rand -hex 48"
    [MFA_ENCRYPTION_KEY]="$fernet"
    [PAYROLL_ENCRYPTION_KEY]="$fernet"
    [INBOX_ENCRYPTION_KEY]="$fernet"
    [PAYMENT_ENCRYPTION_KEY]="$fernet"
    [POSTGRES_SUPERUSER_PASSWORD]="openssl rand -hex 32"
    [APP_DB_PASSWORD]="openssl rand -hex 32"
    [REDIS_PASSWORD]="openssl rand -hex 32"
  )
  local key value filled=0
  for key in "${!gen[@]}"; do
    if [[ -z "$(env_get "$key")" ]]; then
      value=$(eval "${gen[$key]}")
      if grep -qE "^$key=" "$ENV_FILE"; then
        sed -i.bak "s|^$key=.*|$key=$value|" "$ENV_FILE" && rm -f "$ENV_FILE.bak"
      else
        echo "$key=$value" >> "$ENV_FILE"
      fi
      filled=$((filled + 1))
    fi
  done
  info "Generated $filled secret(s). Existing values were left untouched."
  info "Keep an offline copy of the *_ENCRYPTION_KEY values: without them, encrypted data cannot be read."
}

cmd_check() {
  need_env_file
  local problems=0 key value
  for key in APP_DOMAIN API_DOMAIN LETSENCRYPT_EMAIL SECRET_KEY MFA_ENCRYPTION_KEY PAYROLL_ENCRYPTION_KEY \
             INBOX_ENCRYPTION_KEY PAYMENT_ENCRYPTION_KEY POSTGRES_SUPERUSER_PASSWORD APP_DB_USER APP_DB_PASSWORD APP_DB_NAME REDIS_PASSWORD \
             EMAIL_FROM; do
    value="$(env_get "$key")"
    if [[ -z "$value" ]]; then echo "  missing: $key"; problems=$((problems + 1)); fi
    if [[ "$value" == *example.com* ]]; then echo "  still a placeholder: $key=$value"; problems=$((problems + 1)); fi
  done
  [[ $(env_get SECRET_KEY | tr -d '\n' | wc -c) -ge 32 ]] || { echo "  SECRET_KEY must be at least 32 characters"; problems=$((problems + 1)); }
  # Workspace fees need one payment provider: Safepay or Stripe.
  if [[ -n "$(env_get SAFEPAY_PLATFORM_PUBLIC_KEY)" ]]; then
    for key in SAFEPAY_PLATFORM_SECRET_KEY SAFEPAY_PLATFORM_WEBHOOK_SECRET INBOX_PUBLIC_WEBHOOK_BASE_URL; do
      [[ -n "$(env_get "$key")" ]] || { echo "  missing: $key"; problems=$((problems + 1)); }
    done
    if [[ "$DEPLOY_ENV" == production && "$(env_get SAFEPAY_PLATFORM_ENVIRONMENT)" != production ]]; then
      echo "  SAFEPAY_PLATFORM_ENVIRONMENT must be production: sandbox payments are refused on the live system"; problems=$((problems + 1))
    fi
    if [[ "$(env_get SAFEPAY_SAAS_CURRENCY)" == PKR ]]; then
      for key in SAFEPAY_SAAS_PRICE_STARTER_PKR SAFEPAY_SAAS_PRICE_PRO_PKR; do
        [[ "$(env_get "$key")" =~ ^[1-9][0-9]*$ ]] || { echo "  $key must be your price in rupees"; problems=$((problems + 1)); }
      done
    fi
  elif [[ -z "$(env_get STRIPE_SECRET_KEY)" ]]; then
    echo "  missing: SAFEPAY_PLATFORM_PUBLIC_KEY (or STRIPE_SECRET_KEY): gyms could not pay you"; problems=$((problems + 1))
  fi
  if [[ -n "$(env_get STRIPE_SECRET_KEY)" ]]; then
    [[ -n "$(env_get STRIPE_WEBHOOK_SECRET)" ]] || { echo "  missing: STRIPE_WEBHOOK_SECRET"; problems=$((problems + 1)); }
  fi
  case "$(env_get STRIPE_SECRET_KEY)" in
    sk_live_*|rk_live_*) ;;
    "") ;;
    *) [[ "$DEPLOY_ENV" == production ]] && echo "  warning: STRIPE_SECRET_KEY is not a live key (payments will run in test mode)" ;;
  esac
  for key in APP_DB_PASSWORD REDIS_PASSWORD; do
    [[ "$(env_get "$key")" =~ ^[A-Za-z0-9_-]*$ ]] || { echo "  $key must be URL-safe (letters, digits, - and _): it is placed inside a URL"; problems=$((problems + 1)); }
  done
  if [[ "$DEPLOY_ENV" == production && "$(env_get SAFEPAY_ALLOW_SANDBOX)" == true ]]; then
    echo "  SAFEPAY_ALLOW_SANDBOX must not be true in production: test payments would activate memberships"; problems=$((problems + 1))
  fi
  if [[ $problems -gt 0 ]]; then die "$problems problem(s) in .env.$DEPLOY_ENV"; fi
  "${COMPOSE[@]}" config --quiet || die "docker compose configuration is invalid"
  info ".env.$DEPLOY_ENV looks complete ($DEPLOY_ENV)."
}

cmd_init_certs() {
  cmd_check
  local app api email
  app="$(env_get APP_DOMAIN)"; api="$(env_get API_DOMAIN)"; email="$(env_get LETSENCRYPT_EMAIL)"
  info "Requesting one certificate for $app and $api (port 80 must be free and DNS must point here)"
  "${COMPOSE[@]}" stop nginx 2>/dev/null || true
  "${COMPOSE[@]}" run --rm -p 80:80 --entrypoint certbot certbot \
    certonly --standalone --non-interactive --agree-tos -m "$email" \
    --cert-name "$app" -d "$app" -d "$api"
  "${COMPOSE[@]}" --profile tls up -d certbot
  info "Certificate issued. Renewal runs automatically; run '$0 renew' from cron daily to reload nginx."
}

cmd_up() {
  cmd_check
  local tag; tag="$(git -C "$ROOT" rev-parse --short HEAD 2>/dev/null || date +%Y%m%d%H%M)"
  if [[ -n "$(git -C "$ROOT" status --porcelain 2>/dev/null)" ]]; then
    echo "warning: deploying with uncommitted changes (tag $tag does not describe them exactly)"
  fi
  export IMAGE_TAG="$tag"
  info "Building images ($tag)"
  "${COMPOSE[@]}" build --pull
  info "Starting database and cache"
  "${COMPOSE[@]}" up -d postgres redis
  info "Applying migrations"
  "${COMPOSE[@]}" run --rm migrate
  info "Starting application"
  "${COMPOSE[@]}" --profile tls up -d --remove-orphans
  info "Waiting for the API to report healthy"
  for _ in $(seq 1 30); do
    if [[ "$("${COMPOSE[@]}" ps --format '{{.Health}}' backend 2>/dev/null)" == "healthy" ]]; then
      info "Deployed $tag to $DEPLOY_ENV."
      "${COMPOSE[@]}" ps
      return 0
    fi
    sleep 5
  done
  "${COMPOSE[@]}" logs --tail 80 backend
  die "API did not become healthy. Previous containers were replaced; check the logs above."
}

case "${1:-}" in
  secrets) cmd_secrets ;;
  check) cmd_check ;;
  init-certs) cmd_init_certs ;;
  up) cmd_up ;;
  renew) need_env_file; "${COMPOSE[@]}" exec nginx nginx -s reload ;;
  status) need_env_file; "${COMPOSE[@]}" ps ;;
  logs) need_env_file; shift; "${COMPOSE[@]}" logs -f --tail 200 "$@" ;;
  *) sed -n '2,12p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
