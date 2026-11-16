import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";

import { AppScreen } from "@/components/app-screen";
import { CHART_COLORS, ColumnStrip, TrendLine } from "@/components/charts";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { money } from "@/lib/format";
import { fonts } from "@/lib/theme";
import type { RevenueAnalytics } from "@/types/api";

interface PeriodTotals {
  gross: string;
  refunds: string;
  net: string;
  payments: number;
  refund_count: number;
  by_method: Record<string, { gross: string; refunds: string; net: string }>;
}
interface PeriodReport {
  date_from: string;
  date_to: string;
  default_currency: string;
  currencies: Record<string, {
    current: PeriodTotals;
    previous: PeriodTotals | null;
    trend: { label: string; net: string; previous_net?: string | null }[];
  }>;
}

type RangeKey = "week" | "month" | "3m" | "12m";
const RANGES: { key: RangeKey; label: string; days: number; vs: string }[] = [
  { key: "week", label: "This week", days: 7, vs: "last week" },
  { key: "month", label: "This month", days: 30, vs: "last month" },
  { key: "3m", label: "3 months", days: 90, vs: "the 3 months before" },
  { key: "12m", label: "12 months", days: 365, vs: "the year before" },
];

const EVENTS = ["payment.recorded", "membership.changed", "receipt.processed"];
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const DAYS = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const METHOD: Record<string, { label: string; icon: keyof typeof Ionicons.glyphMap }> = {
  card: { label: "Card", icon: "card-outline" },
  cash: { label: "Cash", icon: "cash-outline" },
  bank_transfer: { label: "Bank transfer", icon: "business-outline" },
  mobile_wallet: { label: "Mobile wallet", icon: "phone-portrait-outline" },
};
const STATUS_COLORS: Record<string, string> = {
  active: "#83c79a", grace: "#ddb76d", pending_payment: "#5b9fed", frozen: "#70b5b5",
  expired: "#9ca3af", cancelled: "#a376ed", banned: "#f07676",
};

const iso = (d: Date) => d.toISOString().slice(0, 10);
const num = (s: string | null | undefined) => Number(s ?? 0) || 0;
const pretty = (s: string) => s.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase());

/** "2026-08" → "Aug"; "2026-11-16" → "Mon" (a week) or "16" (a month). */
function bucketLabel(label: string, range: RangeKey) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(label);
  if (!m) return label;
  if (!m[3]) return MONTHS[Number(m[2]) - 1] ?? m[2];
  if (range === "week") return DAYS[new Date(`${label}T12:00:00`).getDay()];
  return String(Number(m[3]));
}

/** Money without trailing ".00" for compact chart labels. */
const compact = (n: number, currency: string) => money(n, currency).replace(/\.00$/, "");

/**
 * Revenue, laid out like a finance app's analytics screen: one big figure with
 * its change against the period before, a strip of columns you can tap for
 * each day/month, the period compared with the one before as a line, then
 * where the money came from and who's paying. All four ranges load up front,
 * so switching just swaps the numbers.
 */
export default function Revenue() {
  const p = usePalette();
  const [range, setRange] = useState<RangeKey>("week");
  const [pickerOpen, setPickerOpen] = useState(false);

  const paths = useMemo(() => {
    const to = new Date();
    const make = (d: number) => `/analytics/period?date_from=${iso(new Date(to.getTime() - (d - 1) * 86_400_000))}&date_to=${iso(to)}&compare=previous_period`;
    return { week: make(7), month: make(30), "3m": make(90), "12m": make(365) } as const;
  }, []);
  const byRange = {
    week: useGet<PeriodReport>(paths.week, EVENTS),
    month: useGet<PeriodReport>(paths.month, EVENTS),
    "3m": useGet<PeriodReport>(paths["3m"], EVENTS),
    "12m": useGet<PeriodReport>(paths["12m"], EVENTS),
  };
  const period = byRange[range];
  const members = useGet<RevenueAnalytics>("/analytics/revenue", EVENTS);
  const refresh = () => { period.refetch(); members.refetch(); };

  // Until the chosen range has arrived, keep the last numbers (dimmed).
  const last = useRef<PeriodReport | null>(null);
  if (period.data) last.current = period.data;
  const report = period.data ?? last.current;
  const updating = !period.data && !!last.current;

  const screen = (children: React.ReactNode) => (
    <AppScreen title="Revenue" showBackButton onRefresh={refresh}>{children}</AppScreen>
  );

  if (period.forbidden || members.forbidden) {
    return screen(<EmptyState icon="lock" title="No access" message="Only owners and managers can view revenue." />);
  }
  if (!report) {
    return screen(period.loading ? <DashboardSkeleton variant="revenue" /> : <DashboardError message={period.error ?? "Couldn't load revenue."} onRetry={refresh} />);
  }

  const meta = RANGES.find((r) => r.key === range)!;
  const currency = report.default_currency in report.currencies ? report.default_currency : Object.keys(report.currencies)[0] ?? report.default_currency;
  const block = report.currencies[currency];
  const net = num(block?.current.net);
  const prevNet = block?.previous ? num(block.previous.net) : null;
  const change = prevNet && prevNet > 0 ? ((net - prevNet) / prevNet) * 100 : null;
  const gross = num(block?.current.gross);
  const refunds = num(block?.current.refunds);
  const payments = block?.current.payments ?? 0;

  const trend = (block?.trend ?? []).map((t) => ({ label: bucketLabel(t.label, range), value: num(t.net), previous: num(t.previous_net) }));
  const methods = Object.entries(block?.current.by_method ?? {})
    .map(([m, v]) => ({ key: m, value: num(v.net) }))
    .filter((s) => s.value > 0)
    .sort((a, b) => b.value - a.value);
  const methodTotal = methods.reduce((sum, m) => sum + m.value, 0) || 1;
  const statuses = Object.entries(members.data?.member_count_by_status ?? {}).sort((a, b) => b[1] - a[1]);
  const totalMembers = statuses.reduce((s, [, c]) => s + c, 0);

  const [whole, cents] = money(net, currency).split(/(?=[.,]\d{2}$)/);

  return screen(
    <>
      {/* Headline: label + range picker, the figure, its change */}
      <View className="mb-1 flex-row items-center justify-between">
        <Text type="body-sm" className="text-muted">Net revenue</Text>
        <Pressable onPress={() => setPickerOpen((o) => !o)} accessibilityRole="button" accessibilityLabel={`Range: ${meta.label}. Change`} className="h-8 flex-row items-center gap-1 rounded-full px-3 active:opacity-70" style={{ borderWidth: 1, borderColor: p.border }}>
          {updating ? <ActivityIndicator size="small" color={p.muted} style={{ transform: [{ scale: 0.7 }] }} /> : null}
          <Text type="body-xs" weight="semibold" className="text-foreground">{meta.label}</Text>
          <Ionicons name={pickerOpen ? "chevron-up" : "chevron-down"} size={13} color={p.muted} />
        </Pressable>
      </View>
      {pickerOpen ? (
        <View className="mb-2 flex-row flex-wrap justify-end gap-1.5">
          {RANGES.map((r) => (
            <Pressable key={r.key} onPress={() => { setRange(r.key); setPickerOpen(false); }} accessibilityRole="radio" accessibilityState={{ selected: r.key === range }} className="h-8 justify-center rounded-full px-3" style={{ backgroundColor: r.key === range ? p.ink : p.surfaceSecondary }}>
              <Text type="body-xs" weight="semibold" style={{ color: r.key === range ? p.inkForeground : p.foreground }}>{r.label}</Text>
            </Pressable>
          ))}
        </View>
      ) : null}

      <View style={{ opacity: updating ? 0.5 : 1 }}>
        <Text accessibilityLabel={money(net, currency)} className="text-foreground">
          <Text style={{ fontFamily: fonts.semibold, fontSize: 38, letterSpacing: -1.2 }} className="text-foreground">{whole}</Text>
          <Text style={{ fontFamily: fonts.medium, fontSize: 22 }} className="text-muted">{cents}</Text>
        </Text>
        <View className="mt-1 flex-row items-center gap-1.5">
          {change != null ? (
            <>
              <Ionicons name={change >= 0 ? "caret-up" : "caret-down"} size={12} color={change >= 0 ? p.success : p.danger} />
              <Text type="body-xs" weight="semibold" style={{ color: change >= 0 ? p.success : p.danger }}>{Math.abs(change).toFixed(1)}%</Text>
              <Text type="body-xs" className="text-muted">from {meta.vs}</Text>
            </>
          ) : <Text type="body-xs" className="text-muted">{payments} payment{payments === 1 ? "" : "s"}</Text>}
        </View>

        {/* Column strip */}
        <View className="mt-5">
          {trend.length ? <ColumnStrip points={trend} format={(n) => compact(n, currency)} /> : <Text type="body-sm" className="py-10 text-center text-muted">No payments in this range yet.</Text>}
        </View>

        {/* This period vs the one before */}
        {trend.length > 1 ? (
          <View className="mt-8">
            <View className="mb-2 flex-row items-center justify-between">
              <Text type="body-sm" weight="semibold" className="text-foreground">Compared with before</Text>
              <View className="flex-row items-center gap-3">
                <View className="flex-row items-center gap-1"><View className="h-0.5 w-3 rounded-full" style={{ backgroundColor: CHART_COLORS[0] }} /><Text type="body-xs" className="text-muted">Now</Text></View>
                <View className="flex-row items-center gap-1"><View className="h-0.5 w-3 rounded-full" style={{ backgroundColor: p.muted, opacity: 0.5 }} /><Text type="body-xs" className="text-muted">Before</Text></View>
              </View>
            </View>
            <TrendLine points={trend} height={130} format={(n) => money(n, currency)} />
          </View>
        ) : null}

        {/* Where it came from */}
        <Text type="body-sm" weight="semibold" className="mb-2 mt-8 text-foreground">By payment method</Text>
        <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
          {methods.length === 0 ? (
            <Text type="body-sm" className="px-4 py-4 text-muted">No payments in this range yet.</Text>
          ) : methods.map((m, i) => {
            const info = METHOD[m.key] ?? { label: pretty(m.key), icon: "wallet-outline" as const };
            return (
              <View key={m.key} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary">
                  <Ionicons name={info.icon} size={17} color={p.foreground} />
                </View>
                <View className="flex-1">
                  <Text type="body-sm" weight="medium" className="text-foreground">{info.label}</Text>
                  <Text type="body-xs" className="text-muted">{Math.round((m.value / methodTotal) * 100)}% of revenue</Text>
                </View>
                <Text type="body-sm" weight="semibold" className="text-foreground">{money(m.value, currency)}</Text>
              </View>
            );
          })}
        </View>

        {/* Totals */}
        <Text type="body-sm" weight="semibold" className="mb-2 mt-8 text-foreground">Totals</Text>
        <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
          {[
            { label: "Gross takings", value: money(gross, currency) },
            { label: "Refunds", value: refunds > 0 ? `− ${money(refunds, currency)}` : money(0, currency) },
            { label: "Payments", value: String(payments) },
            { label: "Average payment", value: payments ? money(gross / payments, currency) : "—" },
            ...(prevNet != null ? [{ label: `Net, ${meta.vs}`, value: money(prevNet, currency) }] : []),
          ].map((r, i) => (
            <View key={r.label} className={`flex-row items-center justify-between px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
              <Text type="body-sm" className="text-muted">{r.label}</Text>
              <Text type="body-sm" weight="semibold" className="text-foreground">{r.value}</Text>
            </View>
          ))}
        </View>

        {/* Members */}
        {totalMembers > 0 ? (
          <>
            <Text type="body-sm" weight="semibold" className="mb-2 mt-8 text-foreground">Members · {totalMembers}</Text>
            <View className="mb-4 overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
              {statuses.map(([s, count], i) => (
                <View key={s} className={`flex-row items-center gap-2.5 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                  <View className="h-2 w-2 rounded-full" style={{ backgroundColor: STATUS_COLORS[s] ?? "#9ca3af" }} />
                  <Text type="body-sm" className="flex-1 text-muted">{pretty(s)}</Text>
                  <Text type="body-sm" weight="semibold" className="text-foreground">{count}</Text>
                </View>
              ))}
            </View>
          </>
        ) : null}
      </View>
    </>,
  );
}
