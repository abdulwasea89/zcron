// Server-only client for talking to the FastAPI backend. It injects the auth
// token + org header and transparently refreshes the access token on 401.
import {
  getAccessToken,
  getOrgId,
  getRefreshToken,
  setSession,
} from "./session";
import { headers as requestHeaders } from "next/headers";
import { friendlyError, genericMessage } from "./errors";

const BASE = process.env.BACKEND_URL ?? "http://localhost:8000";
const PREFIX = "/api/v1";

export class BackendError extends Error {
  status: number;
  detail: string;
  constructor(status: number, detail: string) {
    super(detail);
    this.status = status;
    this.detail = detail;
  }
}

interface CallOpts {
  method?: string;
  body?: unknown;
  auth?: boolean; // attach the access token + org header (default true)
  headers?: Record<string, string>;
  retryOn401?: boolean;
}

interface RefreshResult {
  accessToken: string;
  orgId: string | null;
}

async function tryRefresh(): Promise<RefreshResult | null> {
  const refresh = await getRefreshToken();
  if (!refresh) return null;
  const org = await getOrgId();
  const res = await safeFetch(`${BASE}${PREFIX}/auth/refresh`, {
    method: "POST",
    headers: { ...(await clientHeaders()), "Content-Type": "application/json" },
    body: JSON.stringify({ refresh_token: refresh, organization_id: org ?? null }),
    cache: "no-store",
  });
  if (!res.ok) return null;
  const data = (await res.json()) as {
    access_token: string;
    refresh_token: string;
    organization_id?: string | null;
  };
  try {
    await setSession(data);
  } catch {
    // Non-fatal: cookie will be re-persisted on the next Route Handler hit.
  }
  return { accessToken: data.access_token, orgId: data.organization_id ?? null };
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

// Pass the browser's IP chain and user agent on, so the backend's per-IP login
// limits and audit logs see the real user, not this server. nginx appends the
// client address to X-Forwarded-For; the backend trusts only that last hop.
// Outside a request (build time, background work) there is nothing to forward.
async function clientHeaders(): Promise<Record<string, string>> {
  try {
    const incoming = await requestHeaders();
    const out: Record<string, string> = {};
    const forwardedFor = incoming.get("x-forwarded-for");
    if (forwardedFor) out["X-Forwarded-For"] = forwardedFor;
    const userAgent = incoming.get("user-agent");
    if (userAgent) out["User-Agent"] = userAgent;
    return out;
  } catch {
    return {};
  }
}

// Network failure (backend down, DNS, refused connection): never let the raw
// TypeError — which can name the backend host — reach a route response.
async function safeFetch(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init);
  } catch {
    throw new BackendError(503, genericMessage(0));
  }
}

async function fetchBackend(path: string, opts: CallOpts): Promise<Response> {
  const { method = "GET", body, auth = true, headers = {}, retryOn401 = true } = opts;

  const forwarded = await clientHeaders();
  const h: Record<string, string> = { ...forwarded, ...headers };
  const isFormData = body instanceof FormData;
  if (body !== undefined && !isFormData) h["Content-Type"] = "application/json";

  let accessToken: string | undefined;
  let orgId: string | undefined;

  if (auth) {
    accessToken = await getAccessToken();
    if (accessToken) h["Authorization"] = `Bearer ${accessToken}`;
    orgId = await getOrgId();
    if (orgId) h["X-Organization-Id"] = orgId;
  }

  const res = await safeFetch(`${BASE}${PREFIX}${path}`, {
    method,
    headers: h,
    body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
    cache: "no-store",
  });

  // Transparent refresh: on a 401 with a refresh token, refresh once and retry.
  if (res.status === 401 && auth && retryOn401) {
    const refreshResult = await tryRefresh();
    if (refreshResult) {
      const retryH: Record<string, string> = { ...forwarded, ...headers };
      if (body !== undefined && !isFormData) retryH["Content-Type"] = "application/json";
      retryH["Authorization"] = `Bearer ${refreshResult.accessToken}`;
      if (refreshResult.orgId) retryH["X-Organization-Id"] = refreshResult.orgId;

      const retryRes = await safeFetch(`${BASE}${PREFIX}${path}`, {
        method,
        headers: retryH,
        body: body === undefined ? undefined : isFormData ? body : JSON.stringify(body),
        cache: "no-store",
      });
      return retryRes;
    }
  }

  return res;
}

/** Low-level call to the backend. Returns parsed JSON or throws BackendError. */
export async function backend<T = unknown>(path: string, opts: CallOpts = {}): Promise<T> {
  const res = await fetchBackend(path, opts);
  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    throw new BackendError(res.status, friendlyError(res.status, data));
  }
  return data as T;
}

/** Low-level call returning raw Response (for binary downloads). */
export async function backendRaw(path: string, opts: CallOpts = {}): Promise<Response> {
  const res = await fetchBackend(path, opts);

  if (!res.ok) {
    const text = await res.text();
    const data = text ? safeJson(text) : null;
    throw new BackendError(res.status, friendlyError(res.status, data));
  }
  return res;
}
