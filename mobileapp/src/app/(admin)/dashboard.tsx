import React, { useMemo } from "react";
import { Pressable, ScrollView, View, useColorScheme } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";

import { Text } from "@/components/ui/text";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { ToneIcon } from "@/components/surface";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { firstName, money, timeAgo } from "@/lib/format";
import { elevation, fonts, getPastel, pastelFor, radius, space } from "@/lib/theme";
import type { HeadlineMetrics, OrganizationOut, ProfileOut, SetupChecklist } from "@/types/api";

type IconName = keyof typeof Ionicons.glyphMap;

const CHECKLIST_ITEMS: { key: keyof SetupChecklist; label: string }[] = [
  { key: "gym_registered", label: "Gym registered" },
  { key: "saas_active", label: "SaaS plan active" },
  { key: "stripe_connected", label: "Connect Stripe" },
  { key: "plan_published", label: "Publish a membership plan" },
  { key: "enrollment_configured", label: "Configure enrollment mode" },
  { key: "staff_invited", label: "Invite staff" },
  { key: "office_configured", label: "Set office statuses & leave" },
];

interface Visit { id: string; member_id: string; member_name: string | null; checked_in_at: string }
interface Payment { id: string; member_id: string | null; method: string; status: string; amount: number; currency: string; paid_at: string | null; created_at: string }
interface Member { member_id: string; full_name: string | null; display_name: string | null; email: string }
interface PeriodDay { currencies: Record<string, { current: { net: string }; previous: { net: string } | null }>; default_currency: string }

const METHOD_ICON: Record<string, IconName> = { card: "card-outline", cash: "cash-outline", bank_transfer: "business-outline", mobile_wallet: "phone-portrait-outline" };
const METHOD_LABEL: Record<string, string> = { card: "Card", cash: "Cash", bank_transfer: "Bank transfer", mobile_wallet: "Mobile wallet" };
const iso = (d: Date) => d.toISOString().slice(0, 10);
const initialsOf = (name: string) => name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("") || "?";

/**
 * Owner/manager home, laid out like a finance app:
 *   1. Today's revenue, big and centred, with its change since yesterday.
 *   2. Round quick actions.
 *   3. Anything waiting on you.
 *   4. Who's in today, as a row of faces.
 *   5. Recent payments, like recent transactions.
 * Setup progress leads while member signup is still blocked.
 */
export default function OwnerHome() {
  const p = usePalette();
  const isDark = useColorScheme() === "dark";
  const realtime = ["payment.recorded", "plan.changed", "membership.changed", "task.changed", "gym_status.changed", "receipt.processed", "class.changed", "attendance.recorded"];
  const today = iso(new Date());
  const weekAgo = useMemo(() => new Date(Date.now() - 7 * 86_400_000).toISOString(), []);

  const profile = useGet<ProfileOut>("/auth/me/profile", realtime);
  const org = useGet<OrganizationOut>("/organizations/me", realtime);
  const headline = useGet<HeadlineMetrics>("/analytics/headline", realtime);
  const checklist = useGet<SetupChecklist>("/organizations/me/checklist", realtime);
  const day = useGet<PeriodDay>(`/analytics/period?date_from=${today}&date_to=${today}&compare=previous_period`, realtime);
  const visits = useGet<Visit[]>("/attendance/today", ["attendance.recorded"]);
  const payments = useGet<Payment[]>(`/payments?since=${encodeURIComponent(weekAgo)}`, ["payment.recorded"]);
  const members = useGet<Member[]>("/members?role=member", ["membership.changed"]);

  const loading = (profile.loading && !profile.data) || (headline.loading && !headline.data) || (checklist.loading && !checklist.data);
  const error = profile.error ?? headline.error ?? checklist.error;
  const currency = org.data?.currency || "USD";
  const metrics = headline.data;
  const checklistData = checklist.data;
  const doneCount = checklistData ? CHECKLIST_ITEMS.filter((item) => checklistData[item.key]).length : 0;
  const setupBlocking = Boolean(checklistData && !checklistData.member_signup_unblocked);
  const setupLeft = checklistData ? CHECKLIST_ITEMS.length - doneCount : 0;

  // Change vs yesterday from the one-day period report.
  const dayBlock = day.data ? day.data.currencies[day.data.default_currency] ?? Object.values(day.data.currencies)[0] : undefined;
  const yesterday = dayBlock?.previous ? Number(dayBlock.previous.net) || 0 : null;
  const todayNet = metrics?.today_revenue ?? 0;
  const delta = yesterday != null ? todayNet - yesterday : null;

  const names = useMemo(() => new Map((members.data ?? []).map((m) => [m.member_id, m.display_name || m.full_name || m.email])), [members.data]);
  const recent = (payments.data ?? [])
    .filter((x) => x.status === "succeeded" || x.status === "completed" || x.status === "paid")
    .sort((a, b) => new Date(b.paid_at ?? b.created_at).getTime() - new Date(a.paid_at ?? a.created_at).getTime())
    .slice(0, 5);
  const inToday = visits.data ?? [];

  const refresh = () => { profile.refetch(); org.refetch(); headline.refetch(); checklist.refetch(); day.refetch(); visits.refetch(); payments.refetch(); members.refetch(); };

  const [whole, cents] = money(todayNet, currency).split(/(?=[.,]\d{2}$)/);

  const actions: { label: string; icon: IconName; href: Href }[] = [
    { label: "Check in", icon: "scan-outline", href: "/check-in" },
    { label: "Members", icon: "people-outline", href: "/members" },
    { label: "Revenue", icon: "stats-chart-outline", href: "/gym-settings/revenue" },
    { label: "Announce", icon: "megaphone-outline", href: "/announce" },
    { label: "Status", icon: "storefront-outline", href: "/gym-status" },
  ];

  const sectionHead = (title: string, href?: Href) => (
    <View className="mb-2.5 flex-row items-center justify-between">
      <Text type="body-sm" weight="semibold" className="text-foreground">{title}</Text>
      {href ? (
        <Pressable onPress={() => router.navigate(href)} hitSlop={8} accessibilityRole="button" className="active:opacity-60">
          <Text type="body-xs" weight="semibold" className="text-muted">View all</Text>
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
          {setupBlocking && checklistData ? <SetupCard left={setupLeft} total={CHECKLIST_ITEMS.length} done={doneCount} data={checklistData} blocking /> : null}

          {/* 1. Today's revenue */}
          <Pressable onPress={() => router.navigate("/gym-settings/revenue")} accessibilityRole="button" accessibilityLabel={`Revenue today ${money(todayNet, currency)}. Open revenue`} className="mb-6 items-center pt-2 active:opacity-80">
            <Text type="body-sm" className="text-muted">Revenue today</Text>
            <Text className="mt-1 text-foreground">
              <Text style={{ fontFamily: fonts.bold, fontSize: 44, letterSpacing: -1.6 }} className="text-foreground">{whole}</Text>
              <Text style={{ fontFamily: fonts.semibold, fontSize: 24 }} className="text-muted">{cents}</Text>
            </Text>
            {delta != null ? (
              <View className="mt-1.5 flex-row items-center gap-1 rounded-full px-2.5 py-1" style={{ backgroundColor: p.surfaceSecondary }}>
                <Ionicons name={delta >= 0 ? "caret-up" : "caret-down"} size={11} color={delta >= 0 ? p.success : p.danger} />
                <Text type="body-xs" weight="semibold" style={{ color: delta >= 0 ? p.success : p.danger }}>{money(Math.abs(delta), currency)}</Text>
                <Text type="body-xs" className="text-muted">vs yesterday</Text>
              </View>
            ) : null}
            {metrics ? (
              <View className="mt-4 flex-row gap-6">
                <Stat value={metrics.today_check_ins} label="check-ins" />
                <Stat value={metrics.active_members} label="active members" />
              </View>
            ) : null}
          </Pressable>

          {/* 2. Round quick actions */}
          <View className="mb-7 flex-row justify-between">
            {actions.map((a) => (
              <Pressable key={a.label} onPress={() => router.navigate(a.href)} accessibilityRole="button" accessibilityLabel={a.label} className="items-center gap-1.5 active:opacity-70" style={{ width: 60 }}>
                <View className="h-[52px] w-[52px] items-center justify-center rounded-full bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
                  <Ionicons name={a.icon} size={21} color={p.foreground} />
                </View>
                <Text type="body-xs" weight="medium" className="text-foreground" numberOfLines={1}>{a.label}</Text>
              </Pressable>
            ))}
          </View>

          {/* 3. Waiting on you */}
          {metrics && (metrics.pending_approvals > 0 || metrics.pending_receipts > 0) ? (
            <View className="mb-7 flex-row gap-2.5">
              {metrics.pending_approvals > 0 ? <Waiting count={metrics.pending_approvals} label={metrics.pending_approvals === 1 ? "signup to approve" : "signups to approve"} icon="person-add-outline" href="/approvals" /> : null}
              {metrics.pending_receipts > 0 ? <Waiting count={metrics.pending_receipts} label={metrics.pending_receipts === 1 ? "receipt to review" : "receipts to review"} icon="receipt-outline" href="/receipts-review" /> : null}
            </View>
          ) : null}

          {/* 4. In today */}
          <View className="mb-7">
            {sectionHead(`In today · ${inToday.length}`, "/check-in")}
            {inToday.length === 0 ? (
              <Text type="body-sm" className="text-muted">No one has checked in yet.</Text>
            ) : (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginHorizontal: -space.gutter }} contentContainerStyle={{ paddingHorizontal: space.gutter, gap: 14 }}>
                {inToday.slice(0, 15).map((v) => {
                  const name = v.member_name ?? "Member";
                  const tone = getPastel(isDark, pastelFor(name));
                  return (
                    <Pressable key={v.id} onPress={() => router.push(`/members/${v.member_id}`)} accessibilityRole="button" accessibilityLabel={`${name}, checked in ${timeAgo(v.checked_in_at)}`} className="items-center active:opacity-70" style={{ width: 58 }}>
                      <View className="h-[52px] w-[52px] items-center justify-center rounded-full" style={{ backgroundColor: tone.fill }}>
                        <Text style={{ fontFamily: fonts.semibold, fontSize: 16, color: tone.ink }}>{initialsOf(name)}</Text>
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
            {sectionHead("Recent payments", "/gym-settings/revenue")}
            <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
              {recent.length === 0 ? (
                <Text type="body-sm" className="px-4 py-4 text-muted">No payments in the last 7 days.</Text>
              ) : recent.map((pay, i) => {
                const who = (pay.member_id && names.get(pay.member_id)) || "Member";
                return (
                  <Pressable key={pay.id} onPress={() => pay.member_id && router.push(`/members/${pay.member_id}`)} accessibilityRole="button" className={`flex-row items-center gap-3 px-4 py-3 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}>
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-secondary">
                      <Ionicons name={METHOD_ICON[pay.method] ?? "wallet-outline"} size={18} color={p.foreground} />
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{who}</Text>
                      <Text type="body-xs" className="text-muted">{METHOD_LABEL[pay.method] ?? pay.method} · {timeAgo(pay.paid_at ?? pay.created_at)}</Text>
                    </View>
                    <Text type="body-sm" weight="semibold" className="text-foreground">+{money(pay.amount, pay.currency || currency)}</Text>
                  </Pressable>
                );
              })}
            </View>
          </View>

          {!setupBlocking && checklistData && setupLeft > 0 ? <SetupCard left={setupLeft} total={CHECKLIST_ITEMS.length} done={doneCount} data={checklistData} blocking={false} /> : null}
        </View>
      )}
    </AppScreen>
  );
}

function Stat({ value, label }: { value: number; label: string }) {
  return (
    <View className="items-center">
      <Text style={{ fontFamily: fonts.semibold, fontSize: 18 }} className="text-foreground">{value}</Text>
      <Text type="body-xs" className="text-muted">{label}</Text>
    </View>
  );
}

function Waiting({ count, label, icon, href }: { count: number; label: string; icon: IconName; href: Href }) {
  const p = usePalette();
  return (
    <Pressable onPress={() => router.navigate(href)} accessibilityRole="button" accessibilityLabel={`${count} ${label}`} className="flex-1 flex-row items-center gap-3 rounded-2xl bg-surface px-3.5 py-3 active:opacity-80" style={{ borderWidth: 1, borderColor: p.border }}>
      <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: p.lime }}>
        <Ionicons name={icon} size={17} color={p.ink === "#ececec" ? "#0b0b0b" : p.ink} />
      </View>
      <View className="min-w-0 flex-1">
        <Text style={{ fontFamily: fonts.bold, fontSize: 18 }} className="text-foreground">{count}</Text>
        <Text type="body-xs" className="text-muted" numberOfLines={1}>{label}</Text>
      </View>
    </Pressable>
  );
}

/** Setup checklist: count, a thin progress rail, the next three steps. */
function SetupCard({ left, total, done, data, blocking }: { left: number; total: number; done: number; data: SetupChecklist; blocking: boolean }) {
  const remaining = CHECKLIST_ITEMS.filter((item) => !data[item.key]);
  return (
    <View className="mb-7 bg-surface p-5" style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}>
      <View className="flex-row items-start gap-3">
        <ToneIcon icon="checklist" android="task_alt" tone={blocking ? "warning" : "accent"} size={40} />
        <View className="min-w-0 flex-1">
          <Text type="body" weight="semibold" className="text-foreground">Finish setting up</Text>
          <Text type="body-sm" className="mt-0.5 text-muted">{blocking ? "Members can’t sign up until these are done." : `${left} optional step${left === 1 ? "" : "s"} left.`}</Text>
        </View>
        <Text type="body-sm" weight="semibold" className="text-foreground">{done}/{total}</Text>
      </View>
      <View accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: total, now: done }} className="mt-4 h-1.5 overflow-hidden rounded-full bg-surface-tertiary">
        <View className="h-full rounded-full bg-accent" style={{ width: `${Math.round((done / total) * 100)}%` }} />
      </View>
      <View className="mt-4 gap-2.5">
        {remaining.slice(0, 3).map((item) => (
          <View key={item.key} className="flex-row items-center gap-2.5">
            <View className="h-4 w-4 rounded-full border-[1.5px] border-separator" />
            <Text type="body-sm" className="flex-1 text-foreground">{item.label}</Text>
          </View>
        ))}
      </View>
    </View>
  );
}
