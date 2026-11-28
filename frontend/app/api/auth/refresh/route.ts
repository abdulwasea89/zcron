import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { backend, BackendError } from "@/lib/backend";
import { ORG_COOKIE, REFRESH_COOKIE } from "@/lib/cookies";
import { clearSession, setSession } from "@/lib/session";
import type { LoginResponse } from "@/lib/types";

// Refreshes the session for client-side API calls. /api/v1/* calls are proxied
// straight to the backend, and cookies can't be set on those responses, so when
// one gets a 401 the browser calls this route (lib/api.ts), which CAN store the
// rotated refresh token, then retries the call.
export async function POST() {
  const jar = await cookies();
  const refreshToken = jar.get(REFRESH_COOKIE)?.value;
  if (!refreshToken) {
    return NextResponse.json({ detail: "Your session has ended. Please sign in again." }, { status: 401 });
  }
  try {
    const data = await backend<LoginResponse>("/auth/refresh", {
      method: "POST",
      auth: false,
      body: { refresh_token: refreshToken, organization_id: jar.get(ORG_COOKIE)?.value ?? null },
    });
    await setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token,
      organization_id: data.organization_id,
    });
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (e) {
    const err = e as BackendError;
    if (err.status === 401) await clearSession();
    return NextResponse.json({ detail: err.detail ?? "Your session has ended. Please sign in again." }, { status: err.status ?? 500 });
  }
}
