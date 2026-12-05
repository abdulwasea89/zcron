/// <reference types="react/canary" />
import Link from "next/link";
import { redirect } from "next/navigation";
import { ViewTransition } from "react";
import { Sidebar } from "@/components/Sidebar";
import { MemberHome } from "@/components/MemberHome";
import { AssistantChatsProvider } from "@/components/assistant/AssistantChats";
import { AssistantShell } from "@/components/assistant/AssistantShell";
import { RealtimeProvider } from "@/components/Realtime";
import { SettingsProvider } from "@/components/settings/SettingsProvider";
import { RequiredOnboarding } from "@/components/RequiredOnboarding";
import { OfflineSyncStatus } from "@/components/OfflineSyncStatus";
import { BackendError, backend } from "@/lib/backend";
import { isAuthenticated } from "@/lib/session";
import "./workspace.css";
import "./grid-ui.css";
import { GRID_BOOT_SCRIPT, GridStyleSync } from "@/components/GridStyle";
import type { OrganizationOut } from "@/lib/types";
import { CommandPalette } from "@/components/CommandPalette";
import { TableSelection } from "@/components/TableSelection";

// Server-rendered shell for all authenticated admin pages. Fetches the current
// org once (server-side, cookie-authed) and renders the sidebar around it.
export default async function AppLayout({ children }: { children: React.ReactNode }) {
  if (!(await isAuthenticated())) redirect("/login");

  let org: OrganizationOut | null = null;
  let me: { role?: string; member_status?: string | null } = {};
  try {
    [org, me] = await Promise.all([
      backend<OrganizationOut>("/organizations/me").catch(() => null),
      backend<{ role: string; member_status: string | null }>("/auth/me").catch(() => ({})),
    ]);
  } catch (error) {
    if (error instanceof BackendError && error.status === 401) redirect("/login");
    if (error instanceof TypeError) {
      return (
        <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
          <span hidden data-acron-offline-unavailable="true" />
          <section className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-xl">
            <span className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-xl text-warning" aria-hidden="true">!</span>
            <p className="mono-label mb-2 text-[10px] text-brand">API CONNECTION</p>
            <h1 className="font-heading text-2xl font-medium tracking-tight">Your workspace API is unavailable</h1>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              Zcron could not reach the backend. Check that the API is running and that the web app’s BACKEND_URL points to it, then retry.
            </p>
            <Link href="/app" className="mt-6 inline-flex h-9 items-center justify-center bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:brightness-110">
              Retry connection
            </Link>
          </section>
        </main>
      );
    }
    throw error;
  }
  if (!org) {
    return (
      <main className="flex min-h-dvh items-center justify-center bg-background px-6 py-12 text-foreground">
        <span hidden data-acron-offline-unavailable="true" />
        <section className="w-full max-w-md border border-[var(--border)] bg-[var(--surface)] p-8 text-center shadow-xl">
          <span className="mx-auto mb-5 flex h-12 w-12 items-center justify-center rounded-full bg-warning-bg text-xl text-warning" aria-hidden="true">!</span>
          <p className="mono-label mb-2 text-[10px] text-brand">API CONNECTION</p>
          <h1 className="font-heading text-2xl font-medium tracking-tight">Your workspace API is unavailable</h1>
          <p className="mt-3 text-sm leading-6 text-muted-foreground">
            Zcron could not reach the backend. Check that the API is running and that the web app’s BACKEND_URL points to it, then retry.
          </p>
          <Link href="/app" className="mt-6 inline-flex h-9 items-center justify-center bg-brand px-4 text-sm font-medium text-brand-foreground transition hover:brightness-110">
            Retry connection
          </Link>
        </section>
      </main>
    );
  }
  // Who's signed in, in this gym. Members get their own home, never the admin
  // portal; staff get a sidebar trimmed to the pages their role can open.
  if (me.role === "member") {
    const [planNameRes, gymsRes] = await Promise.all([
      backend<{ current_plan: { name: string } | null }>("/memberships/me/change-options").catch(() => ({ current_plan: null })),
      backend<{ organization_id?: string; id?: string; name: string; org_code: string; role: string }[]>("/auth/my-organizations").catch(() => []),
    ]);
    const planName = planNameRes.current_plan?.name ?? null;
    const gyms = gymsRes ?? [];
    return <MemberHome gymName={org.name} gymCode={org.org_code} status={me.member_status ?? null} planName={planName} gyms={gyms} currentOrgId={org.id} />;
  }

  let ownerEmail = "";
  let profile: Record<string, string | null> = {};
  if (!org.onboarding_complete) {
    try {
      profile = await backend<Record<string, string | null>>("/auth/me/profile");
      ownerEmail = profile.email ?? "";
    } catch {
      ownerEmail = "";
    }
  }

  const frame = (
    <div data-org-name={org.name} className="app-frame relative min-h-dvh bg-background text-foreground dark:[--app-dark-surface:color-mix(in_srgb,var(--surface),black_22%)] lg:flex">
      <a
        href="#app-content"
        className="sr-only focus:not-sr-only focus:absolute focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-brand focus:px-4 focus:py-2 focus:text-brand-foreground"
      >
        Skip to content
      </a>
      {org.onboarding_complete && <OfflineSyncStatus organizationId={org.id} />}
      {org.onboarding_complete && <CommandPalette industry={org.industry} role={me.role} />}
      <Sidebar
        orgName={org.name}
        orgCode={org.org_code}
        orgId={org.id}
        industry={org.industry}
        tier={org.saas_tier}
        role={me.role}
      />
      <div className="app-panel relative min-w-0 flex-1">
        <main id="app-content" tabIndex={-1} className="app-content mx-auto w-full min-w-0 max-w-[1240px]">
          {org.onboarding_complete ? (
            <AssistantShell orgId={org.id}>
              <TableSelection />
              <ViewTransition
                name="app-content"
                default="none"
                enter={{ default: "none", tab: "auto" }}
                exit={{ default: "none", tab: "auto" }}
              >
                {children}
              </ViewTransition>
            </AssistantShell>
          ) : children}
        </main>
      </div>
    </div>
  );

  return (
    <SettingsProvider>
      <script dangerouslySetInnerHTML={{ __html: GRID_BOOT_SCRIPT }} />
      <GridStyleSync />
      {org.onboarding_complete ? (
        <RealtimeProvider>
          <AssistantChatsProvider key={org.id}>{frame}</AssistantChatsProvider>
        </RealtimeProvider>
      ) : (
        <>
          <RequiredOnboarding email={ownerEmail} initial={{
            full_name: profile.full_name, phone: profile.phone, occupation: profile.occupation,
            education: profile.education, address: profile.address, city: profile.city,
            date_of_birth: profile.date_of_birth, gender: profile.gender,
            emergency_contact: profile.emergency_contact, venue: org.name === "Workspace setup" ? "" : org.name,
            industry: org.industry, country: org.country, timezone: org.timezone, currency: org.default_currency, tier: org.saas_tier,
          }} />
          {frame}
        </>
      )}
    </SettingsProvider>
  );
}
