// Browser error tracking (Sentry). Off unless NEXT_PUBLIC_SENTRY_DSN is set at
// build time. Events go through the /monitoring tunnel on our own domain, so
// the CSP stays 'self' and ad-blockers don't drop them.
import * as Sentry from "@sentry/nextjs";
import { sentryDataCollection } from "./lib/sentry-privacy";

const dsn = process.env.NEXT_PUBLIC_SENTRY_DSN;

if (dsn) {
  Sentry.init({
    dsn,
    environment: process.env.NEXT_PUBLIC_SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    tracesSampleRate: Number(process.env.NEXT_PUBLIC_SENTRY_TRACES_SAMPLE_RATE ?? "0.1"),
    // No session replay either: it would record members' personal data on screen.
    // Never send cookies, headers, bodies, query strings or user info (see lib/sentry-privacy.ts).
    dataCollection: sentryDataCollection,
  });
}

export const onRouterTransitionStart = Sentry.captureRouterTransitionStart;
