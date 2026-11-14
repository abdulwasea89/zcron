"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { RetentionCasesPanel } from "@/components/RetentionCasesPanel";
import { PageHeader } from "@/components/PageHeader";
import { InactivityLadderPanel } from "@/components/InactivityLadderPanel";
import { RetentionWinBackPanel } from "@/components/RetentionWinBackPanel";
import { NpsFeedbackPanel } from "@/components/NpsFeedbackPanel";
import { ChallengesAdminPanel } from "@/components/ChallengesAdminPanel";
import { Alert, Badge, Button, Input, Spinner } from "@/components/ui";
import { ApiError, api } from "@/lib/api";

type Severity = "silent" | "severe" | "moderate" | null;
type MemberRisk = {
  member_id: string;
  name: string | null;
  phone: string | null;
  status: string;
  score: number;
  band: string;
  trend: {
    eligible: boolean;
    baseline_weekly: number;
    recent_weekly: number;
    drop_ratio: number | null;
    is_drop: boolean;
    severity: Severity;
    recent_visits: number;
    baseline_visits: number;
    days_since_last_visit: number | null;
  };
  reasons: { code: string; label: string; weight: number }[];
  days_since_last_visit: number | null;
  recent_weekly: number;
  baseline_weekly: number;
};
type RetentionSummary = {
  scored: number;
  high: number;
  medium: number;
  low: number;
  attendance_drops: number;
  silent: number;
  revenue_at_risk: number;
};
type RetentionWin = {
  id: string;
  kind: "lead_converted" | "renewal_recovered";
  payment_id: string | null;
  lead_id: string | null;
  member_id: string | null;
  member_name: string;
  amount: number | null;
  currency: string | null;
  recovered_at: string;
  lead_source: string | null;
};
type SeverityFilter = "all" | Exclude<Severity, null>;
type RiskBandFilter = "all" | "high" | "medium" | "low";

const FILTERS: { key: SeverityFilter; label: string }[] = [
  { key: "all", label: "All declines" },
  { key: "silent", label: "No visits" },
  { key: "severe", label: "Severe" },
  { key: "moderate", label: "Moderate" },
];

function safeError(error: unknown) {
  return error instanceof ApiError ? error.message : "Could not load member retention.";
}

function riskTone(band: string): "danger" | "warning" | "success" {
  if (band === "high") return "danger";
  if (band === "medium") return "warning";
  return "success";
}

function visitsPerWeek(value: number) {
  return `${Number.isInteger(value) ? value : value.toFixed(1)} / week`;
}

function severityLabel(severity: Severity) {
  if (severity === "silent") return "No visits";
  if (severity === "severe") return "Severe drop";
  return "Moderate drop";
}

function severityTone(severity: Severity): "danger" | "warning" {
  return severity === "silent" || severity === "severe" ? "danger" : "warning";
}

function AttendanceBar({ baseline, recent }: { baseline: number; recent: number }) {
  const recentWidth = Math.max(0, Math.min(100, (recent / Math.max(baseline, 1)) * 100));
  return (
    <div className="mt-2 space-y-1.5" role="img" aria-label={`${recent} recent visits per week compared with ${baseline} baseline visits per week`}>
      <div className="h-1.5 overflow-hidden bg-foreground/[0.07]"><div className="h-full bg-foreground/35" style={{ width: "100%" }} /></div>
      <div className="h-1.5 overflow-hidden bg-foreground/[0.07]"><div className="h-full bg-warning" style={{ width: `${recentWidth}%` }} /></div>
      <div className="flex justify-between text-[10px] text-muted-foreground"><span>Baseline</span><span>Recent</span></div>
    </div>
  );
}

function Metric({ label, count, tone }: { label: string; count: number; tone?: "danger" | "warning" }) {
  return (
    <div className="border border-[var(--border)] bg-card px-4 py-4 sm:px-5">
      <p className="text-xs font-medium text-muted-foreground">{label}</p>
      <p className={`mt-1 text-2xl font-semibold tabular-nums ${tone === "danger" ? "text-danger" : tone === "warning" ? "text-warning" : "text-foreground"}`}>{count}</p>
    </div>
  );
}

export default function AttendanceRetentionPage() {
  const router = useRouter();
  const [caseMemberId, setCaseMemberId] = useState("");
  const [rows, setRows] = useState<MemberRisk[]>([]);
  const [riskRows, setRiskRows] = useState<MemberRisk[]>([]);
  const [summary, setSummary] = useState<RetentionSummary | null>(null);
  const [wins, setWins] = useState<RetentionWin[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [view, setView] = useState<"drops" | "risk" | "ladder" | "winback" | "feedback" | "challenges" | "cases">("drops");
  const [filter, setFilter] = useState<SeverityFilter>("all");
  const [riskFilter, setRiskFilter] = useState<RiskBandFilter>("all");
  const [query, setQuery] = useState("");
  const [creatingTaskFor, setCreatingTaskFor] = useState<string | null>(null);
  const [taskCreatedFor, setTaskCreatedFor] = useState<Set<string>>(() => new Set());

  const fetchData = useCallback(async () => {
    const [drops, risks, totals, recoveries] = await Promise.all([
      api.get<MemberRisk[]>("/retention/drops?limit=500"),
      api.get<MemberRisk[]>("/retention/at-risk?min_score=0&limit=500"),
      api.get<RetentionSummary>("/retention/summary"),
      api.get<RetentionWin[]>("/retention/wins?limit=5"),
    ]);
    return { drops, risks, totals, wins: recoveries };
  }, []);

  const refresh = useCallback(async () => {
    setError("");
    setLoading(true);
    try {
      const result = await fetchData();
      setRows(result.drops);
      setRiskRows(result.risks);
      setSummary(result.totals);
      setWins(result.wins);
    }
    catch (cause) { setError(safeError(cause)); }
    finally { setLoading(false); }
  }, [fetchData]);

  useEffect(() => {
    let cancelled = false;
    fetchData().then((result) => {
      if (!cancelled) {
        setRows(result.drops);
        setRiskRows(result.risks);
        setSummary(result.totals);
        setWins(result.wins);
      }
    })
      .catch((cause: unknown) => { if (!cancelled) setError(safeError(cause)); })
      .finally(() => { if (!cancelled) setLoading(false); });
    return () => { cancelled = true; };
  }, [fetchData]);

  const visibleDrops = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return rows.filter((row) => {
      const matchesSeverity = filter === "all" || row.trend.severity === filter;
      const matchesName = !needle || (row.name ?? "Member").toLocaleLowerCase().includes(needle);
      return matchesSeverity && matchesName;
    });
  }, [filter, query, rows]);

  const visibleRisks = useMemo(() => {
    const needle = query.trim().toLocaleLowerCase();
    return riskRows.filter((row) => {
      const matchesBand = riskFilter === "all" || row.band === riskFilter;
      const matchesName = !needle || (row.name ?? "Member").toLocaleLowerCase().includes(needle);
      return matchesBand && matchesName;
    });
  }, [query, riskFilter, riskRows]);

  const silentCount = rows.filter((row) => row.trend.severity === "silent").length;
  const severeCount = rows.filter((row) => row.trend.severity === "severe").length;
  const moderateCount = rows.filter((row) => row.trend.severity === "moderate").length;

  async function createFollowUpTask(row: MemberRisk) {
    setCreatingTaskFor(row.member_id);
    try {
      await api.post("/staff/tasks", {
        title: `Follow up: ${row.name || "member"}`,
        description: `Review ${row.name || "this member"}'s retention risk (${row.reasons.map((reason) => reason.label).join("; ") || "elevated risk score"}). Open member: /app/members?member=${encodeURIComponent(row.member_id)}`,
        deadline: new Date().toISOString(),
      });
      setTaskCreatedFor((current) => new Set(current).add(row.member_id));
      toast.success("Follow-up task added to the team queue.");
    } catch (cause) {
      toast.error(cause instanceof ApiError ? cause.message : "Could not create follow-up task.");
    } finally {
      setCreatingTaskFor(null);
    }
  }

  return (
    <div className="retention-page">
      <PageHeader title="Member retention" subtitle="Understand who may need support and what signals are driving the risk." />

      <section aria-label="Recent membership wins" className="mb-6 border border-[var(--border)] bg-card">
        <div className="flex items-baseline justify-between gap-3 border-b border-[var(--border)] px-4 py-3 sm:px-5">
          <div><h2 className="text-sm font-semibold text-foreground">Recent wins</h2><p className="mt-0.5 text-xs text-muted-foreground">New members joined and past-due memberships recovered.</p></div>
          <span className="text-xs text-muted-foreground">Last 5</span>
        </div>
        {wins.length ? <ul className="divide-y divide-[var(--border)]">{wins.map((win) => <li key={win.id} className="flex items-center justify-between gap-4 px-4 py-3 sm:px-5">
          <div className="min-w-0"><p className="truncate text-sm font-medium text-foreground">{win.member_name}</p><p className="text-xs text-muted-foreground">{win.kind === "lead_converted" ? "New member joined" : "Renewal recovered"} · {new Date(win.recovered_at).toLocaleDateString()}{win.lead_source ? ` · Source: ${win.lead_source.replaceAll("_", " ")}` : ""}</p></div>
          {win.amount !== null && win.currency ? <p className="shrink-0 text-sm font-semibold tabular-nums text-success">{new Intl.NumberFormat(undefined, { style: "currency", currency: win.currency }).format(win.amount)}</p> : <Badge tone="success">Joined</Badge>}
        </li>)}</ul> : <p className="px-4 py-4 text-sm text-muted-foreground sm:px-5">No recent joins or recovered renewals yet.</p>}
      </section>

      <div className="mb-5 flex gap-2 border-b border-[var(--border)]" role="tablist" aria-label="Retention views">
        <button type="button" role="tab" aria-selected={view === "drops"} onClick={() => setView("drops")} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "drops" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Attendance trends <span className="ml-1 text-xs tabular-nums">{rows.length}</span></button>
        <button type="button" role="tab" aria-selected={view === "risk"} onClick={() => setView("risk")} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "risk" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Churn risk <span className="ml-1 text-xs tabular-nums">{summary ? summary.high + summary.medium : "—"}</span></button>
        <button type="button" role="tab" aria-selected={view === "cases"} onClick={() => { setCaseMemberId(""); setView("cases"); }} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "cases" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Cases</button>
        <button type="button" role="tab" aria-selected={view === "ladder"} onClick={() => setView("ladder")} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "ladder" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Inactivity ladder</button>
        <button type="button" role="tab" aria-selected={view === "winback"} onClick={() => setView("winback")} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "winback" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Win-back & celebrations</button>
        <button type="button" role="tab" aria-selected={view === "feedback"} onClick={() => setView("feedback")} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "feedback" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Member feedback</button>
        <button type="button" role="tab" aria-selected={view === "challenges"} onClick={() => setView("challenges")} className={`border-b-2 px-3 py-2.5 text-sm font-medium ${view === "challenges" ? "retention-active-tab border-brand text-foreground" : "border-transparent text-muted-foreground hover:text-foreground"}`}>Challenges</button>
      </div>

      {view === "cases" ? <RetentionCasesPanel key={caseMemberId || "cases"} focusMemberId={caseMemberId} /> : view === "feedback" ? <NpsFeedbackPanel /> : view === "challenges" ? <ChallengesAdminPanel /> : view === "winback" ? <RetentionWinBackPanel /> : view === "ladder" ? <InactivityLadderPanel /> : <>
      {view === "drops" ? <>
        <section aria-label="Attendance drop overview" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="Members with a drop" count={rows.length} />
          <Metric label="No visits in 14 days" count={silentCount} tone={silentCount ? "danger" : undefined} />
          <Metric label="Severe drop" count={severeCount} tone={severeCount ? "danger" : undefined} />
          <Metric label="Moderate drop" count={moderateCount} tone={moderateCount ? "warning" : undefined} />
        </section>

        <div className="retention-note mb-5 border border-info/25 bg-info-bg px-4 py-3 text-sm leading-6 text-foreground">
          Each alert compares the member’s recent 14 days with their own previous 56-day attendance. A drop means their current weekly pace is half or less of their established routine. Members need at least 21 days of tenure and an average of one baseline visit per week to qualify.
        </div>
      </> : <>
        <section aria-label="Churn risk overview" className="mb-6 grid grid-cols-2 gap-3 lg:grid-cols-4">
          <Metric label="Members scored" count={summary?.scored ?? 0} />
          <Metric label="High risk · 70–100" count={summary?.high ?? 0} tone={summary?.high ? "danger" : undefined} />
          <Metric label="Medium risk · 40–69" count={summary?.medium ?? 0} tone={summary?.medium ? "warning" : undefined} />
          <Metric label="Low risk · 0–39" count={summary?.low ?? 0} />
        </section>
        <div className="retention-note mb-5 border border-info/25 bg-info-bg px-4 py-3 text-sm leading-6 text-foreground">Risk is a deterministic 0–100 support-priority score, not a probability of cancellation. It combines attendance changes, inactivity, membership/payment state, and early onboarding signals. Each row lists the signals and points behind its score.</div>
      </>}

      <section className="border border-[var(--border)] bg-card">
        <div className="flex flex-col gap-4 border-b border-[var(--border)] p-4 sm:p-5">
          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
            <div><h2 className="text-sm font-semibold text-foreground">{view === "drops" ? "Members to check in with" : "Member risk roster"}</h2><p className="mt-1 text-xs text-muted-foreground">{view === "drops" ? "Sorted from the largest attendance decline to the smallest." : "Highest risk scores first. Open a member to review their full account."}</p></div>
            <label className="w-full sm:max-w-xs"><span className="sr-only">Search members</span><Input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search member name" /></label>
          </div>
          <div className="flex gap-2 overflow-x-auto pb-1" aria-label={view === "drops" ? "Filter attendance declines" : "Filter churn risk band"}>
            {(view === "drops" ? FILTERS : ([
              { key: "all", label: "All scored" }, { key: "high", label: "High risk" }, { key: "medium", label: "Medium risk" }, { key: "low", label: "Low risk" },
            ] as { key: RiskBandFilter; label: string }[])).map((item) => {
              if (view === "risk") {
                const key = item.key as RiskBandFilter;
                const count = key === "all" ? riskRows.length : riskRows.filter((row) => row.band === key).length;
                return <button key={key} type="button" aria-pressed={riskFilter === key} onClick={() => setRiskFilter(key)} className={`min-h-9 shrink-0 border px-3 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${riskFilter === key ? "border-brand bg-brand text-brand-foreground" : "border-[var(--border)] text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"}`}>{item.label}<span className="ml-1.5 tabular-nums opacity-75">{count}</span></button>;
              }
              const count = item.key === "all" ? rows.length : rows.filter((row) => row.trend.severity === item.key).length;
              return <button key={item.key} type="button" aria-pressed={filter === item.key} onClick={() => setFilter(item.key as SeverityFilter)} className={`min-h-9 shrink-0 border px-3 text-xs font-medium transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand ${filter === item.key ? "border-brand bg-brand text-brand-foreground" : "border-[var(--border)] text-muted-foreground hover:bg-foreground/[0.04] hover:text-foreground"}`}>
                {item.label}<span className="ml-1.5 tabular-nums opacity-75">{count}</span>
              </button>;
            })}
          </div>
        </div>

        {loading ? <div className="flex justify-center p-10"><Spinner label="Loading member retention…" /></div>
          : error ? <div className="p-6" role="alert"><Alert inline tone="danger">{error}</Alert><Button variant="secondary" className="mt-3" onClick={() => void refresh()}>Try again</Button></div>
          : view === "risk" ? visibleRisks.length === 0 ? <div className="p-10 text-center"><h3 className="text-sm font-semibold text-foreground">{riskRows.length ? "No matching members" : "No member risk scores yet"}</h3><p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted-foreground">{riskRows.length ? "Try another risk band or search term." : "Risk scores will appear when there are active member records to assess."}</p></div>
          : <>
            <div className="hidden grid-cols-[minmax(150px,1fr)_minmax(180px,0.8fr)_minmax(240px,1.7fr)_minmax(120px,0.7fr)] gap-4 px-5 py-3 text-[10px] font-medium uppercase tracking-widest text-muted-foreground md:grid"><span>Member</span><span>Risk score</span><span>Signals and reasons</span><span>Last visit</span></div>
            <ul className="divide-y divide-[var(--border)]">{visibleRisks.map((row) => {
              const days = row.trend.days_since_last_visit;
              const href = `/app/members?member=${encodeURIComponent(row.member_id)}`;
              return <li key={row.member_id} className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-[minmax(150px,1fr)_minmax(180px,0.8fr)_minmax(240px,1.7fr)_minmax(120px,0.7fr)] md:items-center">
                <div className="min-w-0"><button type="button" onClick={() => router.push(href)} className="block max-w-full truncate text-left text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">{row.name || "Member"}</button><span className="mt-1 block text-xs capitalize text-muted-foreground">{row.status.replaceAll("_", " ")}</span></div>
                <div><div className="flex items-center gap-2"><span className="text-lg font-semibold tabular-nums text-foreground">{row.score}<span className="text-xs font-normal text-muted-foreground"> / 100</span></span><Badge tone={riskTone(row.band)}>{row.band} risk</Badge></div><div className="mt-2 h-1.5 overflow-hidden bg-foreground/[0.07]" role="img" aria-label={`Risk score ${row.score} out of 100`}><div className={`h-full ${row.band === "high" ? "bg-danger" : row.band === "medium" ? "bg-warning" : "bg-success"}`} style={{ width: `${row.score}%` }} /></div></div>
                <div className="space-y-1.5">{row.reasons.length ? row.reasons.map((reason) => <div key={reason.code} className="flex items-start justify-between gap-3 text-xs"><span className="leading-5 text-foreground">{reason.label}</span><span className="shrink-0 tabular-nums text-muted-foreground">+{reason.weight}</span></div>) : <p className="text-xs text-muted-foreground">No elevated risk signals</p>}<div className="flex flex-wrap gap-1"><Button variant="ghost" className="px-2 text-xs" onClick={() => { setCaseMemberId(row.member_id); setView("cases"); }}>Manage case</Button><Button variant="ghost" className="-ml-2 px-2 text-xs" onClick={() => router.push(href)}>Open member</Button>{row.phone && <a href={`tel:${row.phone}`} aria-label={`Call ${row.name || "member"}`} className="inline-flex min-h-9 items-center px-2 text-xs font-medium text-brand underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">Call</a>}{row.band !== "low" && <Button variant="ghost" className="px-2 text-xs" disabled={creatingTaskFor !== null || taskCreatedFor.has(row.member_id)} onClick={() => void createFollowUpTask(row)}>{taskCreatedFor.has(row.member_id) ? "Task added" : creatingTaskFor === row.member_id ? "Adding…" : "Create follow-up task"}</Button>}</div></div>
                <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">Last visit</span><p className="mt-0.5 text-sm text-foreground">{days == null ? "No recorded visit" : days === 0 ? "Today" : `${days} days ago`}</p></div>
              </li>;
            })}</ul>
          </>
          : visibleDrops.length === 0 ? <div className="p-10 text-center"><h3 className="text-sm font-semibold text-foreground">{rows.length ? "No matching members" : "No attendance drops detected"}</h3><p className="mx-auto mt-1 max-w-md text-sm leading-6 text-muted-foreground">{rows.length ? "Try another filter or search term." : "Eligible members whose attendance falls to half or less of their personal baseline will appear here."}</p></div>
          : <>
            <div className="hidden grid-cols-[minmax(150px,1.25fr)_minmax(170px,1.25fr)_minmax(130px,1fr)_minmax(130px,0.8fr)_minmax(120px,0.8fr)] gap-4 px-5 py-3 text-[10px] font-medium uppercase tracking-widest text-muted-foreground md:grid"><span>Member</span><span>Visits per week</span><span>Attendance change</span><span>Last visit</span><span>Signal</span></div>
            <ul className="divide-y divide-[var(--border)]">
              {visibleDrops.map((row) => {
                const dropPercent = row.trend.drop_ratio == null ? null : Math.max(0, Math.round((1 - row.trend.drop_ratio) * 100));
                const daysSince = row.trend.days_since_last_visit;
                const lastVisit = daysSince == null ? "No recorded visit" : daysSince === 0 ? "Today" : `${daysSince} days ago`;
                const memberHref = `/app/members?member=${encodeURIComponent(row.member_id)}`;
                return <li key={row.member_id}>
                  <div className="grid gap-4 px-4 py-4 sm:px-5 md:grid-cols-[minmax(150px,1.25fr)_minmax(170px,1.25fr)_minmax(130px,1fr)_minmax(130px,0.8fr)_minmax(120px,0.8fr)] md:items-center">
                    <div className="min-w-0"><button type="button" onClick={() => router.push(memberHref)} className="block max-w-full truncate text-left text-sm font-medium text-foreground underline-offset-4 hover:underline focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand">{row.name || "Member"}</button><span className="mt-1 block text-xs capitalize text-muted-foreground">{row.status.replaceAll("_", " ")}</span></div>
                    <div className="grid grid-cols-2 gap-3 md:block">
                      <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">Usual pace</span><p className="mt-0.5 text-sm font-medium tabular-nums text-foreground">{visitsPerWeek(row.trend.baseline_weekly)}</p></div>
                      <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">Recent pace</span><p className="mt-0.5 text-sm font-medium tabular-nums text-warning">{visitsPerWeek(row.trend.recent_weekly)}</p></div>
                      <AttendanceBar baseline={row.trend.baseline_weekly} recent={row.trend.recent_weekly} />
                    </div>
                    <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">Change</span><p className="mt-0.5 text-sm font-semibold tabular-nums text-foreground">{dropPercent == null ? "—" : `↓ ${dropPercent}%`}</p><p className="text-xs text-muted-foreground">{row.trend.baseline_visits} baseline · {row.trend.recent_visits} recent visits</p></div>
                    <div><span className="text-[10px] uppercase tracking-wider text-muted-foreground md:hidden">Last visit</span><p className="mt-0.5 text-sm text-foreground">{lastVisit}</p></div>
                    <div className="flex items-center justify-between gap-3 md:block"><Badge tone={severityTone(row.trend.severity)}>{severityLabel(row.trend.severity)}</Badge><Button variant="ghost" className="px-2 text-xs md:mt-2" onClick={() => router.push(memberHref)}>Open member</Button></div>
                  </div>
                </li>;
              })}
            </ul>
          </>}
      </section>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Retention signals are decision support for staff. They do not contact members or change membership status automatically.</p>
      </>}
    </div>
  );
}
