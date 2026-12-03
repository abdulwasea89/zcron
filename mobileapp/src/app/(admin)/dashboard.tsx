import React, { useMemo } from "react";
import { Pressable, ScrollView, View, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";

import { Text } from "@/components/ui/text";
import { Money } from "@/components/ui/typography";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Sparkline } from "@/components/charts";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { compactMoney, compactNumber, firstName, money, timeAgo } from "@/lib/format";
import { fonts, getPastel, pastelFor, space, summaryPalette as hero } from "@/lib/theme";
import type { HeadlineMetrics, OrganizationOut, ProfileOut } from "@/types/api";

type IconName = keyof typeof Ionicons.glyphMap;

interface Visit { id: string; member_id: string; member_name: string | null; checked_in_at: string }
interface Payment { id: string; member_id: string | null; method: string; status: string; amount: number; currency: string; paid_at: string | null; created_at: string }
interface Member { member_id: string; full_name: string | null; display_name: string | null; email: string }
interface Period {
  default_currency: string;
  currencies: Record<string, { current: { net: string }; previous: { net: string } | null; trend?: { net: string }[] }>;
}

const METHOD_LABEL: Record<string, string> = { card: "Card", cash: "Cash", bank_transfer: "Bank transfer", mobile_wallet: "Mobile wallet" };
const iso = (d: Date) => d.toISOString().slice(0, 10);
const initialsOf = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") || "?";
const blockOf = (r?: Period | null) => (r ? r.currencies[r.default_currency] ?? Object.values(r.currencies)[0] : undefined);

/**
 * Owner/manager home, finance-app style:
 *   1. A dark balance card: today's revenue, change since yesterday, a 7-day
 *      sparkline, check-ins and active members.
 *   2. Square quick actions.
 *   3. Anything waiting on you (only when there is).
 *   4. Who's in today, as faces.
 *   5. Recent payments as clean transaction rows.
 */
export default function OwnerHome() {
  const p = usePalette();
  const isDark = useColorScheme() === "dark";
  const realtime = ["payment.recorded", "plan.changed", "membership.changed", "task.changed", "gym_status.changed", "receipt.processed", "class.changed", "attendance.recorded"];
  const today = iso(new Date());
  const weekFrom = iso(new Date(Date.now() - 6 * 86_400_000));
  const weekAgo = useMemo(() => new Date(Date.now() - 7 * 86_400_000).toISOString(), []);

  const profile = useGet<ProfileOut>("/auth/me/profile", realtime);
  const org = useGet<OrganizationOut>("/organizations/me", realtime);
  const headline = useGet<HeadlineMetrics>("/analytics/headline", realtime);
  const day = useGet<Period>(`/analytics/period?date_from=${today}&date_to=${today}&compare=previous_period`, realtime);
  const week = useGet<Period>(`/analytics/period?date_from=${weekFrom}&date_to=${today}&compare=previous_period`, realtime);
  const visits = useGet<Visit[]>("/attendance/today", ["attendance.recorded"]);
  const payments = useGet<Payment[]>(`/payments?since=${encodeURIComponent(weekAgo)}&limit=30`, ["payment.recorded"]);

  const loading = (profile.loading && !profile.data) || (headline.loading && !headline.data);
  const error = profile.error ?? headline.error;
  const currency = org.data?.default_currency || org.data?.currency || "USD";
  const metrics = headline.data;

  const todayNet = metrics?.today_revenue ?? 0;
  const dayBlock = blockOf(day.data);
  const yesterday = dayBlock?.previous ? Number(dayBlock.previous.net) || 0 : null;
  const delta = yesterday != null ? todayNet - yesterday : null;
  const weekBlock = blockOf(week.data);
  const spark = (weekBlock?.trend ?? []).map((t) => Number(t.net) || 0);
  const weekNet = weekBlock ? Number(weekBlock.current.net) || 0 : null;

  const recent = (payments.data ?? [])
    .filter((x) => ["succeeded", "completed", "paid"].includes(x.status))
    .sort((a, b) => new Date(b.paid_at ?? b.created_at).getTime() - new Date(a.paid_at ?? a.created_at).getTime())
    .slice(0, 6);
  // Names for just the payments shown, not the whole member list.
  const nameIds = [...new Set(recent.map((x) => x.member_id).filter(Boolean))].join(",");
  const members = useGet<Member[]>(nameIds ? `/members?role=member&ids=${nameIds}` : null, ["membership.changed"]);
  const names = useMemo(() => new Map((members.data ?? []).map((m) => [m.member_id, m.display_name || m.full_name || m.email])), [members.data]);
  const inToday = visits.data ?? [];

  const refresh = () => { profile.refetch(); org.refetch(); headline.refetch(); day.refetch(); week.refetch(); visits.refetch(); payments.refetch(); members.refetch(); };

  const actions: { label: string; icon: IconName; href: Href }[] = [
    { label: "Check in", icon: "scan-outline", href: "/check-in" },
    { label: "Members", icon: "people-outline", href: "/members" },
    { label: "Revenue", icon: "trending-up-outline", href: "/gym-settings/revenue" },
    { label: "Announce", icon: "megaphone-outline", href: "/announce" },
  ];

  const head = (title: string, href?: Href) => (
    <View className="mb-3 flex-row items-center justify-between">
      <Text type="body" weight="semibold" className="text-foreground">{title}</Text>
      {href ? (
        <Pressable onPress={() => router.navigate(href)} hitSlop={8} accessibilityRole="button" className="flex-row items-center gap-0.5 active:opacity-60">
          <Text type="body-xs" weight="semibold" className="text-muted">See all</Text>
          <Ionicons name="chevron-forward" size={13} color={p.muted} />
        </Pressable>
      ) : null}
    </View>
  );

  return (
    <AppScreen title={firstName(profile.data?.full_name, "Welcome back")} onRefresh={refresh} headerVariant="dashboard">
      {loading ? (
        <DashboardSkeleton />
      ) : error ? (
        <DashboardError message={error} onRetry={refresh} />
      ) : (
        <View>

          {/* 1. Balance card */}
          <Pressable onPress={() => router.navigate("/gym-settings/revenue")} accessibilityRole="button" accessibilityLabel={`Revenue today ${money(todayNet, currency)}. Open revenue`} className="mb-6 overflow-hidden rounded-[16px] p-5 active:opacity-95" style={{ backgroundColor: hero.background, borderWidth: isDark ? 1 : 0, borderColor: hero.border }}>
            <View className="flex-row items-center justify-between">
              <Text type="body-sm" style={{ color: hero.muted }}>Revenue today</Text>
              <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: hero.control }}>
                <Ionicons name="arrow-forward" size={15} color={hero.foreground} style={{ transform: [{ rotate: "-45deg" }] }} />
              </View>
            </View>
            <View className="mt-1 flex-row items-end justify-between gap-3">
              <View className="min-w-0 flex-1">
                <Money value={compactMoney(todayNet, currency)} size="xl" color={hero.foreground} />
                {delta != null ? (
                  <View className="mt-1 flex-row items-center gap-1">
                    <Ionicons name={delta >= 0 ? "arrow-up" : "arrow-down"} size={12} color={delta >= 0 ? "#83c79a" : "#f07676"} />
                    <Text type="body-xs" weight="semibold" style={{ color: delta >= 0 ? "#83c79a" : "#f07676" }}>{compactMoney(Math.abs(delta), currency)}</Text>
                    <Text type="body-xs" style={{ color: hero.muted }}>since yesterday</Text>
                  </View>
                ) : null}
              </View>
              {spark.length > 1 ? <Sparkline values={spark} width={96} height={40} color={hero.accent} /> : null}
            </View>
            <View className="mt-5 flex-row rounded-full" style={{ backgroundColor: hero.control }}>
              <HeroStat value={compactNumber(metrics?.today_check_ins ?? 0)} label="Check-ins" />
              <View style={{ width: 1, marginVertical: 10, backgroundColor: hero.divider }} />
              <HeroStat value={compactNumber(metrics?.active_members ?? 0)} label="Active" />
              <View style={{ width: 1, marginVertical: 10, backgroundColor: hero.divider }} />
              <HeroStat value={weekNet != null ? compactMoney(weekNet, currency) : "—"} label="This week" />
            </View>
          </Pressable>

          {/* 2. Quick actions */}
          <View className="mb-7 flex-row justify-between">
            {actions.map((a) => (
              <Pressable key={a.label} onPress={() => router.navigate(a.href)} accessibilityRole="button" accessibilityLabel={a.label} className="items-center gap-2 active:opacity-70" style={{ width: "23%" }}>
                <View className="h-14 w-14 items-center justify-center rounded-full bg-surface" style={{ shadowColor: "#000", shadowOpacity: isDark ? 0 : 0.05, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, elevation: isDark ? 0 : 1, borderWidth: isDark ? 1 : 0, borderColor: p.border }}>
                  <Ionicons name={a.icon} size={22} color={p.foreground} />
                </View>
                <Text type="body-xs" weight="medium" className="text-foreground" numberOfLines={1}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* 3. Waiting on you */}
          {metrics && (metrics.pending_approvals > 0 || metrics.pending_receipts > 0) ? (
            <Card className="mb-7">
              {metrics.pending_approvals > 0 ? <WaitRow first count={metrics.pending_approvals} label={metrics.pending_approvals === 1 ? "signup to approve" : "signups to approve"} icon="person-add-outline" href="/approvals" /> : null}
              {metrics.pending_receipts > 0 ? <WaitRow first={metrics.pending_approvals === 0} count={metrics.pending_receipts} label={metrics.pending_receipts === 1 ? "receipt to review" : "receipts to review"} icon="receipt-outline" href="/receipts-review" /> : null}
            </Card>
          ) : null}

          {/* 4. In today */}
          <View className="mb-7">
            {head(`In today · ${inToday.length}`, "/check-in")}
            {inToday.length === 0 ? (
              <Text type="body-sm" className="text-muted">No one has checked in yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter, gap: 16 }}>
                {inToday.slice(0, 15).map((v) => {
                  const name = v.member_name ?? "Member";
                  const tone = getPastel(isDark, pastelFor(name));
                  return (
                    <Pressable key={v.id} onPress={() => router.push(`/members/${v.member_id}`)} accessibilityRole="button" accessibilityLabel={`${name}, checked in ${timeAgo(v.checked_in_at)}`} className="items-center active:opacity-70" style={{ width: 56 }}>
                      <View>
                        <View className="h-14 w-14 items-center justify-center rounded-full" style={{ backgroundColor: tone.fill }}>
                          <Text style={{ fontFamily: fonts.semibold, fontSize: 17, lineHeight: 22, color: tone.ink }}>{initialsOf(name)}</Text>
                        </View>
                        <View className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full" style={{ backgroundColor: p.success, borderWidth: 2, borderColor: p.background }} />
                      </View>
                      <Text type="body-xs" className="mt-1.5 text-foreground" numberOfLines={1}>{name.split(/\s+/)[0]}</Text>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
          </View>

          {/* 5. Recent payments */}
          <View className="mb-7">
            {head("Recent payments", "/gym-settings/revenue")}
            <Card>
              {recent.length === 0 ? (
                <Text type="body-sm" className="px-4 py-5 text-muted">No payments in the last 7 days.</Text>
              ) : recent.map((pay, i) => {
                const who = (pay.member_id && names.get(pay.member_id)) || "Member";
                const tone = getPastel(isDark, pastelFor(who));
                return (
                  <Pressable key={pay.id} onPress={() => pay.member_id && router.push(`/members/${pay.member_id}`)} accessibilityRole="button" className="flex-row items-center gap-3 px-4 py-3.5 active:bg-surface-secondary">
                    {i > 0 ? <View className="absolute left-[68px] right-4 top-0 h-px bg-border" /> : null}
                    <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: tone.fill }}>
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 14, lineHeight: 18, color: tone.ink }}>{initialsOf(who)}</Text>
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{who}</Text>
                      <Text type="body-xs" className="text-muted">{METHOD_LABEL[pay.method] ?? pay.method} · {timeAgo(pay.paid_at ?? pay.created_at)}</Text>
                    </View>
                    <Text type="body-sm" weight="semibold" style={{ color: p.success }}>+{money(pay.amount, pay.currency || currency)}</Text>
                  </Pressable>
                );
              })}
            </Card>
          </View>

        </View>
      )}
    </AppScreen>
  );
}

/** White card on the grey canvas; hairline-bordered in dark mode. */
function Card({ children, className = "" }: { children: React.ReactNode; className?: string }) {
  const p = usePalette();
  const isDark = useColorScheme() === "dark";
  return (
    <View className={`overflow-hidden rounded-[14px] bg-surface ${className}`} style={{ borderWidth: isDark ? 1 : 0, borderColor: p.border, shadowColor: "#000", shadowOpacity: isDark ? 0 : 0.04, shadowRadius: 14, shadowOffset: { width: 0, height: 4 }, elevation: isDark ? 0 : 1 }}>
      {children}
    </View>
  );
}

function HeroStat({ value, label }: { value: string; label: string }) {
  return (
    <View className="flex-1 items-center py-3">
      <Text style={{ fontFamily: fonts.semibold, fontSize: 16, lineHeight: 21, color: hero.foreground }} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.75}>{value}</Text>
      <Text type="body-xs" style={{ color: hero.muted }} numberOfLines={1}>{label}</Text>
    </View>
  );
}

function WaitRow({ first, count, label, icon, href }: { first: boolean; count: number; label: string; icon: IconName; href: Href }) {
  const p = usePalette();
  return (
    <Pressable onPress={() => router.navigate(href)} accessibilityRole="button" accessibilityLabel={`${count} ${label}`} className="flex-row items-center gap-3 px-4 py-3.5 active:bg-surface-secondary">
      {!first ? <View className="absolute left-[68px] right-4 top-0 h-px bg-border" /> : null}
      <View className="h-10 w-10 items-center justify-center rounded-full" style={{ backgroundColor: p.lime }}>
        <Ionicons name={icon} size={18} color="#0b0b0b" />
      </View>
      <Text type="body-sm" className="flex-1 text-foreground"><Text type="body-sm" weight="bold" className="text-foreground">{count}</Text> {label}</Text>
      <Ionicons name="chevron-forward" size={16} color={p.muted} />
    </Pressable>
  );
}

