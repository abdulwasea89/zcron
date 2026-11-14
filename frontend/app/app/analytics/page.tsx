"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Label,
  Line,
  Pie,
  PieChart,
  XAxis,
  YAxis,
} from "recharts";

import { AnalyticsDrilldownSheet, type Drill } from "@/components/analytics/AnalyticsDrilldownSheet";
import { PeriodControls, type Period } from "@/components/analytics/PeriodControls";

import { OperatingReportCard } from "@/components/OperatingReportCard";
import { PageHeader } from "@/components/PageHeader";
import { Alert, Button, Card, CardHeader, Spinner } from "@/components/ui";
import { Select as RadixSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ChartContainer,
  ChartLegend,
  ChartLegendContent,
  ChartTooltip,
  ChartTooltipContent,
  type ChartConfig,
} from "@/components/ui/chart";
import { api, ApiError } from "@/lib/api";
import { fmtDate, money, titleCase } from "@/lib/format";
import type { PeriodReport, RevenueAnalytics } from "@/lib/types";

/* ─── Helpers ─── */

const METHOD_LABELS: Record<string, string> = {
  card: "Card",
  cash: "Cash",
  bank_transfer: "Bank transfer",
  mobile_wallet: "Mobile wallet",
};

const STATUS_LABELS: Record<string, string> = {
  active: "Active",
  grace: "Grace",
  expired: "Expired",
  cancelled: "Cancelled",
  frozen: "Frozen",
  pending_payment: "Pending payment",
  pending_approval: "Pending approval",
  pending_activation: "Pending activation",
  banned: "Banned",
};

const STATUS_COLORS: Record<string, string> = {
  active: "var(--success)",
  grace: "var(--warning)",
  expired: "var(--danger)",
  cancelled: "var(--muted-foreground)",
  frozen: "var(--chart-3)",
  pending_payment: "var(--info)",
  pending_approval: "var(--warning)",
  pending_activation: "var(--info)",
  banned: "var(--danger)",
};

function Icon({ d, className }: { d: string; className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

const ICONS = {
  revenue: "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  members: "M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z",
} as const;

/** A label + value + share row with a thin bar, used in the breakdown panels. */
function BreakdownRow({
  color,
  label,
  value,
  pct,
}: {
  color: string;
  label: string;
  value: string;
  pct: number;
}) {
  return (
    <li className="px-5 py-3">
      <div className="flex items-center gap-2.5">
        <span className="h-2.5 w-2.5 shrink-0 rounded-[3px]" style={{ background: color }} aria-hidden="true" />
        <span className="flex-1 truncate text-sm text-foreground">{label}</span>
        <span className="text-sm font-medium tabular-nums text-foreground">{value}</span>
        <span className="w-9 text-right text-[13px] tabular-nums text-muted-foreground">{pct}%</span>
      </div>
      <div className="mt-2 h-1 w-full overflow-hidden rounded-full bg-foreground/[0.08]">
        <div className="h-full rounded-full" style={{ width: `${Math.max(2, pct)}%`, background: color }} />
      </div>
    </li>
  );
}

function ChartEmpty({ tone, title, hint }: { tone: "revenue" | "members"; title: string; hint: string }) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 border border-dashed border-foreground/15 px-6 py-16 text-center">
      <span className="mb-1 flex h-10 w-10 items-center justify-center rounded-full bg-foreground/[0.05] text-muted-foreground">
        {tone === "revenue" ? (
          <Icon d={ICONS.revenue} className="h-5 w-5" />
        ) : (
          <Icon d={ICONS.members} className="h-5 w-5" />
        )}
      </span>
      <p className="text-sm font-medium text-foreground">{title}</p>
      <p className="max-w-xs text-[13px] text-muted-foreground">{hint}</p>
    </div>
  );
}

type Tone = "good" | "bad" | "neutral";

/** "+12%" style change against the comparison window; null when there is none. */
function change(current: number, previous: number | null | undefined, higherIsBetter = true): { text: string; tone: Tone } | null {
  if (previous === null || previous === undefined) return null;
  if (previous === 0 && current === 0) return { text: "No change", tone: "neutral" };
  if (previous === 0) return { text: "New this period", tone: higherIsBetter ? "good" : "bad" };
  const pct = ((current - previous) / Math.abs(previous)) * 100;
  if (Math.abs(pct) < 0.5) return { text: "No change", tone: "neutral" };
  const up = pct > 0;
  return { text: `${up ? "↑" : "↓"} ${Math.abs(pct).toFixed(Math.abs(pct) < 10 ? 1 : 0)}%`, tone: up === higherIsBetter ? "good" : "bad" };
}

function Kpi({ label, value, previous, delta, onOpen, accent, note }: {
  label: string; value: string; previous?: string | null; delta: { text: string; tone: Tone } | null;
  onOpen?: () => void; accent?: boolean; note?: string;
}) {
  const body = (
    <>
      <span className="mb-1.5 block text-[12px] font-medium text-muted-foreground">{label}</span>
      <span className="block text-[22px] font-semibold leading-none tracking-tight tabular-nums text-foreground">{value}</span>
      {note && <span className="mt-1.5 block text-xs text-muted-foreground">{note}</span>}
      {delta && (
        <span className="mt-2.5 block text-xs">
          <span className={delta.tone === "good" ? "text-success" : delta.tone === "bad" ? "text-danger" : "text-muted-foreground"}>{delta.text}</span>
          {previous != null && <span className="text-muted-foreground"> · was {previous}</span>}
        </span>
      )}
      {onOpen && <span className="mt-2 block text-[11px] font-medium text-brand">View details →</span>}
    </>
  );
  const frame = `h-full rounded-lg border p-4 text-left sm:p-5 ${accent ? "border-brand/40 bg-brand/[0.04]" : "border-foreground/10 bg-card"}`;
  return onOpen
    ? <button type="button" onClick={onOpen} className={`${frame} transition-colors hover:border-foreground/25`}>{body}</button>
    : <div className={frame}>{body}</div>;
}

function startOfMonth() {
  const today = new Date();
  const pad = (n: number) => String(n).padStart(2, "0");
  const to = `${today.getFullYear()}-${pad(today.getMonth() + 1)}-${pad(today.getDate())}`;
  return { from: `${to.slice(0, 7)}-01`, to };
}

export default function AnalyticsPage() {
  const [period, setPeriod] = useState<Period>(() => ({ ...startOfMonth(), compare: "previous_period" }));
  const [report, setReport] = useState<PeriodReport | null>(null);
  const [snapshot, setSnapshot] = useState<RevenueAnalytics | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [selectedCurrency, setSelectedCurrency] = useState("");
  const [drill, setDrill] = useState<Drill | null>(null);

  const load = useCallback(async (next: Period) => {
    setBusy(true);
    setError("");
    try {
      const params = new URLSearchParams({ date_from: next.from, date_to: next.to, compare: next.compare });
      const [periodData, snapshotData] = await Promise.all([
        api.get<PeriodReport>(`/analytics/period?${params}`),
        api.get<RevenueAnalytics>("/analytics/revenue"),
      ]);
      setReport(periodData);
      setSnapshot(snapshotData);
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void load(period));
  }, [load, period]);

  const currencies = Object.keys(report?.currencies ?? {});
  const currency = selectedCurrency && currencies.includes(selectedCurrency)
    ? selectedCurrency
    : currencies.includes(report?.default_currency ?? "") ? report!.default_currency : currencies[0] ?? report?.default_currency ?? "USD";
  const money_ = report?.currencies[currency];
  const cur = money_?.current;
  const prev = money_?.previous ?? null;
  const comparing = report?.compare.mode !== "none";
  const membersCur = report?.members.current;
  const membersPrev = report?.members.previous ?? null;

  const methodEntries = useMemo(
    () => Object.entries(cur?.by_method ?? {}).map(([method, v]): [string, number, number | null] => [
      method, Number(v.net), prev ? Number(prev.by_method[method]?.net ?? 0) : null,
    ]).filter(([, net, before]) => net !== 0 || (before ?? 0) !== 0),
    [cur, prev],
  );
  const statusEntries = useMemo(
    () => Object.entries(snapshot?.member_count_by_status ?? {}).filter(([, count]) => count > 0),
    [snapshot],
  );
  const totalMethods = methodEntries.reduce((sum, [, net]) => sum + Math.max(net, 0), 0);
  const totalMembers = statusEntries.reduce((sum, [, count]) => sum + count, 0);

  const methodColors = useMemo(() => {
    const colors = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)"];
    return Object.fromEntries(methodEntries.map(([method], i) => [method, colors[i % colors.length]]));
  }, [methodEntries]);

  const trendConfig: ChartConfig = {
    net: { label: "This period", color: "var(--chart-1)" },
    previous: { label: report?.compare.mode === "previous_year" ? "Last year" : "Previous period", color: "var(--muted-foreground)" },
  };
  const trendData = (money_?.trend ?? []).map((t) => ({
    label: report?.bucket === "month" ? t.label : t.label.slice(5),
    bucket: t.label,
    net: Number(t.net),
    previous: t.previous_net === null ? undefined : Number(t.previous_net),
    previousLabel: t.previous_label,
  }));
  const hasTrend = trendData.some((t) => t.net !== 0 || (t.previous ?? 0) !== 0);

  const statusChartConfig = useMemo(() => {
    const config: ChartConfig = {};
    statusEntries.forEach(([status]) => {
      config[status] = { label: STATUS_LABELS[status] || titleCase(status), color: STATUS_COLORS[status] || "var(--muted-foreground)" };
    });
    return config;
  }, [statusEntries]);
  const statusChartData = useMemo(
    () => statusEntries.map(([status, count]) => ({
      status: STATUS_LABELS[status] || titleCase(status), count, fill: statusChartConfig[status]?.color || "var(--muted)",
    })),
    [statusEntries, statusChartConfig],
  );

  const fmt = (value: number) => money(value, currency);
  const openMoney = (title: string, extra: { method?: string; bucket?: string } = {}) =>
    setDrill({ kind: "money", title, from: period.from, to: period.to, currency, ...extra });
  const openMembers = (members: "new" | "ended") =>
    setDrill({ kind: "members", title: members === "new" ? "New members" : "Memberships ended", from: period.from, to: period.to, members });

  const compareLabel = report && report.compare.mode !== "none"
    ? `Compared with ${fmtDate(report.compare.date_from)} – ${fmtDate(report.compare.date_to)}`
    : "No comparison";

  return (
    <>
      <PageHeader
        title="Analytics"
        subtitle="Collections, members, and operating performance for the dates you choose"
        action={currencies.length > 1 ? (
          <label className="block text-sm font-medium text-foreground">Currency
            <RadixSelect value={currency} onValueChange={setSelectedCurrency}>
              <SelectTrigger aria-label="Currency" className="mt-1 h-10 min-w-28"><SelectValue /></SelectTrigger>
              <SelectContent>{currencies.map((code) => <SelectItem key={code} value={code}>{code}</SelectItem>)}</SelectContent>
            </RadixSelect>
          </label>
        ) : null}
      />

      <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
        <PeriodControls value={period} onChange={setPeriod} busy={busy} />
        {report && (
          <p className="text-xs text-muted-foreground">
            {fmtDate(report.date_from)} – {fmtDate(report.date_to)} · {compareLabel} · {report.timezone}
            {busy && " · Updating…"}
          </p>
        )}
      </div>

      {error && report && <div className="mb-4"><Alert onDismiss={() => setError("")}>{error}</Alert></div>}

      {report === null ? (
        error ? <section className="border border-border bg-card p-6"><Alert inline>{error}</Alert><Button className="mt-4" onClick={() => void load(period)}>Try again</Button></section> : <Spinner label="Loading analytics…" />
      ) : (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
            <Kpi accent label="Net collections" value={fmt(Number(cur?.net ?? 0))}
              delta={comparing ? change(Number(cur?.net ?? 0), prev ? Number(prev.net) : 0) : null}
              previous={comparing ? fmt(Number(prev?.net ?? 0)) : null}
              onOpen={() => openMoney("Net collections")} />
            <Kpi label="Collected" value={fmt(Number(cur?.gross ?? 0))}
              delta={comparing ? change(Number(cur?.gross ?? 0), prev ? Number(prev.gross) : 0) : null}
              previous={comparing ? fmt(Number(prev?.gross ?? 0)) : null} />
            <Kpi label="Refunded" value={fmt(Number(cur?.refunds ?? 0))}
              delta={comparing ? change(Number(cur?.refunds ?? 0), prev ? Number(prev.refunds) : 0, false) : null}
              previous={comparing ? fmt(Number(prev?.refunds ?? 0)) : null} />
            <Kpi label="New members" value={String(membersCur?.new_members ?? 0)}
              note={`${membersCur?.started_memberships ?? 0} started a membership`}
              delta={comparing ? change(membersCur?.new_members ?? 0, membersPrev?.new_members) : null}
              previous={comparing && membersPrev ? String(membersPrev.new_members) : null}
              onOpen={() => openMembers("new")} />
            <Kpi label="Memberships ended" value={String(membersCur?.ended_memberships ?? 0)}
              delta={comparing ? change(membersCur?.ended_memberships ?? 0, membersPrev?.ended_memberships, false) : null}
              previous={comparing && membersPrev ? String(membersPrev.ended_memberships) : null}
              onOpen={() => openMembers("ended")} />
            <Kpi label="Visits" value={String(membersCur?.visits ?? 0)}
              delta={comparing ? change(membersCur?.visits ?? 0, membersPrev?.visits) : null}
              previous={comparing && membersPrev ? String(membersPrev.visits) : null} />
          </div>
          <p className="-mt-3 text-xs text-muted-foreground">
            {report.active_members_now} active members today · {membersCur?.unique_visitors ?? 0} members visited in this period
          </p>

          <Card>
            <CardHeader
              title={`Net collections by ${report.bucket}`}
              subtitle={`${currency} · Select a bar to see its payments and refunds.`}
            />
            <div className="p-5">
              {!hasTrend ? (
                <ChartEmpty tone="revenue" title="No collections in this period" hint="Payments and refunds for the selected dates will appear here." />
              ) : (
                <ChartContainer config={trendConfig} className="aspect-auto h-[300px] w-full">
                  <ComposedChart data={trendData} margin={{ top: 10, right: 12, left: 12, bottom: 0 }}>
                    <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="4 4" />
                    <XAxis dataKey="label" tickLine={false} axisLine={false} tickMargin={8} minTickGap={16}
                      tick={{ style: { fill: "var(--foreground-muted)", fontSize: 12 } }} />
                    <YAxis tickLine={false} axisLine={false} tickMargin={8} width={80}
                      tick={{ style: { fill: "var(--foreground-muted)", fontSize: 12 } }} tickFormatter={(v: number) => fmt(v)} />
                    <ChartTooltip cursor={{ fill: "var(--foreground)", fillOpacity: 0.04 }}
                      content={<ChartTooltipContent formatter={(v) => fmt(v)} />} />
                    <ChartLegend content={<ChartLegendContent />} />
                    <Bar dataKey="net" fill="var(--color-net)" radius={[3, 3, 0, 0]} className="cursor-pointer"
                      onClick={(entry: { payload?: { bucket?: string } }) => {
                        const bucket = entry?.payload?.bucket;
                        if (bucket) openMoney(`Collections · ${bucket}`, { bucket });
                      }} />
                    {comparing && <Line dataKey="previous" type="linear" stroke="var(--color-previous)" strokeDasharray="5 4" dot={false} strokeWidth={1.5} />}
                  </ComposedChart>
                </ChartContainer>
              )}
            </div>
          </Card>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2">
              <CardHeader title="Net collections by payment method" subtitle="Select a method to see its payments." />
              {methodEntries.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No collections in this period.</p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {methodEntries.map(([method, net, before]) => {
                    const delta = comparing ? change(net, before ?? 0) : null;
                    return (
                      <li key={method}>
                        <button type="button" onClick={() => openMoney(`${METHOD_LABELS[method] || titleCase(method)} collections`, { method })}
                          className="block w-full text-left transition-colors hover:bg-foreground/[0.02]">
                          <BreakdownRow
                            color={methodColors[method] || "var(--muted)"}
                            label={`${METHOD_LABELS[method] || titleCase(method)}${delta ? ` · ${delta.text}` : ""}`}
                            value={fmt(net)}
                            pct={totalMethods ? Math.round((Math.max(net, 0) / totalMethods) * 100) : 0}
                          />
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </Card>
            <Card>
              <CardHeader title="How these numbers work" />
              <p className="px-5 pb-5 text-[13px] leading-6 text-muted-foreground">{report.basis}</p>
            </Card>
          </div>

          {/* Members */}
          <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
            <Card className="lg:col-span-2 lg:row-start-1">
              <CardHeader title="Members by status" subtitle="Today's breakdown of all members (not limited to the selected dates)." />
              <div className="p-5">
                {statusChartData.length === 0 ? (
                  <ChartEmpty tone="members" title="No members yet" hint="Once members join, their status breakdown will show here." />
                ) : (
                  <ChartContainer config={statusChartConfig} className="aspect-auto h-[280px] w-full">
                    <PieChart margin={{ top: 10, right: 12, left: 12, bottom: 0 }}>
                      <Pie data={statusChartData} dataKey="count" nameKey="status" cx="50%" cy="50%" innerRadius={68} outerRadius={104} strokeWidth={2} stroke="var(--background)">
                        {statusChartData.map((entry, i) => <Cell key={i} fill={entry.fill} />)}
                        <Label
                          content={({ viewBox }) => {
                            if (viewBox && "cx" in viewBox) {
                              return (
                                <text x={viewBox.cx} y={viewBox.cy} textAnchor="middle" dominantBaseline="middle">
                                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) - 6} className="fill-[var(--foreground)] text-[24px] font-semibold tabular-nums">{report.active_members_now}</tspan>
                                  <tspan x={viewBox.cx} y={(viewBox.cy ?? 0) + 16} className="fill-[var(--muted-foreground)] text-[10px] uppercase tracking-wide">Active</tspan>
                                </text>
                              );
                            }
                          }}
                        />
                      </Pie>
                      <ChartTooltip cursor={false} content={<ChartTooltipContent />} />
                      <ChartLegend content={<ChartLegendContent />} />
                    </PieChart>
                  </ChartContainer>
                )}
              </div>
            </Card>
            <Card className="lg:col-span-1 lg:col-start-3 lg:row-start-1">
              <CardHeader title="Member breakdown" subtitle="Count by membership status today." />
              {statusChartData.length === 0 ? (
                <p className="px-5 py-8 text-center text-[13px] text-muted-foreground">No members recorded yet.</p>
              ) : (
                <ul className="divide-y divide-[var(--border)]">
                  {statusEntries.map(([status, count]) => (
                    <BreakdownRow key={status} color={statusChartConfig[status]?.color || "var(--muted)"}
                      label={STATUS_LABELS[status] || titleCase(status)} value={String(count)}
                      pct={totalMembers ? Math.round((count / totalMembers) * 100) : 0} />
                  ))}
                </ul>
              )}
            </Card>
          </div>

          <section className="space-y-4 border-t border-border pt-6" aria-labelledby="analytics-operating-heading">
            <h2 id="analytics-operating-heading" className="text-lg font-semibold text-foreground">Operating finances</h2>
            <OperatingReportCard from={period.from} through={period.to} />
          </section>
        </div>
      )}

      <AnalyticsDrilldownSheet drill={drill} onClose={() => setDrill(null)} />
    </>
  );
}
