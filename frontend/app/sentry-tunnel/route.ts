// Forwards browser error reports to Sentry. Only accepts events for this app's
// own DSN, so the route can't be used to relay traffic to anyone else.
export { POST } from "@sentry/nextjs/tunnel";
