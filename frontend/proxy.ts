import { NextRequest, NextResponse } from "next/server";
import {
  ACCESS_COOKIE,
  ACCESS_MAX_AGE,
  ORG_COOKIE,
  REFRESH_COOKIE,
  REFRESH_MAX_AGE,
  SESSION_COOKIE_BASE,
} from "@/lib/cookies";
import { hostRedirect } from "@/lib/hosts";

// Route guard (Next 16 renamed `middleware` -> `proxy`). Protected app pages live under /app/*. If there's no session
// cookie, bounce to /login with a `next` back to the page they wanted.
// Also injects auth headers from httpOnly cookies for /api/v1/* rewrites so
// client-side API calls go directly to the backend via Next.js rewrites without
// the /api/proxy route handler overhead.
const PROTECTED_PREFIX = "/app";
const API_V1_PREFIX = "/api/v1";

const BACKEND_URL = process.env.BACKEND_URL ?? "http://localhost:8000";

/** True when the access token is missing, unreadable, or expires within 30 s. */
function accessTokenStale(token: string | undefined): boolean {
  if (!token) return true;
  try {
    const payload = JSON.parse(Buffer.from(token.split(".")[1] ?? "", "base64url").toString("utf8"));
    return typeof payload.exp !== "number" || payload.exp * 1000 < Date.now() + 30_000;
  } catch {
    return true;
  }
}

type Refreshed = { access_token: string; refresh_token: string; organization_id?: string | null };

/**
 * Refresh the session before the request runs. This is the one place that can
 * both answer the browser with new cookies and hand the new access token to the
 * page or API call in flight; server components can't write cookies, and the
 * backend rotates refresh tokens on every use, so the new one must be stored.
 * "invalid" = the session is over (sign in again); null = try again later.
 */
async function refreshSession(req: NextRequest, refreshToken: string, orgId?: string): Promise<Refreshed | "invalid" | null> {
  const headers: Record<string, string> = { "Content-Type": "application/json" };
  const forwardedFor = req.headers.get("x-forwarded-for");
  if (forwardedFor) headers["X-Forwarded-For"] = forwardedFor;
  const userAgent = req.headers.get("user-agent");
  if (userAgent) headers["User-Agent"] = userAgent;
  try {
    const res = await fetch(`${BACKEND_URL}${API_V1_PREFIX}/auth/refresh`, {
      method: "POST",
      headers,
      body: JSON.stringify({ refresh_token: refreshToken, organization_id: orgId ?? null }),
      cache: "no-store",
    });
    if (res.ok) return (await res.json()) as Refreshed;
    return res.status === 401 ? "invalid" : null;
  } catch {
    return null;
  }
}

export async function proxy(req: NextRequest) {
  const { pathname } = req.nextUrl;
  // Done first: session cookies belong to the app address, not the website.
  const moved = hostRedirect(req.headers.get("host") ?? "", pathname, process.env.APP_HOST);
  if (moved) {
    const url = new URL(`${moved.path}${req.nextUrl.search}`, `https://${moved.host}`);
    return NextResponse.redirect(url, 307);
  }
  let accessToken = req.cookies.get(ACCESS_COOKIE)?.value;
  let refreshToken = req.cookies.get(REFRESH_COOKIE)?.value;
  let orgId = req.cookies.get(ORG_COOKIE)?.value;

  const isAppPage = pathname.startsWith(PROTECTED_PREFIX);
  const isApiV1 = pathname.startsWith(API_V1_PREFIX);

  let refreshed: Refreshed | null = null;
  let sessionEnded = false;
  // Pages only: Next.js renders them, so the new cookies reach the browser.
  // /api/v1/* responses come straight from the backend and would drop them;
  // those calls refresh through /api/auth/refresh instead (lib/api.ts).
  if (isAppPage && refreshToken && accessTokenStale(accessToken)) {
    const result = await refreshSession(req, refreshToken, orgId);
    if (result === "invalid") {
      sessionEnded = true;
      accessToken = refreshToken = orgId = undefined;
      req.cookies.delete(ACCESS_COOKIE);
      req.cookies.delete(REFRESH_COOKIE);
      req.cookies.delete(ORG_COOKIE);
    } else if (result) {
      refreshed = result;
      accessToken = result.access_token;
      refreshToken = result.refresh_token;
      orgId = result.organization_id ?? orgId;
      // The page / route handlers in this same request read the new tokens.
      req.cookies.set(ACCESS_COOKIE, accessToken);
      req.cookies.set(REFRESH_COOKIE, refreshToken);
      if (orgId) req.cookies.set(ORG_COOKIE, orgId);
    }
  }
  const hasSession = Boolean(accessToken || refreshToken);
  const dev = process.env.NODE_ENV === "development";
  const nonce = isAppPage && !dev ? Buffer.from(crypto.randomUUID()).toString("base64") : null;
  const csp = nonce && [
    "default-src 'self'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https:",
    "font-src 'self' data:",
    "connect-src 'self' ws: wss: https://api.stripe.com https://*.stripe.com",
    "frame-src 'self' https://*.stripe.com",
    "form-action 'self' https://*.stripe.com",
    "object-src 'none'",
    "base-uri 'self'",
    "frame-ancestors 'none'",
    // No "require-trusted-types-for": the bundler assigns script URLs directly,
    // so enforcing it crashes every page that loads a code chunk.
  ].join("; ");
  const requestHeaders = new Headers(req.headers);
  requestHeaders.set("cookie", req.cookies.toString());
  if (csp && nonce) {
    requestHeaders.set("x-nonce", nonce);
    requestHeaders.set("Content-Security-Policy", csp);
  }

  // Inject auth headers for /api/v1/* rewrites so the backend receives
  // Authorization and X-Organization-Id without the /api/proxy route handler.
  if (isApiV1) {
    if (accessToken) requestHeaders.set("Authorization", `Bearer ${accessToken}`);
    if (orgId) requestHeaders.set("X-Organization-Id", orgId);
  }

  let response: NextResponse;
  if (pathname.startsWith(PROTECTED_PREFIX) && !hasSession) {
    const url = req.nextUrl.clone();
    url.pathname = "/login";
    url.searchParams.set("next", pathname);
    response = NextResponse.redirect(url);
  } else {
    response = csp
      ? NextResponse.next({ request: { headers: requestHeaders } })
      : NextResponse.next({ request: { headers: requestHeaders } });
  }
  if (refreshed) {
    response.cookies.set(ACCESS_COOKIE, refreshed.access_token, { ...SESSION_COOKIE_BASE, maxAge: ACCESS_MAX_AGE });
    response.cookies.set(REFRESH_COOKIE, refreshed.refresh_token, { ...SESSION_COOKIE_BASE, maxAge: REFRESH_MAX_AGE });
    if (orgId) response.cookies.set(ORG_COOKIE, orgId, { ...SESSION_COOKIE_BASE, maxAge: REFRESH_MAX_AGE });
  } else if (sessionEnded) {
    response.cookies.delete(ACCESS_COOKIE);
    response.cookies.delete(REFRESH_COOKIE);
    response.cookies.delete(ORG_COOKIE);
  }
  if (csp) response.headers.set("Content-Security-Policy", csp);
  // Signed-in pages show gym data: never keep a copy in the browser's disk
  // cache (shared front-desk computers) or any proxy in between.
  if (isAppPage) response.headers.set("Cache-Control", "private, no-store");
  response.headers.set("X-Frame-Options", "DENY");
  response.headers.set("Cross-Origin-Opener-Policy", "same-origin-allow-popups");
  response.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");
  response.headers.set("X-Content-Type-Options", "nosniff");
  if (!dev) {
    response.headers.set(
      "Strict-Transport-Security",
      "max-age=31536000; includeSubDomains",
    );
  }
  return response;
}

export const config = {
  matcher: [
    "/", "/app/:path*", "/login", "/register", "/forgot-password", "/magic-link", "/recover-codes",
    "/redeem/:path*", "/join/:path*", "/api/v1/:path*",
    // Website pages: opened on the app address, they move back to the main one.
    "/about", "/contact", "/faq", "/getting-started", "/inquiry", "/mobile", "/payments-guide",
    "/acceptable-use", "/billing-policy", "/policies", "/pricing", "/privacy", "/refund-policy", "/security", "/terms",
  ],
};
