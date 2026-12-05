import Link from "next/link";
import { PaymentTrendChart, type PaymentTrendPoint } from "@/components/PaymentTrendChart";
import { StatusDonut } from "@/components/StatusDonut";
import { DashboardBars, type BarRow } from "@/components/DashboardBars";
import { Check, ChevronRight, Circle, CircleDollarSign, Plus } from "lucide-react";
import { DashboardEmptyState, DashboardRetry } from "@/components/DashboardUI";
import { dashboardName, dashboardNumber } from "@/lib/dashboard-format";
import "./dashboard.css";
import { WorkspaceAction } from "@/components/WorkspaceAction";
import { DashboardTaskList } from "@/components/DashboardTaskList";
import { backend } from "@/lib/backend";
import { redirect } from "next/navigation";
import { isRedirectError } from "next/dist/client/components/redirect-error";
import {
  fmtDate,
  dateKeyInTimeZone,
  money,
  titleCase,
} from "@/lib/format";
import type {
  HeadlineMetrics,
  OrganizationOut,
  PaymentOut,
  ProfileOut,
  SaasStatusOut,
  PeriodReport,
  SetupChecklist,
  TaskOut,
  ClientAssignment,
  ClassSessionOut,
  StaffScheduleOut,
} from "@/lib/types";

async function safe<T>(p: Promise<T>): Promise<T | null> {
  try { return await p; } catch { return null; }
}

type Tone = "neutral" | "success" | "danger" | "warning" | "info";
type RetentionSummary = { scored: number; high: number; medium: number; revenue_at_risk: number; revenue_at_risk_by_currency?: Record<string, number> };
type RetentionRiskAction = { member_id: string; name: string | null; phone: string | null; band: string };
type LeadResponseSummary = { uncontacted: number };

type ChecklistFlag = Exclude<keyof SetupChecklist, "steps">;

const CHECKLIST_LABELS: Record<ChecklistFlag, string> = {
  gym_registered: "Gym registered",
  saas_active: "SaaS plan active",
  stripe_connected: "Connect Stripe (member payments)",
  plan_published: "Publish a membership plan",
  enrollment_configured: "Configure enrollment mode",
  staff_invited: "Invite your staff",
  office_configured: "Set office statuses & leave types",
  member_signup_unblocked: "Member signup unblocked",
};

/** Where each onboarding step sends you. Unknown codes fall back to Settings. */
const STEP_HREF: Record<string, string> = {
  stripe: "/app/settings?tab=payments",
  staff: "/app/staff",
  invoices: "/app/invoices",
  gym_registered: "/app/settings",
  saas_active: "/app/billing",
  stripe_connected: "/app/settings?tab=payments",
  plan_published: "/app/plans",
  enrollment_configured: "/app/settings",
  staff_invited: "/app/staff",
  office_configured: "/app/settings",
  member_signup_unblocked: "/app/members",
  offer: "/app/plans",
  enroll: "/app/settings",
  people: "/app/staff",
  companies: "/app/companies",
  courses: "/app/courses",
  done: "/app",
};

function ProgressBar({ value, label }: { value: number; label: string }) {
  const pct = Math.max(0, Math.min(100, value));
  return (
    <div role="progressbar" aria-label={label} aria-valuemin={0} aria-valuemax={100} aria-valuenow={pct} className="dash-progress">
      <div className="dash-progress-fill" style={{ width: `${pct}%` }} />
    </div>
  );
}

function paymentTrend(payments: PaymentOut[], timeZone: string): PaymentTrendPoint[] {
  const today = dateKeyInTimeZone(new Date(), timeZone);
  const days = Array.from({ length: 14 }, (_, index) => {
    const date = new Date(`${today}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - (13 - index));
    const label = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", timeZone: "UTC" }).format(date);
    return { date: date.toISOString().slice(0, 10), label, axisLabel: index % 2 === 0 ? label : "", count: 0 };
  });
  const byDate = new Map(days.map((day) => [day.date, day]));
  for (const payment of payments) {
    if (payment.status !== "succeeded" && payment.status !== "partially_refunded") continue;
    const day = byDate.get(dateKeyInTimeZone(new Date(payment.paid_at ?? payment.created_at), timeZone));
    if (day) day.count += 1;
  }
  return days;
}

/** Minimal inline SVG icons for payment methods — 16×16, currentColor */
function PaymentMethodIcon({ method }: { method: string }) {
  const cls = "dash-method-icon";
  if (method === "cash") {
    return (
      <span className={cls} aria-label="Cash" title="Cash">
        <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
          <rect x="1" y="4" width="13" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="7.5" cy="8" r="1.5" stroke="currentColor" strokeWidth="1.2" />
          <line x1="4" y1="4" x2="4" y2="4" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </span>
    );
  }
  if (method === "bank_transfer") {
    return (
      <span className={cls} aria-label="Bank transfer" title="Bank transfer">
        <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
          <path d="M1.5 7h12M7.5 1.5L13 5H2L7.5 1.5Z" stroke="currentColor" strokeWidth="1.2" strokeLinejoin="round" />
          <line x1="3" y1="7" x2="3" y2="11.5" stroke="currentColor" strokeWidth="1.2" />
          <line x1="7.5" y1="7" x2="7.5" y2="11.5" stroke="currentColor" strokeWidth="1.2" />
          <line x1="12" y1="7" x2="12" y2="11.5" stroke="currentColor" strokeWidth="1.2" />
          <line x1="1.5" y1="12" x2="13.5" y2="12" stroke="currentColor" strokeWidth="1.2" />
        </svg>
      </span>
    );
  }
  if (method === "mobile_wallet") {
    return (
      <span className={cls} aria-label="Mobile wallet" title="Mobile wallet">
        <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
          <rect x="4" y="1" width="7" height="13" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
          <line x1="6.5" y1="11.5" x2="8.5" y2="11.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </span>
    );
  }
  // card (default for "card", "stripe", or anything else)
  return (
    <span className={cls} aria-label="Card payment" title="Card payment">
      <svg width="15" height="15" viewBox="0 0 15 15" fill="none" aria-hidden="true">
        <rect x="1" y="3.5" width="13" height="8" rx="1.5" stroke="currentColor" strokeWidth="1.2" />
        <line x1="1" y1="6.5" x2="14" y2="6.5" stroke="currentColor" strokeWidth="1.5" />
        <line x1="3.5" y1="9.5" x2="6" y2="9.5" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
      </svg>
    </span>
  );
}

export default async function DashboardPage() {
  // Trainers and front desk have no owner dashboard: open their main page.
  try {
    const me = await backend<{ role: string }>("/auth/me");
    if (me.role === "trainer") redirect("/app/classes");
    if (me.role === "front_desk") redirect("/app/attendance");
  } catch (error) {
    if (isRedirectError(error)) throw error;
  }
  const currentUser = await safe(backend<{ role: string; user_id: string; member_id: string | null }>("/auth/me"));
  const canManageWorkspace = currentUser?.role === "owner" || currentUser?.role === "manager";
  const [metrics, checklist, saas, org, payments, profile, tasks] = await Promise.all([
    safe(backend<HeadlineMetrics>("/analytics/headline")),
    safe(backend<SetupChecklist>("/organizations/me/checklist")),
    safe(backend<SaasStatusOut>("/saas-billing/status")),
    safe(backend<OrganizationOut>("/organizations/me")),
    canManageWorkspace
      ? safe(backend<PaymentOut[]>(
          `/payments?since=${encodeURIComponent(new Date(new Date().getTime() - 15 * 86400000).toISOString())}`,
        ))
      : Promise.resolve(null),
    safe(backend<ProfileOut>("/auth/me/profile")),
    safe(backend<TaskOut[]>("/staff/tasks")),
  ]);

  const canViewBusinessMetrics = canManageWorkspace;
  const isTrainer = currentUser?.role === "trainer";
  const isFrontDesk = currentUser?.role === "front_desk";

  // Members by status, for the donut. Staff rows are left out.
  const directory = canViewBusinessMetrics ? await safe(backend<{ role: string; member_status: string }[]>("/members?role=member")) : null;
  const memberRows = (directory ?? []).filter((m) => m.role === "member");
  const countStatus = (...st: string[]) => memberRows.filter((m) => st.includes(m.member_status)).length;
  const memberSlices = [
    { key: "active", label: "Active", value: countStatus("active"), color: "var(--success)" },
    { key: "grace", label: "Due", value: countStatus("grace", "pending_payment"), color: "var(--warning)" },
    { key: "frozen", label: "Frozen", value: countStatus("frozen"), color: "var(--chart-1, var(--info))" },
    { key: "expired", label: "Expired", value: countStatus("expired"), color: "color-mix(in srgb, var(--foreground) 35%, transparent)" },
    { key: "ended", label: "Ended", value: countStatus("cancelled", "banned"), color: "var(--danger)" },
  ];

  const [trainerClients, workspaceClasses, mySchedule] = await Promise.all([
    isTrainer ? safe(backend<ClientAssignment[]>("/members/assigned-to-me")) : Promise.resolve(null),
    (isTrainer || canManageWorkspace) ? safe(backend<ClassSessionOut[]>("/classes")) : Promise.resolve(null),
    ["trainer", "front_desk", "manager"].includes(currentUser?.role ?? "")
      ? safe(backend<StaffScheduleOut[]>("/staff/schedule/mine"))
      : Promise.resolve(null),
  ]);
  const upcomingTrainerClasses = (workspaceClasses ?? [])
    .filter((session) => !session.cancelled && session.trainer_member_id === currentUser?.member_id && new Date(session.starts_at) >= new Date())
    .slice(0, 4);

  const currency = org?.default_currency ?? "USD";
  const industry = org?.industry ?? "gym";
  const isOffice = industry === "office";
  const isAcademy = industry === "academy";
  const deskLinks = isOffice ? [
    { href: "/app/invoices", label: "Outstanding invoices", detail: "Review open balances" },
    { href: "/app/companies", label: "Company accounts", detail: "Find billing contacts" },
  ] : [
    { href: "/app/front-desk", label: "Walk-ins", detail: "Register visitors and follow up" },
    { href: "/app/approvals", label: "Membership approvals", detail: "Review pending sign-ups" },
    { href: "/app/receipts", label: "Payment receipts", detail: "Review submitted receipts" },
  ];
  const [retentionSummary, leadResponseSummary] = canManageWorkspace && industry === "gym"
    ? await Promise.all([
        safe(backend<RetentionSummary>("/retention/summary")),
        safe(backend<LeadResponseSummary>("/leads/speed-report?days=30")),
      ])
    : [null, null];
  const retentionRisks = retentionSummary && retentionSummary.high + retentionSummary.medium > 0
    ? await safe(backend<RetentionRiskAction[]>("/retention/at-risk?min_score=40&limit=3"))
    : null;
  const riskByCurrency = Object.entries(retentionSummary?.revenue_at_risk_by_currency ?? {});
  const revenueAtRiskLabel = riskByCurrency.length
    ? riskByCurrency.map(([code, amount]) => money(amount, code)).join(", ")
    : money(retentionSummary?.revenue_at_risk ?? 0, currency);

  const today = new Date().toLocaleDateString("en-US", {
    timeZone: org?.timezone || "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  });

  const firstName = dashboardName(profile?.full_name, profile?.email);
  const timeZone = org?.timezone || "UTC";
  const todayKey = dateKeyInTimeZone(new Date(), timeZone);

  // Month to date vs the same days last month, for the revenue metric.
  const monthToDate = canViewBusinessMetrics && !isOffice ? await (async () => {
    const [year, month, day] = todayKey.split("-").map(Number);
    const pad = (n: number) => String(n).padStart(2, "0");
    const lastMonthYear = month === 1 ? year - 1 : year;
    const lastMonth = month === 1 ? 12 : month - 1;
    const lastMonthDays = new Date(Date.UTC(lastMonthYear, lastMonth, 0)).getUTCDate();
    const [current, previous] = await Promise.all([
      safe(backend<PeriodReport>(`/analytics/period?date_from=${year}-${pad(month)}-01&date_to=${todayKey}&compare=none`)),
      safe(backend<PeriodReport>(`/analytics/period?date_from=${lastMonthYear}-${pad(lastMonth)}-01&date_to=${lastMonthYear}-${pad(lastMonth)}-${pad(Math.min(day, lastMonthDays))}&compare=none`)),
    ]);
    if (!current) return null;
    const net = Number(current.currencies[currency]?.current.net ?? 0);
    const before = previous ? Number(previous.currencies[currency]?.current.net ?? 0) : null;
    const change = before === null ? null : before === 0 ? (net > 0 ? "new" : null) : ((net - before) / Math.abs(before)) * 100;
    return { net, change };
  })() : null;
  const mtdChange = !monthToDate ? null
    : typeof monthToDate.change === "number" ? `${monthToDate.change >= 0 ? "+" : ""}${monthToDate.change.toFixed(0)}% vs last month`
    : monthToDate.change === "new" ? "Up from $0 last month" : null;
  const mtdTone = monthToDate && typeof monthToDate.change === "number" ? (monthToDate.change >= 0 ? "up" : "down") : undefined;

  const openTasks = (tasks ?? []).filter((task) => !task.done).sort((a, b) =>
    (a.deadline ? new Date(a.deadline).getTime() : Number.POSITIVE_INFINITY) -
    (b.deadline ? new Date(b.deadline).getTime() : Number.POSITIVE_INFINITY),
  );
  const priorityTasks = openTasks.map((task) => {
    const dueDay = task.deadline?.slice(0, 10) ?? null;
    const overdue = dueDay !== null && dueDay < todayKey;
    const dueToday = dueDay === todayKey;
    return {
      ...task,
      overdue,
      dueToday,
      dueLabel: !task.deadline ? "No due date" : overdue ? `Overdue, ${fmtDate(task.deadline)}` : dueToday ? "Due today" : fmtDate(task.deadline),
    };
  });

  const stats: { label: string; value: number | null; currency?: string; suffix?: string; href: string; context: string; empty?: string; trend?: "up" | "down" }[] =
    !canViewBusinessMetrics ? [] : isOffice ? [
      { label: "Seats occupied", value: metrics?.occupied_seats ?? (metrics ? 0 : null), href: "/app/members", context: "Current occupancy" },
      { label: "Occupancy", value: metrics ? Math.round(metrics.occupancy_pct ?? 0) : null, suffix: "%", href: "/app/space", context: "Of available seats" },
      { label: "Monthly space revenue", value: metrics?.space_mrr ?? (metrics ? 0 : null), currency, href: "/app/payments", context: "Monthly recurring revenue" },
      { label: "Outstanding invoices", value: metrics?.outstanding_invoices ?? (metrics ? 0 : null), currency, href: "/app/invoices", context: "Awaiting payment" },
    ] : [
      { label: "Active members", value: metrics?.active_members ?? null, href: "/app/members", context: "Current memberships", empty: "Invite your first members" },
      monthToDate
        ? { label: "Revenue this month", value: monthToDate.net, currency, href: "/app/analytics", context: `${mtdChange ? `${mtdChange} · ` : ""}${money(metrics?.today_revenue ?? 0, currency)} today`, trend: mtdTone }
        : { label: "Today's revenue", value: metrics?.today_revenue ?? null, currency, href: "/app/analytics", context: "Payments received today", empty: "No payments yet today" },
      { label: "Check-ins today", value: metrics?.today_check_ins ?? null, href: "/app/attendance", context: "Visits recorded today", empty: "No visits yet today" },
      { label: "Pending approvals", value: metrics?.pending_approvals ?? null, href: "/app/approvals", context: "Ready for review", empty: "Nothing waiting for review" },
    ];

  // ── Setup checklist ─────────────────────────────────────────────────────
  const checklistItems = (checklist?.steps?.length
    ? checklist.steps.map((s) => ({ key: s.code, label: s.label, done: s.done }))
    : checklist
      ? (Object.keys(CHECKLIST_LABELS) as ChecklistFlag[]).map((k) => ({
          key: k,
          label: CHECKLIST_LABELS[k],
          done: checklist[k],
        }))
      : []) as { key: string; label: string; done: boolean }[];

  const totalSteps = checklistItems.length;
  const remaining = checklistItems.filter((i) => !i.done).length;
  const doneSteps = totalSteps - remaining;
  const setupPct = totalSteps ? Math.round((doneSteps / totalSteps) * 100) : 0;
  const nextStep = checklistItems.find((i) => !i.done) ?? null;

  const allSetCopy = isOffice
    ? "Your space is fully configured."
    : isAcademy
      ? "Your academy is fully configured."
      : "Your gym is fully configured.";

  // ── Needs attention ─────────────────────────────────────────────────────
  const attention: { key: string; label: string; value: string; href: string; tone: Tone; phone?: string | null; member_id?: string; personName?: string | null; priority: number }[] = [];
  if (metrics?.pending_receipts) {
    attention.push({ key: `pending-receipts:${todayKey}:${metrics.pending_receipts}`, label: "Review payment receipts", value: `${metrics.pending_receipts} waiting`, href: "/app/receipts", tone: "warning", priority: 3 });
  }
  if (leadResponseSummary?.uncontacted) {
    attention.push({ key: `untouched-leads:${todayKey}:${leadResponseSummary.uncontacted}`, label: "Contact untouched leads", value: `${leadResponseSummary.uncontacted} in the last 30 days`, href: "/app/leads", tone: "warning", priority: 0 });
  }
  if (retentionSummary && retentionSummary.high + retentionSummary.medium > 0) {
    if (retentionRisks?.length) {
      for (const member of retentionRisks) {
        attention.push({
          key: `at-risk:${todayKey}:${member.member_id}:${member.band}`,
          label: `Follow up with ${member.name || "member"}`,
          value: `${titleCase(member.band)} retention risk`,
          href: `/app/members?member=${encodeURIComponent(member.member_id)}`,
          tone: member.band === "high" ? "danger" : "warning",
          phone: member.phone,
          member_id: member.member_id,
          personName: member.name,
          priority: member.band === "high" ? 0 : 1,
        });
      }
    } else {
      attention.push({
        key: `at-risk-members:${todayKey}:${retentionSummary.high + retentionSummary.medium}`,
        label: "Follow up on at-risk members",
        value: `${retentionSummary.high + retentionSummary.medium} members (${revenueAtRiskLabel} at risk)`,
        href: "/app/members",
        tone: "danger",
        priority: 1,
      });
    }
  }
  if (metrics?.pending_approvals) {
    attention.push({ key: `pending-approvals:${todayKey}:${metrics.pending_approvals}`, label: "Resolve member approvals", value: `${metrics.pending_approvals} waiting`, href: "/app/approvals", tone: "warning", priority: 4 });
  }
  if (isOffice && (metrics?.outstanding_invoices ?? 0) > 0) {
    attention.push({ key: `outstanding-invoices:${todayKey}:${metrics!.outstanding_invoices}`, label: "Follow up on invoices", value: money(metrics!.outstanding_invoices ?? 0, currency), href: "/app/invoices", tone: "danger", priority: 3 });
  }

  const primaryAction = isFrontDesk
    ? { label: "Check in a member", href: "/app/attendance" }
    : isTrainer
      ? { label: "My tasks", href: "/app/tasks" }
      : canManageWorkspace && isOffice
        ? { label: "Add a company", href: "/app/companies" }
        : canManageWorkspace && isAcademy
          ? { label: "Create a course", href: "/app/courses" }
          : canManageWorkspace
            ? { label: "Invite a member", href: "/app/members?invite=1" }
            : { label: "My account", href: "/app/account" };

  const todaysClasses = (workspaceClasses ?? [])
    .filter((session) => !session.cancelled && dateKeyInTimeZone(new Date(session.starts_at), timeZone) === todayKey)
    .sort((a, b) => Date.parse(a.starts_at) - Date.parse(b.starts_at));
  const recentPayments = (payments ?? [])
    .filter((payment) => payment.status === "succeeded" || payment.status === "partially_refunded")
    .sort((a, b) => Date.parse(b.paid_at ?? b.created_at) - Date.parse(a.paid_at ?? a.created_at))
    .slice(0, 5);
  const formatTime = (value: string) => new Date(value).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", timeZone });
  const currencyForBars = recentPayments[0]?.currency ?? "USD";
  const byMethod = new Map<string, number>();
  for (const p of payments ?? []) {
    if (p.status !== "succeeded" && p.status !== "partially_refunded") continue;
    byMethod.set(p.method, (byMethod.get(p.method) ?? 0) + (p.amount - (p.refunded_amount ?? 0)));
  }
  const methodRows: BarRow[] = [...byMethod.entries()]
    .sort((a, b) => b[1] - a[1])
    .map(([method, amount]) => ({ label: titleCase(method), value: amount, display: money(amount, currencyForBars) }));
  const classRows: BarRow[] = todaysClasses.slice(0, 6).map((c) => ({
    label: `${c.title} · ${formatTime(c.starts_at)}`,
    value: c.booked_count,
    max: c.capacity,
    display: `${c.booked_count} of ${c.capacity}`,
    hint: `${Math.round((c.booked_count / Math.max(1, c.capacity)) * 100)}% full`,
  }));
  const trend = payments ? paymentTrend(payments, org?.timezone || "UTC") : null;

  const orgDisplayName = org?.name || "Workspace";
  const firstName2 = firstName ? `, ${firstName}` : "";
  const heading = `${orgDisplayName}`;
  const subHeading = firstName ? `Good to see you${firstName2}.` : null;
  const statusLabel = org ? titleCase(org.gym_status.replaceAll("_", " ")) : null;
  const openAttentionCount = openTasks.length + attention.length;
  const atRiskCount = (retentionSummary?.high ?? 0) + (retentionSummary?.medium ?? 0);

  const nextStepAction = nextStep?.key === "stripe" || nextStep?.key === "stripe_connected" ? "Connect payout account" : "Continue setup";

  // Setup card — rendered inside the right rail as a flat section
  const setupSection = canManageWorkspace && (checklist === null || remaining > 0) && (
    <section aria-label="Workspace setup">
      <div className="dash-section-heading">
        <div>
          <h2>Workspace setup</h2>
          {checklist && (
            <p className="dash-meta">{remaining === 0 ? "All steps complete" : `${doneSteps} of ${totalSteps} complete`}</p>
          )}
        </div>
        {checklist && (
          <span className="dash-count-label" data-active={remaining > 0}>
            {remaining === 0 ? "Done" : `${remaining} left`}
          </span>
        )}
      </div>
      {checklist === null ? (
        <DashboardRetry>Setup status couldn&apos;t load.</DashboardRetry>
      ) : (
        <div className="dash-panel">
          <div className="dash-setup-progress">
            <ProgressBar value={setupPct} label="Workspace setup completion" />
            <span className="dash-meta">{setupPct}%</span>
          </div>
          {nextStep ? (
            <div className="dash-next-step">
              <div>
                <span className="dash-meta">Next step</span>
                <strong>{nextStep.label}</strong>
              </div>
              <WorkspaceAction href={STEP_HREF[nextStep.key] ?? "/app/settings"} className="dash-action dash-action-primary">
                {nextStepAction}
              </WorkspaceAction>
            </div>
          ) : (
            <p className="dash-meta">{allSetCopy}</p>
          )}
          {checklistItems.length > 0 && (
            <details className="dash-checklist">
              <summary>
                <ChevronRight aria-hidden="true" />
                All setup steps
              </summary>
              <ul>
                {checklistItems.map((item) => (
                  <li key={item.key}>
                    {item.done ? <Check data-complete="true" aria-label="Complete" /> : <Circle aria-label="Incomplete" />}
                    <span>{item.label}</span>
                    {!item.done && (
                      <WorkspaceAction
                        href={STEP_HREF[item.key] ?? "/app/settings"}
                        label={`Open: ${item.label}`}
                        className="dash-link"
                      >
                        Open
                      </WorkspaceAction>
                    )}
                  </li>
                ))}
              </ul>
            </details>
          )}
        </div>
      )}
    </section>
  );

  return (
    <div className="dashboard">

      {/* ── Page header ─────────────────────────────────────────────────── */}
      <header className="dash-header">
        <div className="dash-header-copy">
          <h1>{heading}</h1>
          <p className="dash-subtitle">
            <span>{today}</span>
            {statusLabel && (
              <span className="dash-status-dot" data-open={org?.gym_status === "open"}>
                {statusLabel}
              </span>
            )}
            {canManageWorkspace && (
              <span>
                {openAttentionCount > 0
                  ? `${openAttentionCount} ${openAttentionCount === 1 ? "item" : "items"} waiting`
                  : subHeading ?? "All caught up"}
              </span>
            )}
          </p>
        </div>
        <div className="dash-header-actions">
          {canManageWorkspace && !isOffice && (
            <WorkspaceAction href="/app/cash" className="dash-action dash-action-secondary">
              <CircleDollarSign className="h-4 w-4" aria-hidden="true" />
              Log a payment
            </WorkspaceAction>
          )}
          <WorkspaceAction href={primaryAction.href} primary className="dash-action dash-action-primary">
            <Plus className="h-4 w-4" aria-hidden="true" />
            {primaryAction.label}
          </WorkspaceAction>
        </div>
      </header>

      {/* ── SaaS billing notices ─────────────────────────────────────────── */}
      {canManageWorkspace && saas?.saas_status === "past_due" && !saas.read_only && (
        <div className="dash-notice" role="status">
          <strong>Payment failed.</strong>{" "}
          {saas.retry_count > 0 ? `Stripe retry #${saas.retry_count} failed. ` : ""}
          Update your card in <Link href="/app/billing">Billing</Link> to avoid interruption.
        </div>
      )}
      {canManageWorkspace && saas?.read_only && (
        <div className="dash-notice" role="status">
          <strong>Account is read-only.</strong> Update <Link href="/app/billing">Billing</Link> to restore full access.
        </div>
      )}
      {canManageWorkspace && saas?.saas_status === "suspended" && (
        <div className="dash-notice" role="status">
          <strong>Account suspended.</strong> Contact support to reactivate your workspace.
        </div>
      )}

      {/* ── KPI strip — 4 metrics on the page, separated by thin dividers ── */}
      {canViewBusinessMetrics && (
        <section aria-label="Key metrics" className="dash-kpis">
          {stats.map((stat) =>
            stat.value === null ? (
              <div key={stat.label} className="dash-kpi">
                <p className="dash-stat-label">{stat.label}</p>
                <DashboardRetry>Metric unavailable.</DashboardRetry>
              </div>
            ) : (
              <Link
                href={stat.href}
                key={stat.label}
                className="dash-kpi"
                title={`${stat.label}: ${dashboardNumber(stat.value, stat.currency)}${stat.suffix ?? ""}`}
              >
                <span className="dash-stat-label">{stat.label}</span>
                <span className={`dash-stat-value${stat.value === 0 ? " dash-zero" : ""}`}>
                  {dashboardNumber(stat.value, stat.currency, true)}
                  {stat.suffix}
                </span>
                <span className="dash-stat-context" data-trend={stat.trend}>
                  {stat.value === 0 && stat.empty ? stat.empty : stat.context}
                </span>
              </Link>
            ),
          )}
        </section>
      )}

      {/* ── Main two-column layout ───────────────────────────────────────── */}
      <div className="dash-main">

        {/* ── Left column — work sections, flat, divider-separated ─────── */}
        <div className="dash-col">

          {/* Payment activity chart */}
          {canViewBusinessMetrics && (
            <section aria-label="Payment activity">
              <div className="dash-section-heading">
                <h2>Payment activity</h2>
                <Link href="/app/payments" className="dash-link">
                  View payments
                </Link>
              </div>
              {trend === null ? (
                <DashboardRetry>Payment activity couldn&apos;t load.</DashboardRetry>
              ) : (
                <PaymentTrendChart data={trend} />
              )}
            </section>
          )}

          {/* More charts, from data already on this page */}
          {canViewBusinessMetrics && (
            <div className="dash-ops-grid" aria-label="Revenue and classes">
              <section>
                <div className="dash-section-heading">
                  <div>
                    <h2>Revenue by method</h2>
                    <p className="dash-meta">Last 15 days, after refunds</p>
                  </div>
                </div>
                {payments === null ? (
                  <DashboardRetry>Payments couldn&apos;t load.</DashboardRetry>
                ) : methodRows.length ? (
                  <DashboardBars rows={methodRows} label="Revenue by payment method" />
                ) : (
                  <p className="dash-meta">No payments in the last 15 days.</p>
                )}
              </section>
              <section>
                <div className="dash-section-heading">
                  <div>
                    <h2>Class fill today</h2>
                    <p className="dash-meta">Booked against capacity</p>
                  </div>
                  <Link href="/app/classes" className="dash-link">Schedule</Link>
                </div>
                {workspaceClasses === null ? (
                  <DashboardRetry>Class schedule couldn&apos;t load.</DashboardRetry>
                ) : classRows.length ? (
                  <DashboardBars rows={classRows} label="Class fill today" />
                ) : (
                  <p className="dash-meta">No classes scheduled today.</p>
                )}
              </section>
            </div>
          )}

          {/* Trainer: clients + upcoming classes */}
          {isTrainer && (
            <div className="dash-ops-grid" aria-label="Trainer workspace">
              <section>
                <div className="dash-section-heading">
                  <h2>My clients</h2>
                  <span className="dash-count-label">{trainerClients?.length ?? "—"} assigned</span>
                </div>
                {trainerClients === null ? (
                  <DashboardRetry>Clients couldn&apos;t load.</DashboardRetry>
                ) : trainerClients.length ? (
                  <ul className="dash-record-list">
                    {trainerClients.slice(0, 5).map((client) => (
                      <li key={client.member_id}>
                        <Link href={`/app/members?member=${encodeURIComponent(client.member_id)}`}>
                          <span className="dash-record-title">{client.member_name || client.member_email}</span>
                          <span className="dash-meta">{titleCase(client.member_status)}</span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <DashboardEmptyState title="No clients assigned" href="/app/staff#my-clients" action="View my clients">
                    Assigned members appear here so you can follow their progress.
                  </DashboardEmptyState>
                )}
                {(trainerClients?.length ?? 0) > 5 && (
                  <Link href="/app/staff#my-clients" className="dash-link" style={{ marginTop: 10 }}>
                    View all {trainerClients?.length} clients
                  </Link>
                )}
              </section>

              <section>
                <div className="dash-section-heading">
                  <h2>Upcoming classes</h2>
                  <Link href="/app/classes" className="dash-link">Schedule</Link>
                </div>
                {workspaceClasses === null ? (
                  <DashboardRetry>Classes couldn&apos;t load.</DashboardRetry>
                ) : upcomingTrainerClasses.length ? (
                  <ul className="dash-record-list">
                    {upcomingTrainerClasses.map((session) => (
                      <li key={session.id}>
                        <div className="dash-record-row">
                          <div>
                            <span className="dash-record-title">{session.title}</span>
                            <span className="dash-meta">
                              {fmtDate(session.starts_at)},{" "}
                              {new Date(session.starts_at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit", timeZone })}
                            </span>
                          </div>
                          <span className="dash-meta">{session.booked_count} of {session.capacity}</span>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <DashboardEmptyState title="No upcoming classes" href="/app/classes" action="View schedule">
                    Your assigned sessions and bookings appear here.
                  </DashboardEmptyState>
                )}
              </section>
            </div>
          )}

          {/* Staff: upcoming shifts */}
          {["trainer", "front_desk", "manager"].includes(currentUser?.role ?? "") && (
            <section aria-label="My upcoming shifts">
              <div className="dash-section-heading">
                <h2>My upcoming shifts</h2>
                <Link href="/app/my-pay" className="dash-link">My pay</Link>
              </div>
              {mySchedule === null ? (
                <DashboardRetry>Shifts couldn&apos;t load.</DashboardRetry>
              ) : mySchedule.length ? (
                <ul className="dash-record-list">
                  {mySchedule.slice(0, 5).map((shift) => (
                    <li key={shift.id}>
                      <div className="dash-record-row">
                        <div>
                          <span className="dash-record-title">{fmtDate(shift.starts_at)}</span>
                          <span className="dash-meta">
                            {new Date(shift.starts_at + (shift.starts_at.endsWith("Z") ? "" : "Z")).toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                              timeZone,
                            })}
                            {" to "}
                            {new Date(shift.ends_at + (shift.ends_at.endsWith("Z") ? "" : "Z")).toLocaleTimeString([], {
                              hour: "numeric",
                              minute: "2-digit",
                              timeZone,
                            })}
                          </span>
                        </div>
                        {shift.note && <span className="dash-meta">{shift.note}</span>}
                      </div>
                    </li>
                  ))}
                </ul>
              ) : (
                <DashboardEmptyState title="No upcoming shifts" href="/app/my-pay" action="View my pay">
                  Your scheduled working hours appear here once assigned.
                </DashboardEmptyState>
              )}
            </section>
          )}

      {canManageWorkspace && (
        <section aria-label="Recent payments">
          <div className="dash-section-heading">
            <div>
              <h2>Recent payments</h2>
              <p className="dash-meta">Last 15 days</p>
            </div>
            <Link href="/app/payments" className="dash-link">View all</Link>
          </div>
          {payments === null ? (
            <DashboardRetry>Recent payments couldn&apos;t load.</DashboardRetry>
          ) : recentPayments.length ? (
            <ul className="dash-record-list">
              {recentPayments.map((payment) => (
                <li key={payment.id}>
                  <Link href="/app/payments" className="dash-payment-row">
                    <div className="dash-payment-left">
                      <PaymentMethodIcon method={payment.method} />
                      <div className="dash-payment-text">
                        <span className="dash-record-title">{titleCase(payment.method)} payment</span>
                        <span className="dash-meta">
                          {fmtDate(payment.paid_at ?? payment.created_at)}, {formatTime(payment.paid_at ?? payment.created_at)}
                          {payment.status === "partially_refunded" ? " (Partial refund)" : ""}
                        </span>
                      </div>
                    </div>
                    <span className="dash-record-figure">{money(payment.amount, payment.currency)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          ) : (
            <DashboardEmptyState title="No recent payments" href="/app/cash" action="Log a payment">
              Successful card and offline payments appear here.
            </DashboardEmptyState>
          )}
        </section>
      )}
        </div>

        {/* ── Right rail — priorities, retention, setup ─────────────────── */}
        <aside className="dash-rail" aria-label="Workspace priorities">

          {/* Priority queue */}
          <section>
            <DashboardTaskList
              tasks={priorityTasks}
              attention={attention}
              unavailable={tasks === null}
              storageKey={`acron-dashboard:${org?.id ?? "unknown"}`}
            />
          </section>

          {/* Members by status */}
          {canViewBusinessMetrics && directory && memberRows.length > 0 && (
            <section aria-label="Members by status">
              <div className="dash-section-heading">
                <h2>Members by status</h2>
                <Link href="/app/members" className="dash-link">Members</Link>
              </div>
              <StatusDonut slices={memberSlices} totalLabel="Members" />
            </section>
          )}

          {/* Member retention risk */}
          {atRiskCount > 0 && (
            <section aria-label="Member retention">
              <div className="dash-section-heading">
                <h2>Member retention</h2>
                <Link href="/app/retention" className="dash-link">Review members</Link>
              </div>
              <p className="dash-retention-count">
                <span className="dash-retention-num">{atRiskCount}</span>{" "}
                <span className="dash-retention-desc">{atRiskCount === 1 ? "member at risk" : "members at risk"}</span>
              </p>
              <p className="dash-meta">{revenueAtRiskLabel} estimated revenue at risk</p>
            </section>
          )}


          {/* Setup checklist */}
          {setupSection}

      {canManageWorkspace && (
        <section aria-labelledby="dash-desk-title" >
          <div className="dash-section-heading">
            <h2 id="dash-desk-title">{isOffice ? "Billing follow-up" : "Front desk"}</h2>
          </div>
          <ul className="dash-record-list">
            {deskLinks.map(({ href, label, detail }) => (
              <li key={href}>
                <Link href={href}>
                  <div>
                    <span className="dash-record-title">{label}</span>
                    <span className="dash-meta">{detail}</span>
                  </div>
                  <ChevronRight size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
        </aside>
      </div>
    </div>
  );
}
