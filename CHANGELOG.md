# Changelog

What changed in each release of Zcron, for the people who use and run it.
The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and
versions follow [Semantic Versioning](https://semver.org/). Every commit is listed
in the [commit log](docs/history/commit-log.md); how to cut a release is in
[docs/releasing.md](docs/releasing.md).

## [Unreleased]

### Added
- A fine-line frame around the homepage hero, with lines extending beyond the
  corners. It adapts to phone screens and leaves the navigation borderless.

### Changed
- This web-only patch includes the same freshly built Android 1.1.1 production
  APK as v0.3.0; the mobile source is unchanged between the two tags.

## [0.3.0] - 2026-12-05

### Added
- A new homepage with a member-app preview, setup guide, and resource links.
- Billing and acceptable-use pages, linked from the policy hub and footer.
- Android app 1.1.1, built as a fresh production APK for this release.
- A production release runbook covering web checks, APK verification, and rollback.

### Changed
- Public navigation hides when you scroll down and returns when you scroll up.
  Keyboard focus reveals the navigation; reduced-motion preferences are respected.
- The homepage uses larger sentence-case labels, a borderless header, and flat
  surfaces without shadows. Layouts adapt to phones, tablets, and desktops.
- GitHub releases remain drafts until their production APK and checksum are attached.
- Mobile over-the-air updates use an app-version runtime; 1.1.1 receives updates
  compatible with that runtime on the production channel.

### Fixed
- Homepage role descriptions remain readable when they are not selected.
- The new policy links route to the public domain from the app domain.

## [0.2.0] - 2026-12-03

### Added
- Large gyms load fast in the mobile app: the member list shows 50 at a time with
  "Show more" and searches on the server, and the dashboard and revenue screens
  only fetch the payments and names they show. New API options: `limit`,
  `offset`, `q` and `ids` on `GET /members`, `GET /members/counts`, and `limit`
  on `GET /payments` (`backend/app/api/v1/routes/members.py`,
  `backend/app/api/v1/routes/payments.py`, `mobileapp/src/app/members/index.tsx`).

### Changed
- The mobile app is called **Zcron** and uses the Zcron "Z" icon
  (`mobileapp/app.json`, `mobileapp/assets/images/`).
- Paying with Safepay in the mobile app now opens Safepay's page inside the app
  instead of the phone's browser (`mobileapp/src/components/safepay-checkout-host.tsx`,
  `mobileapp/src/lib/safepay.ts`, adds `react-native-webview`).
- Big amounts on the owner dashboard are shortened (Rs 3.9M, 105K) so they fit
  (`mobileapp/src/lib/format.ts`).
- Release builds of the app talk to `https://api.zcron.online` (`mobileapp/eas.json`).

### Removed
- The "Finish setting up" checklist card on the owner dashboard in the app.

### Fixed
- The mobile app shows amounts in the gym's own currency (for example PKR)
  instead of always dollars.

## [0.1.2] - 2026-11-29

### Fixed
- App pages no longer show "Something went wrong" when opened or reloaded
  directly, such as when returning from the payment page.

## [0.1.1] - 2026-11-29

### Fixed
- The home page is `zcron.online`, and links between the website and the app go
  straight to the right address.

## [0.1.0] - 2026-11-29

### Added
- Zcron runs at its own addresses: `www.zcron.online`, `app.zcron.online` and
  `api.zcron.online`.
- Every email has a new, minimal black and white design with short wording.
  Password reset and sign-in emails include a button that fills in the form.
- Online membership payments through **Safepay** (Pakistan), alongside Stripe:
  each gym owner connects their own Safepay account, members pay renewals on
  Safepay's checkout, and refunds go back through Safepay. A membership is only
  activated after Safepay confirms the amount, and missed notifications are
  rechecked in the background. Creating a gym (first month) and new member
  signup can also be paid through Safepay in the web and mobile apps; the owner
  connects Safepay under Settings → Payments. Workspaces paid through Safepay
  renew month by month under Billing, with a reminder, a grace period and
  read-only mode if unpaid.
- Production deployment for a single server: Docker images for the API and web
  app, a Compose stack (API, Celery worker and scheduler, Postgres, Redis, web
  app, nginx with HTTPS), `deploy/deploy.sh` (secret generation, configuration
  checks, certificates, deploy), and a staging environment that never shares
  data with production.
- Database backups with verification, rotation, optional encryption and a
  tested restore command (`backups/backup_db.sh`).
- Prometheus alert rules for downtime, server errors, slow responses, expiring
  certificates, stale backups and full disks.
- Optional error tracking with Sentry for the API, workers and web app. Reports
  never include passwords, tokens, cookies, request bodies, query strings, IP
  addresses or member data; a test enforces this.
- The API reference now lists the errors every endpoint can return, taken from
  the code, and describes more endpoints.
- Automatic weekly dependency update pull requests (Dependabot) and
  vulnerability checks on every pull request for the API, web app and mobile app.
- Mobile app checks in CI (lint, type-check, error-message tests) and a test
  coverage report for the API.

### Changed
- Error messages in the web and mobile apps are always plain and actionable.
  They never show server addresses, endpoints, stack traces or raw status codes.
- Signed-in pages and API responses are marked never to be cached, so member
  data doesn't stay in a browser's disk cache or any proxy after sign-out.
- Login cookies are HTTPS-only by default in production builds.
- The web app passes the real visitor IP to the API, so per-IP login limits and
  audit logs see the actual user instead of the web server.
- The generated commit history moved from `CHANGELOG.md` to
  `docs/history/commit-log.md`; this file is now the versioned changelog.

### Fixed
- Reads of private member data were no longer being written to the audit log.
- Form validation errors no longer echo back what was submitted.
- The demo seed script refuses to run against production.

### Security
- Without a live Stripe key, a production system now refuses card payments
  instead of treating them as successful. This closes free member signups and
  free workspaces, the unverified "Stripe connected" shortcut, and unsigned
  Stripe notifications.
- Refresh tokens now rotate on every use, and replaying an old one signs that
  session out everywhere, so a stolen refresh token stops working as soon as
  either the thief or the user refreshes. Concurrent refreshes (several tabs or
  requests at once) are handled without logging anyone out. Existing sessions
  continue to work and switch to rotation on their next refresh.
- Upgraded Next.js to 16.4.6 (fixes a critical middleware bypass advisory).
- Replaced the unmaintained `python-jose` with PyJWT for sign-in tokens.
  Existing sessions stay valid.
- Upgraded FastAPI/Starlette, cryptography, urllib3, anyio, certifi and other
  dependencies with published advisories. The API and web app now report no
  known vulnerabilities; the mobile app has three moderate ones left, in
  build-time tooling only.
- The web app no longer sends an `X-Powered-By` header.

[Unreleased]: https://github.com/abdulwasea89/zcron/compare/v0.3.0...HEAD
[0.3.0]: https://github.com/abdulwasea89/zcron/compare/v0.2.0...v0.3.0
[0.2.0]: https://github.com/abdulwasea89/zcron/compare/v0.1.2...v0.2.0
[0.1.2]: https://github.com/abdulwasea89/zcron/compare/v0.1.1...v0.1.2
[0.1.1]: https://github.com/abdulwasea89/zcron/compare/v0.1.0...v0.1.1
[0.1.0]: https://github.com/abdulwasea89/zcron/releases/tag/v0.1.0
