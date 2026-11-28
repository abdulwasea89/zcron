# Security policy

## Reporting a vulnerability

Please report security issues privately, never in a public issue or pull request:
use **[Report a vulnerability](https://github.com/abdulwasea89/zcron/security/advisories/new)**
on this repository's Security tab.

Include what you found, how to reproduce it, and the impact you expect. You will
get an acknowledgement within 3 working days and a fix or mitigation plan within
14 days for confirmed issues. Please give us a reasonable time to fix it before
disclosing it publicly; we will credit you in the release notes if you wish.

## Supported versions

Only the latest release receives security fixes. See [CHANGELOG.md](CHANGELOG.md).

## How Acron is protected

- **Accounts:** Argon2 password hashing, 15-minute access tokens, rotating refresh
  tokens with reuse detection, account lockout
  and per-email / per-IP rate limits, optional two-factor authentication.
- **Tenant isolation:** every gym's data is separated by Postgres row-level
  security; the app connects as a non-superuser so the policies always apply.
- **Data in transit and at rest:** HTTPS only, HTTP-only secure cookies, MFA
  secrets, payroll and inbox credentials encrypted with dedicated keys.
- **Audit:** reads of private member data and sensitive changes go to a
  tamper-evident (hash-chained) audit log.
- **Dependencies:** weekly update pull requests and vulnerability checks on every
  pull request; error reports never contain personal data.

Architecture details: [docs/architecture/security-model.md](docs/architecture/security-model.md).
