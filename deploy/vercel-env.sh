#!/usr/bin/env bash
# Upload backend/example.env to the Vercel backend project (Production) and
# redeploy it. Values go straight from your file to Vercel and are never printed.
#
#   deploy/vercel-env.sh
#
# The first run asks you to sign in to Vercel.
set -euo pipefail

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
FILE="$ROOT/backend/example.env"
PROJECT="acron"
SCOPE="abdulwasea89s-projects"
SITE="acron-theta.vercel.app"
vercel() { npx --yes vercel@latest "$@" --scope "$SCOPE"; }

[[ -f "$FILE" ]] || { echo "error: $FILE not found" >&2; exit 1; }
for key in APP_ENV USE_CLOUD_DB CLOUD_DATABASE_URL REDIS_URL SECRET_KEY MFA_ENCRYPTION_KEY \
           PAYROLL_ENCRYPTION_KEY PAYMENT_ENCRYPTION_KEY RESEND_API_KEY EMAIL_FROM; do
  grep -qE "^$key=.+" "$FILE" || { echo "error: $key is empty in backend/example.env" >&2; exit 1; }
done

npx --yes vercel@latest whoami >/dev/null 2>&1 || npx --yes vercel@latest login
cd "$ROOT"
vercel link --yes --project "$PROJECT" >/dev/null

while IFS= read -r line || [[ -n "$line" ]]; do
  [[ "$line" =~ ^([A-Z0-9_]+)=(.+)$ ]] || continue
  name="${BASH_REMATCH[1]}"; value="${BASH_REMATCH[2]}"
  value="${value%\"}"; value="${value#\"}"
  printf '%s' "$value" | vercel env add "$name" production --force >/dev/null
  echo "set $name"
done < "$FILE"

# Old mail-server settings would take priority over Resend.
for name in SMTP_HOST SMTP_PORT SMTP_USER SMTP_PASSWORD SMTP_FROM SMTP_USE_TLS SMTP_URL; do
  vercel env rm "$name" production --yes >/dev/null 2>&1 && echo "removed $name" || true
done

echo "Redeploying..."
vercel redeploy "$SITE" >/dev/null
sleep 5
echo "Health check: $(curl -s -m 60 "https://$SITE/health")"
