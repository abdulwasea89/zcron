// Cookie name constants shared by middleware (edge runtime) and server session
// helpers. Kept free of any `next/headers` import so middleware can use them.
export const ACCESS_COOKIE = "gym_access";
export const REFRESH_COOKIE = "gym_refresh";
export const ORG_COOKIE = "gym_org";

// Cookie settings, shared by the session helpers (lib/session.ts) and the proxy,
// which refreshes tokens before pages and API rewrites run.
// Secure (HTTPS-only) by default in production builds, so forgetting an env
// var can't send session cookies over plain HTTP. COOKIE_SECURE=1 forces it on
// anywhere; COOKIE_SECURE=0 is an explicit opt-out (e.g. a plain-HTTP staging
// box). Browsers still accept Secure cookies on http://localhost.
export const SESSION_COOKIE_BASE = {
  httpOnly: true,
  secure:
    process.env.COOKIE_SECURE === "1" ||
    (process.env.NODE_ENV === "production" && process.env.COOKIE_SECURE !== "0"),
  sameSite: "lax" as const,
  path: "/",
};
export const ACCESS_MAX_AGE = 60 * 15; // matches the backend's 15-minute access token
export const REFRESH_MAX_AGE = 60 * 60 * 24 * 7; // backend default session length
