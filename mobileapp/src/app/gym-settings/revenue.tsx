import React, { useMemo, useRef, useState } from "react";
import { ActivityIndicator, Pressable, View, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { Money } from "@/components/ui/typography";

import { AppScreen } from "@/components/app-screen";
import { CHART_COLORS, ColumnStrip, TrendLine } from "@/components/charts";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { money, timeAgo } from "@/lib/format";
import { router } from "expo-router";
import { fonts, getPastel, pastelFor } from "@/lib/theme";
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
interface PaymentRow { id: string; member_id: string | null; method: string; status: string; amount: number; currency: string; paid_at: string | null; created_at: string }
const RANGES: { key: RangeKey; label: string; short: string; days: number; vs: string }[] = [
  { key: "week", label: "This week", short: "Week", days: 7, vs: "last week" },
  { key: "month", label: "This month", short: "Month", days: 30, vs: "last month" },
  { key: "3m", label: "3 months", short: "3M", days: 90, vs: "the 3 months before" },
  { key: "12m", label: "12 months", short: "12M", days: 365, vs: "the year before" },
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
  const isDark = useColorScheme() === "dark";
  // White card on the grey canvas; hairline in dark mode.
  const card = { borderWidth: isDark ? 1 : 0, borderColor: p.border, shadowColor: "#000", shadowOpacity: isDark ? 0 : 0.04, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: isDark ? 0 : 1 };
  const [range, setRange] = useState<RangeKey>("week");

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
  const sinceIso = useMemo(() => new Date(Date.now() - (RANGES.find((r) => r.key === range)!.days) * 86_400_000).toISOString(), [range]);
  const paymentsList = useGet<PaymentRow[]>(`/payments?since=${encodeURIComponent(sinceIso)}&limit=50`, ["payment.recorded"]);
  // Names for just the payments shown, not the whole member list.
  const nameIds = [...new Set((paymentsList.data ?? []).filter((x) => ["succeeded", "completed", "paid"].includes(x.status)).sort((a, b) => new Date(b.paid_at ?? b.created_at).getTime() - new Date(a.paid_at ?? a.created_at).getTime()).slice(0, 8).map((x) => x.member_id).filter(Boolean))].join(",");
  const directory = useGet<{ member_id: string; full_name: string | null; display_name: string | null; email: string }[]>(nameIds ? `/members?role=member&ids=${nameIds}` : null, ["membership.changed"]);
  const names = useMemo(() => new Map((directory.data ?? []).map((m) => [m.member_id, m.display_name || m.full_name || m.email])), [directory.data]);
  const refresh = () => { period.refetch(); members.refetch(); paymentsList.refetch(); };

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
  const recentPays = (paymentsList.data ?? [])
    .filter((x) => ["succeeded", "completed", "paid"].includes(x.status))
    .sort((a, b) => new Date(b.paid_at ?? b.created_at).getTime() - new Date(a.paid_at ?? a.created_at).getTime())
    .slice(0, 8);
  const best = trend.length ? trend.reduce((a, b) => (b.value > a.value ? b : a)) : null;

  return screen(
    <>
      {/* Range: one tap, always visible */}
      <View className="mb-4 flex-row rounded-full p-1" style={{ backgroundColor: p.surfaceTertiary }} accessibilityRole="tablist">
        {RANGES.map((r) => {
          const on = r.key === range;
          return (
            <Pressable key={r.key} onPress={() => setRange(r.key)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={r.label} className="h-9 flex-1 items-center justify-center rounded-full" style={on ? [{ backgroundColor: p.surface }, card] : undefined}>
              <Text type="body-xs" weight="semibold" style={{ color: on ? p.foreground : p.muted }}>{r.short}</Text>
            </Pressable>
          );
        })}
      </View>

      <View style={{ opacity: updating ? 0.5 : 1 }}>
        {/* Hero card: figure, change, insights, columns */}
        <View className="rounded-[14px] bg-surface px-4 pb-4 pt-5" style={card}>
          <View className="flex-row items-center justify-between">
            <Text type="body-sm" className="text-muted">Net revenue · {meta.label.toLowerCase()}</Text>
            {updating ? <ActivityIndicator size="small" color={p.muted} /> : null}
          </View>
          <Money value={money(net, currency)} size="xl" />
          <View className="mt-1 flex-row items-center gap-2">
            {change != null ? (
              <View className="flex-row items-center gap-1 rounded-full px-2 py-0.5" style={{ backgroundColor: change >= 0 ? "rgba(26,127,75,0.12)" : "rgba(198,40,40,0.12)" }}>
                <Ionicons name={change >= 0 ? "trending-up" : "trending-down"} size={12} color={change >= 0 ? p.success : p.danger} />
                <Text type="body-xs" weight="semibold" style={{ color: change >= 0 ? p.success : p.danger }}>{change >= 0 ? "+" : "−"}{Math.abs(change).toFixed(1)}%</Text>
              </View>
            ) : null}
            <Text type="body-xs" className="text-muted">{change != null ? `vs ${meta.vs}` : `${payments} payment${payments === 1 ? "" : "s"}`}</Text>
          </View>

          {/* Insights */}
          <View className="mt-4 flex-row gap-2">
            {[
              { label: range === "week" || range === "month" ? "Best day" : "Best month", value: best ? `${best.label} · ${compact(best.value, currency)}` : "—" },
              { label: range === "week" || range === "month" ? "Daily avg" : "Monthly avg", value: trend.length ? compact(net / trend.length, currency) : "—" },
              { label: "Payments", value: String(payments) },
            ].map((x) => (
              <View key={x.label} className="flex-1 rounded-[10px] px-3 py-2.5" style={{ backgroundColor: p.surfaceSecondary }}>
                <Text type="body-xs" className="text-muted" numberOfLines={1}>{x.label}</Text>
                <Text type="body-xs" weight="semibold" className="mt-0.5 text-foreground" numberOfLines={1} adjustsFontSizeToFit>{x.value}</Text>
              </View>
            ))}
          </View>

          <View className="mt-4">
            {trend.length ? <ColumnStrip points={trend} height={150} format={(n) => compact(n, currency)} /> : <Text type="body-sm" className="py-10 text-center text-muted">No payments in this range yet.</Text>}
          </View>
        </View>

        {/* This period vs the one before */}
        {trend.length > 1 ? (
          <View className="mt-8 rounded-[14px] bg-surface p-4" style={card}>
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
        <Text type="body" weight="semibold" className="mb-3 mt-8 text-foreground">By payment method</Text>
        <View className="overflow-hidden rounded-[14px] bg-surface" style={card}>
          {methods.length === 0 ? (
            <Text type="body-sm" className="px-4 py-5 text-muted">No payments in this range yet.</Text>
          ) : methods.map((m, i) => {
            const info = METHOD[m.key] ?? { label: pretty(m.key), icon: "wallet-outline" as const };
            const share = m.value / methodTotal;
            return (
              <View key={m.key} className="flex-row items-center gap-3 px-4 py-3.5">
                {i > 0 ? <View className="absolute left-[68px] right-4 top-0 h-px bg-border" /> : null}
                <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-secondary">
                  <Ionicons name={info.icon} size={18} color={p.foreground} />
                </View>
                <View className="min-w-0 flex-1">
                  <View className="flex-row items-center justify-between gap-3">
                    <Text type="body-sm" weight="semibold" className="text-foreground">{info.label}</Text>
                    <Text type="body-sm" weight="semibold" className="text-foreground">{money(m.value, currency)}</Text>
                  </View>
                  <View className="mt-2 flex-row items-center gap-2">
                    <View className="h-1.5 flex-1 overflow-hidden rounded-full bg-surface-tertiary">
                      <View className="h-full rounded-full" style={{ width: `${Math.max(3, Math.round(share * 100))}%`, backgroundColor: CHART_COLORS[i % CHART_COLORS.length] }} />
                    </View>
                    <Text type="body-xs" className="w-9 text-right text-muted">{Math.round(share * 100)}%</Text>
                  </View>
                </View>
              </View>
            );
          })}
        </View>

        {/* Payments in this range — like recent transactions */}
        {recentPays.length ? (
          <>
            <View className="mb-3 mt-8 flex-row items-center justify-between">
              <Text type="body" weight="semibold" className="text-foreground">Payments</Text>
              <Text type="body-xs" className="text-muted">{meta.label}</Text>
            </View>
            <View className="overflow-hidden rounded-[14px] bg-surface" style={card}>
              {recentPays.map((pay, i) => {
                const who = (pay.member_id && names.get(pay.member_id)) || "Member";
                const tone = getPastel(isDark, pastelFor(who));
                return (
                  <Pressable key={pay.id} onPress={() => pay.member_id && router.push(`/members/${pay.member_id}`)} accessibilityRole="button" className="flex-row items-center gap-3 px-4 py-3.5 active:bg-surface-secondary">
                    {i > 0 ? <View className="absolute left-[68px] right-4 top-0 h-px bg-border" /> : null}
                    <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: tone.fill }}>
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: tone.ink }}>{who.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("")}</Text>
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{who}</Text>
                      <Text type="body-xs" className="text-muted">{(METHOD[pay.method]?.label ?? pretty(pay.method))} · {timeAgo(pay.paid_at ?? pay.created_at)}</Text>
                    </View>
                    <Text type="body-sm" weight="semibold" style={{ color: p.success }}>+{money(pay.amount, pay.currency || currency)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </>
        ) : null}

        {/* Totals: 2 × 2 tiles */}
        <Text type="body" weight="semibold" className="mb-3 mt-8 text-foreground">Totals</Text>
        <View className="flex-row flex-wrap" style={{ gap: 10 }}>
          {[
            { label: "Gross", value: money(gross, currency), icon: "arrow-down-outline" as const },
            { label: "Refunds", value: money(refunds, currency), icon: "arrow-undo-outline" as const },
            { label: "Payments", value: String(payments), icon: "receipt-outline" as const },
            { label: "Average", value: payments ? money(gross / payments, currency) : "—", icon: "analytics-outline" as const },
          ].map((t) => (
            <View key={t.label} className="rounded-[14px] bg-surface p-4" style={[card, { width: "48.5%" }]}>
              <View className="h-8 w-8 items-center justify-center rounded-full bg-surface-secondary">
                <Ionicons name={t.icon} size={15} color={p.foreground} />
              </View>
              <Text type="body-xs" className="mt-3 text-muted">{t.label}</Text>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 18, lineHeight: 24 }} className="text-foreground" numberOfLines={1} adjustsFontSizeToFit>{t.value}</Text>
            </View>
          ))}
        </View>

        {/* Members */}
        {totalMembers > 0 ? (
          <>
            <Text type="body" weight="semibold" className="mb-3 mt-8 text-foreground">Members · {totalMembers}</Text>
            <View className="mb-4 overflow-hidden rounded-[14px] bg-surface" style={card}>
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
