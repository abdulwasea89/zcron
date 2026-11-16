import React, { useMemo, useState } from "react";
import { Pressable, ScrollView, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { EmptyState } from "@/components/empty-state";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { memberStatusTone } from "@/components/status-chip";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { elevation, fonts } from "@/lib/theme";

interface DirectoryItem {
  member_id: string;
  email: string;
  full_name: string | null;
  display_name: string | null;
  role: string;
  member_status: string;
  phone: string | null;
  /** Plan on their latest subscription. */
  plan_name?: string | null;
}

const FILTERS = [
  { key: "all", label: "All" },
  { key: "active", label: "Active" },
  { key: "grace", label: "Grace" },
  { key: "expired", label: "Expired" },
  { key: "pending_approval", label: "Pending" },
  { key: "frozen", label: "Frozen" },
] as const;

function initials(name: string) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
}

/**
 * Member directory (owner, manager, front desk): search by name, email or
 * phone and filter by status. Tap a member for their profile. Bulk imports
 * and deactivations stay on the web portal.
 */
export default function MembersScreen() {
  const p = usePalette();
  const members = useGet<DirectoryItem[]>("/members?role=member", ["membership.changed"]);
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");

  const rows = useMemo(() => {
    const term = q.trim().toLowerCase();
    return (members.data ?? [])
      .filter((m) => filter === "all" || m.member_status === filter)
      .filter((m) => !term || [m.full_name, m.display_name, m.email, m.phone, m.plan_name].some((v) => v?.toLowerCase().includes(term)))
      .sort((a, b) => (a.display_name || a.full_name || a.email).localeCompare(b.display_name || b.full_name || b.email));
  }, [members.data, q, filter]);

  const counts = useMemo(() => {
    const c: Record<string, number> = { all: members.data?.length ?? 0 };
    for (const m of members.data ?? []) c[m.member_status] = (c[m.member_status] ?? 0) + 1;
    return c;
  }, [members.data]);

  return (
    <AppScreen title="Members" subtitle={members.data ? `${members.data.length} members` : undefined} showBackButton onRefresh={members.refetch}>
      <View className="mb-3 min-h-[44px] flex-row items-center gap-2 rounded-full bg-surface px-4" style={{ borderWidth: 1, borderColor: p.border }}>
        <Ionicons name="search" size={17} color={p.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder="Search name, plan, email or phone" placeholderTextColor={p.placeholder} autoCorrect={false} accessibilityLabel="Search members" maxFontSizeMultiplier={1.25} className="flex-1 text-foreground" style={{ fontFamily: fonts.regular, fontSize: 15, paddingVertical: 10 }} />
        {q ? <Pressable onPress={() => setQ("")} hitSlop={8} accessibilityLabel="Clear search"><Ionicons name="close-circle" size={17} color={p.muted} /></Pressable> : null}
      </View>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} className="-mx-5 mb-4" contentContainerStyle={{ paddingHorizontal: 20, gap: 8 }}>
        {FILTERS.map((f) => {
          const on = filter === f.key;
          return (
            <Pressable key={f.key} onPress={() => setFilter(f.key)} accessibilityRole="button" accessibilityState={{ selected: on }} className="min-h-[34px] flex-row items-center gap-1.5 rounded-full px-3.5" style={{ backgroundColor: on ? p.ink : p.surface, borderWidth: on ? 0 : 1, borderColor: p.border }}>
              <Text type="body-xs" weight="semibold" style={{ color: on ? p.inkForeground : p.foreground }}>{f.label}</Text>
              <Text type="body-xs" style={{ color: on ? p.inkForeground : p.muted }}>{counts[f.key] ?? 0}</Text>
            </Pressable>
          );
        })}
      </ScrollView>

      {members.loading && !members.data ? (
        <DashboardSkeleton variant="list" />
      ) : members.error ? (
        <DashboardError message={members.error} onRetry={members.refetch} />
      ) : rows.length === 0 ? (
        <EmptyState title="No members match" message={q ? "Try a different name, email or phone." : "No members in this group yet."} icon="person.2" />
      ) : (
        <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
          {rows.map((m, i) => {
            const name = m.display_name || m.full_name || m.email;
            return (
              <Pressable key={m.member_id} onPress={() => router.push({ pathname: "/members/[id]", params: { id: m.member_id } })} accessibilityRole="button" accessibilityLabel={`${name}, ${m.member_status.replace(/_/g, " ")}`} className={`min-h-[60px] flex-row items-center gap-3 px-4 py-2.5 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-tertiary">
                  <Text type="body-xs" weight="bold" className="text-foreground">{initials(name)}</Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{name}</Text>
                  <Text type="body-xs" className="text-muted" numberOfLines={1}>
                    {m.plan_name ? <Text type="body-xs" weight="semibold" className="text-foreground">{m.plan_name}</Text> : <Text type="body-xs" className="text-muted">No plan</Text>}
                    {` · ${m.phone || m.email}`}
                  </Text>
                </View>
                <Badge tone={memberStatusTone(m.member_status)} label={m.member_status.replace(/_/g, " ")} />
              </Pressable>
            );
          })}
        </View>
      )}
    </AppScreen>
  );
}
