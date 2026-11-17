# Acron web portal

The Next.js web application provides the owner and staff workspace, public pages, authentication flows and server-side API proxy for Acron.

## Run locally

Requires Node.js and npm. Start the [backend](../backend/README.md), then from this directory:

```bash
cp .env.local.example .env.local
npm ci
npm run dev
```

Open `http://localhost:3000`. Configure `BACKEND_URL` for server-side API requests and `NEXT_PUBLIC_BACKEND_URL` for browser-facing API access. See `.env.local.example` for the available settings; use HTTPS and appropriate cookie settings for production.

## Checks

```bash
npm run lint
npm run build
```

The app uses Next.js 16, React 19, TypeScript and Tailwind CSS. Routes live in `app/`, reusable UI in `components/`, and API and session helpers in `lib/`. See the [project README](../README.md) and [documentation index](../docs/README.md) for the full platform.
