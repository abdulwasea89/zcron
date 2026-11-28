// Server-side error tracking (Sentry). Off unless SENTRY_DSN is set, so local
// development and CI send nothing.
import * as Sentry from "@sentry/nextjs";
import { sentryDataCollection } from "./lib/sentry-privacy";

export async function register() {
  if (!process.env.SENTRY_DSN) return;
  Sentry.init({
    dsn: process.env.SENTRY_DSN,
    environment: process.env.SENTRY_ENVIRONMENT ?? process.env.NODE_ENV,
    release: process.env.SENTRY_RELEASE,
    // Performance traces are sampled; errors are always sent.
    tracesSampleRate: Number(process.env.SENTRY_TRACES_SAMPLE_RATE ?? "0.1"),
    // Never send cookies, headers, bodies, query strings or user info (see lib/sentry-privacy.ts).
    dataCollection: sentryDataCollection,
  });
}

// Errors thrown while rendering pages or in route handlers.
export const onRequestError = Sentry.captureRequestError;
