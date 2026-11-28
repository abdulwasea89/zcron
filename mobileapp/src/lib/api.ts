import { useAuthStore } from "@/stores/auth-store";
import { useOrgStore } from "@/stores/org-store";
import { generateIdempotencyKey, markIdempotencyDone } from "@/lib/idempotency";
import { friendlyError, genericMessage } from "@/lib/errors";

export const BASE_URL = (process.env.EXPO_PUBLIC_API_URL ?? "http://localhost:8000").replace(/\/+$/, "");
export const PREFIX = "/api/v1";

export class ApiError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

type HttpMethod = "GET" | "POST" | "PATCH" | "DELETE";

interface RequestOptions {
  method?: HttpMethod;
  body?: unknown;
  headers?: Record<string, string>;
  idempotent?: boolean;
  isFormData?: boolean;
}

const RETRY_DELAYS_MS = [600, 1600];

/** A cold serverless function plus a sleeping database can take ~20s once. */
const REQUEST_TIMEOUT_MS = 30_000;

class RequestTimeoutError extends Error {
  constructor() {
    super("The server is taking too long to respond. Please try again.");
  }
}

async function fetchWithTimeout(url: string, init: RequestInit): Promise<Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);
  try {
    return await fetch(url, { ...init, signal: controller.signal });
  } catch (err) {
    if (controller.signal.aborted) throw new RequestTimeoutError();
    throw err;
  } finally {
    clearTimeout(timer);
  }
}

/** fetchWithRetry, but a dropped network or timeout becomes a clean ApiError. */
async function send(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetchWithRetry(url, init);
  } catch (err) {
    if (err instanceof RequestTimeoutError) throw new ApiError(408, err.message);
    throw new ApiError(0, genericMessage(0));
  }
}

async function fetchWithRetry(url: string, init: RequestInit): Promise<Response> {
  let attempt = 0;
  for (;;) {
    try {
      return await fetchWithTimeout(url, init);
    } catch (err) {
      // A timeout means the server is busy, not that the network dropped:
      // retrying would only queue another slow request behind the first.
      if (err instanceof RequestTimeoutError || attempt >= RETRY_DELAYS_MS.length) throw err;
      const delay = RETRY_DELAYS_MS[attempt];
      attempt += 1;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}

/**
 * Wake the backend ahead of the first real request. The hosted API and its
 * database sleep when idle, and waking them takes many seconds. Calling this at
 * launch lets that happen while the user is still typing their credentials.
 * Failures are ignored: it is only an optimisation.
 */
export function warmBackend(): void {
  fetchWithTimeout(`${BASE_URL}/health/ready`, { method: "GET", headers: { "ngrok-skip-browser-warning": "true" } }).catch(
    () => undefined,
  );
}

export async function refreshTokens(): Promise<boolean> {
  const { refreshToken, setSession, clearSession } = useAuthStore.getState();
  const { activeOrg } = useOrgStore.getState();

  if (!refreshToken) {
    clearSession();
    return false;
  }

  try {
    const res = await fetch(`${BASE_URL}${PREFIX}/auth/refresh`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        refresh_token: refreshToken,
        organization_id: activeOrg?.id ?? null,
      }),
    });
    if (!res.ok) {
      clearSession();
      return false;
    }
    const data = await res.json();
    setSession(
      { accessToken: data.access_token, refreshToken: data.refresh_token },
      {
        user_id: data.user?.user_id ?? "",
        email: data.user?.email ?? "",
        role: data.user?.role ?? "member",
        org_id: data.user?.org_id ?? activeOrg?.id ?? "",
      },
    );
    return true;
  } catch {
    clearSession();
    return false;
  }
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = "GET", body, headers: extraHeaders, idempotent = false, isFormData = false } = options;

  const { accessToken, clearSession } = useAuthStore.getState();
  const { activeOrg } = useOrgStore.getState();

  const headers: Record<string, string> = { "ngrok-skip-browser-warning": "true" };

  if (accessToken) {
    headers["Authorization"] = `Bearer ${accessToken}`;
  }
  if (activeOrg?.id) {
    headers["X-Organization-Id"] = activeOrg.id;
  }
  if (!isFormData) {
    headers["Content-Type"] = "application/json";
  }
  // Headers a caller passes win: a flow acting for another gym (creating or
  // switching to one) sends that gym's token and id explicitly.
  Object.assign(headers, extraHeaders);
  const ownAuth = Boolean(extraHeaders?.Authorization);

  let idempotencyKey: string | undefined;
  if (idempotent && method !== "GET") {
    idempotencyKey = generateIdempotencyKey(path);
    headers["Idempotency-Key"] = idempotencyKey;
  }

  const fetchOptions: RequestInit = {
    method,
    headers,
    body: isFormData ? (body as FormData) : body !== undefined ? JSON.stringify(body) : undefined,
  };

  let res = await send(`${BASE_URL}${PREFIX}${path}`, fetchOptions);

  // A 401 for a caller-supplied token says nothing about the signed-in
  // session, so don't refresh or sign out over it.
  // Likewise a 401 from a sign-in / join / invite step means "wrong
  // credentials", not "your session expired" — and with no session there is
  // nothing to refresh. Show the server's message in those cases.
  const credentialStep = /^\/(auth\/(login|member-login|magic-link|password-reset|register|verify-email|resend-code|recover-codes|mfa)|staff\/invites\/redeem|memberships\/(signup|invite)\/)/.test(path);
  if (res.status === 401 && !ownAuth && accessToken && !credentialStep) {
    const refreshed = await refreshTokens();
    if (refreshed) {
      const newToken = useAuthStore.getState().accessToken;
      if (newToken) {
        headers["Authorization"] = `Bearer ${newToken}`;
      }
      fetchOptions.headers = headers;
      res = await send(`${BASE_URL}${PREFIX}${path}`, fetchOptions);
    } else {
      clearSession();
      throw new ApiError(401, "Session expired. Please log in again.");
    }
  }

  const text = await res.text();
  const data = text ? safeJson(text) : null;

  if (!res.ok) {
    throw new ApiError(res.status, friendlyError(res.status, data));
  }

  if (idempotencyKey) {
    markIdempotencyDone(idempotencyKey);
  }

  return data as T;
}

function safeJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    // A non-JSON body (HTML error page, tunnel/proxy page) is never shown.
    return null;
  }
}

export const api = {
  get: <T>(path: string, headers?: Record<string, string>) =>
    request<T>(path, { method: "GET", headers }),

  post: <T>(path: string, body?: unknown, opts?: { idempotent?: boolean; headers?: Record<string, string> }) =>
    request<T>(path, { method: "POST", body, ...opts }),

  patch: <T>(path: string, body?: unknown, opts?: { idempotent?: boolean; headers?: Record<string, string> }) =>
    request<T>(path, { method: "PATCH", body, ...opts }),

  del: <T>(path: string, opts?: { idempotent?: boolean; headers?: Record<string, string> }) =>
    request<T>(path, { method: "DELETE", ...opts }),

  upload: <T>(path: string, formData: FormData) =>
    request<T>(path, { method: "POST", body: formData, isFormData: true }),
};
