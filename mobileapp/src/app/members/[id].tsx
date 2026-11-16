import React, { useState } from "react";
import { Linking, Pressable, View } from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { SectionCard } from "@/components/section-card";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { memberStatusTone } from "@/components/status-chip";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { formatDay, money, timeAgo } from "@/lib/format";
import { elevation, fonts } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth-store";

interface MemberDetail {
  member: { member_id: string; email: string; full_name: string | null; display_name: string | null; member_status: string; phone: string | null; created_at: string; tags?: string[] };
  profile: { emergency_contact?: string | null; goals?: string | null; health_notes?: string | null } | null;
  subscription: { plan_name: string | null; status: string; currency: string; price_snapshot: number; current_period_end: string | null; grace_until: string | null; frozen_until: string | null; classes_remaining: number | null } | null;
  payments: { id: string; method: string; status: string; amount: number; currency: string; paid_at: string | null; created_at: string }[];
}

interface Activity { items: { id: string; at: string; title: string; detail?: string | null }[] }

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row justify-between gap-4 py-1">
      <Text type="body-sm" className="text-muted">{label}</Text>
      <Text type="body-sm" weight="medium" className="flex-1 text-right text-foreground" numberOfLines={2}>{value}</Text>
    </View>
  );
}

/**
 * One member: status and plan at the top, contact actions, recent payments
 * and recent activity. Front desk can check them in from here. Editing a
 * membership, refunds and deactivation happen on the web portal.
 */
export default function MemberProfileScreen() {
  const p = usePalette();
  const { id } = useLocalSearchParams<{ id: string }>();
  const role = useAuthStore((s) => s.user?.role);
  const detail = useGet<MemberDetail>(id ? `/members/${id}` : null, ["membership.changed", "payment.recorded"]);
  const activity = useGet<Activity>(id ? `/members/${id}/activity` : null);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);

  const d = detail.data;
  const name = d ? d.member.display_name || d.member.full_name || d.member.email : "Member";
  const sub = d?.subscription;

  const checkIn = async () => {
    if (!id) return;
    setBusy(true);
    try {
      await api.post("/attendance/check-in", { member_id: id, method: "manual" }, { idempotent: true });
      setNotice({ ok: true, text: `${name} checked in.` });
    } catch (e) {
      setNotice({ ok: false, text: e instanceof ApiError ? e.message : "Couldn't check in." });
    } finally {
      setBusy(false);
    }
  };

  return (
    <AppScreen title={name} showBackButton onRefresh={() => { detail.refetch(); activity.refetch(); }}>
      {detail.loading && !d ? (
        <DashboardSkeleton variant="detail" />
      ) : detail.error || !d ? (
        <DashboardError message={detail.error ?? "Member not found."} onRetry={detail.refetch} />
      ) : (
        <View>
          <View className="mb-6 rounded-2xl bg-surface p-4" style={elevation.card}>
            <View className="flex-row items-center justify-between">
              <Badge tone={memberStatusTone(d.member.member_status)} dot label={d.member.member_status.replace(/_/g, " ")} />
              <Text type="body-xs" className="text-muted">Member since {formatDay(d.member.created_at)}</Text>
            </View>
            {sub ? (
              <View className="mt-3">
                <Text style={{ fontFamily: fonts.semibold, fontSize: 17 }} className="text-foreground">{sub.plan_name ?? "Membership"}</Text>
                <Text type="body-sm" className="text-muted">
                  {money(sub.price_snapshot, sub.currency)}
                  {sub.current_period_end ? ` · ${new Date(sub.current_period_end) > new Date() ? "renews" : "ended"} ${formatDay(sub.current_period_end)}` : ""}
                  {sub.classes_remaining != null ? ` · ${sub.classes_remaining} classes left` : ""}
                </Text>
              </View>
            ) : <Text type="body-sm" className="mt-3 text-muted">No active plan.</Text>}
            <View className="mt-4 flex-row gap-2">
              {d.member.phone ? (
                <Pressable onPress={() => Linking.openURL(`tel:${d.member.phone}`)} accessibilityRole="button" accessibilityLabel={`Call ${name}`} className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-surface-secondary active:opacity-70">
                  <Ionicons name="call-outline" size={16} color={p.foreground} />
                  <Text type="body-xs" weight="semibold" className="text-foreground">Call</Text>
                </Pressable>
              ) : null}
              <Pressable onPress={() => Linking.openURL(`mailto:${d.member.email}`)} accessibilityRole="button" accessibilityLabel={`Email ${name}`} className="h-10 flex-1 flex-row items-center justify-center gap-1.5 rounded-full bg-surface-secondary active:opacity-70">
                <Ionicons name="mail-outline" size={16} color={p.foreground} />
                <Text type="body-xs" weight="semibold" className="text-foreground">Email</Text>
              </Pressable>
              {role === "front_desk" || role === "owner" || role === "manager" ? (
                <Button className="flex-1" loading={busy} onPress={checkIn}>Check in</Button>
              ) : null}
            </View>
            {notice ? <Text type="body-xs" accessibilityLiveRegion="polite" className={`mt-2 ${notice.ok ? "text-success" : "text-danger"}`}>{notice.text}</Text> : null}
          </View>

          <SectionCard title="Details">
            <View className="rounded-2xl bg-surface px-4 py-3" style={elevation.card}>
              <Row label="Email" value={d.member.email} />
              {d.member.phone ? <Row label="Phone" value={d.member.phone} /> : null}
              {d.profile?.emergency_contact ? <Row label="Emergency contact" value={d.profile.emergency_contact} /> : null}
              {d.profile?.goals ? <Row label="Goals" value={d.profile.goals} /> : null}
              {d.profile?.health_notes ? <Row label="Health notes" value={d.profile.health_notes} /> : null}
            </View>
          </SectionCard>

          <SectionCard title="Recent payments">
            {d.payments.length === 0 ? (
              <Text type="body-sm" className="text-muted">No payments yet.</Text>
            ) : (
              <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
                {d.payments.slice(0, 5).map((pay, i) => (
                  <View key={pay.id} className={`flex-row items-center justify-between px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                    <View>
                      <Text type="body-sm" weight="medium" className="text-foreground">{pay.method.replace(/_/g, " ").replace(/^\w/, (c) => c.toUpperCase())}</Text>
                      <Text type="body-xs" className="text-muted">{formatDay(pay.paid_at ?? pay.created_at)}</Text>
                    </View>
                    <View className="items-end">
                      <Text type="body-sm" weight="semibold" className="text-foreground">{money(pay.amount, pay.currency)}</Text>
                      {pay.status !== "succeeded" ? <Text type="body-xs" className="text-muted">{pay.status.replace(/_/g, " ")}</Text> : null}
                    </View>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>

          <SectionCard title="Recent activity">
            {(activity.data?.items ?? []).length === 0 ? (
              <Text type="body-sm" className="text-muted">Nothing recent.</Text>
            ) : (
              <View className="gap-3">
                {(activity.data?.items ?? []).slice(0, 8).map((a) => (
                  <View key={a.id} className="flex-row gap-3">
                    <View className="mt-1.5 h-2 w-2 rounded-full bg-accent" />
                    <View className="min-w-0 flex-1">
                      <Text type="body-sm" weight="medium" className="text-foreground">{a.title}</Text>
                      <Text type="body-xs" className="text-muted" numberOfLines={2}>{a.detail ? `${a.detail} · ` : ""}{timeAgo(a.at)}</Text>
                    </View>
                  </View>
                ))}
              </View>
            )}
          </SectionCard>
        </View>
      )}
    </AppScreen>
  );
}
