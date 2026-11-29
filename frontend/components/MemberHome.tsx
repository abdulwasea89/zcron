"use client";

import { useState } from "react";
import Link from "@/components/SiteLink";
import { useRouter } from "next/navigation";
import { safeDetail, userMessage } from "@/lib/errors";

type Gym = { organization_id?: string; id?: string; name: string; org_code: string; role: string };

const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", trainer: "Trainer", front_desk: "Front desk", member: "Member" };
const STATUS: Record<string, string> = {
  active: "Active", grace: "Payment due", expired: "Expired", frozen: "Paused",
  pending_payment: "Awaiting payment", pending_approval: "Waiting for approval", cancelled: "Cancelled",
};

/**
 * What a member sees on the web: their membership at this gym, the other gyms
 * on their account (switch with one click), and where the day-to-day lives —
 * the Acron mobile app (classes, pass, payments). Members never land in the
 * admin portal.
 */
export function MemberHome({ gymName, gymCode, status, planName, gyms, currentOrgId }: {
  gymName: string; gymCode: string; status: string | null; planName: string | null;
  gyms: Gym[]; currentOrgId: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");

  async function switchTo(orgId: string) {
    setBusy(orgId); setError("");
    try {
      const res = await fetch("/api/auth/switch-org", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ organization_id: orgId }) });
      if (!res.ok) throw new Error(safeDetail(await res.json().catch(() => null), "Couldn't switch gyms."));
      router.push("/app"); router.refresh();
    } catch (e) { setError(userMessage(e)); } finally { setBusy(null); }
  }

  async function signOut() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login"); router.refresh();
  }

  const statusLabel = status ? STATUS[status] ?? status.replace(/_/g, " ") : "—";
  const good = status === "active";

  return (
    <main className="min-h-dvh bg-background px-5 py-10 text-foreground">
      <div className="mx-auto w-full max-w-xl space-y-6">
        <header className="flex items-center justify-between">
          <div>
            <p className="text-xs uppercase tracking-wider text-muted-foreground">Member</p>
            <h1 className="text-2xl font-semibold tracking-tight">{gymName}</h1>
          </div>
          <button onClick={signOut} className="rounded-full border border-[var(--border)] px-4 py-2 text-sm hover:bg-[var(--secondary)]">Sign out</button>
        </header>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="text-sm text-muted-foreground">Your membership</p>
          <div className="mt-1 flex items-end justify-between gap-4">
            <p className="text-xl font-semibold">{planName ?? "No plan yet"}</p>
            <span className={`rounded-full px-3 py-1 text-xs font-medium ${good ? "bg-success-bg text-success" : "bg-warning-bg text-warning"}`}>{statusLabel}</span>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">Gym code {gymCode}</p>
          {status === "pending_payment" ? (
            <Link href={`/join/${encodeURIComponent(gymCode)}?step=plan`} className="mt-4 inline-flex w-full items-center justify-center rounded-full bg-[var(--primary)] px-4 py-2.5 text-sm font-semibold text-[var(--primary-foreground)] hover:opacity-90">
              Choose a plan and pay
            </Link>
          ) : null}
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)] p-5">
          <p className="font-medium">Use the Zcron app for everything else</p>
          <p className="mt-1 text-sm text-muted-foreground">Book classes, show your check-in pass, pay or renew, upload a receipt and change your plan in the Zcron mobile app. Sign in there with this gym code, your email and password.</p>
        </section>

        <section className="rounded-2xl border border-[var(--border)] bg-[var(--card)]">
          <p className="px-5 pt-4 text-sm font-medium">Your gyms</p>
          <ul className="mt-2">
            {gyms.map((g) => {
              const id = g.organization_id ?? g.id ?? "";
              const current = id === currentOrgId;
              return (
                <li key={id} className="flex items-center justify-between gap-3 border-t border-[var(--border)] px-5 py-3">
                  <div>
                    <p className="text-sm font-medium">{g.name}</p>
                    <p className="text-xs text-muted-foreground">{ROLE[g.role] ?? g.role} · {g.org_code}</p>
                  </div>
                  {current ? <span className="text-xs text-muted-foreground">Current</span> : (
                    <button onClick={() => switchTo(id)} disabled={busy !== null} className="rounded-full border border-[var(--border)] px-3 py-1.5 text-xs hover:bg-[var(--secondary)] disabled:opacity-50">
                      {busy === id ? "Switching…" : "Switch"}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
          <div className="flex flex-wrap gap-3 border-t border-[var(--border)] px-5 py-3 text-sm">
            <Link href="/join" className="auth-link">Join another gym</Link>
            <Link href="/redeem" className="auth-link">Accept a staff invite</Link>
          </div>
          {error ? <p className="px-5 pb-3 text-sm text-danger">{error}</p> : null}
        </section>
      </div>
    </main>
  );
}
