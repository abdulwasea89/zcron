import React, { useEffect, useMemo, useState } from "react";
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
import { api } from "@/lib/api";
import { compactNumber } from "@/lib/format";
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

const PAGE = 50;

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
  const [q, setQ] = useState("");
  const [term, setTerm] = useState("");
  const [filter, setFilter] = useState<(typeof FILTERS)[number]["key"]>("all");
  // Search on the server, a moment after typing stops.
  useEffect(() => { const t = setTimeout(() => setTerm(q.trim()), 300); return () => clearTimeout(t); }, [q]);

  // Pages of 50 from the server: a big gym can have hundreds of thousands.
  const base = `/members?role=member&limit=${PAGE}${filter === "all" ? "" : `&status=${filter}`}${term ? `&q=${encodeURIComponent(term)}` : ""}`;
  const members = useGet<DirectoryItem[]>(`${base}&offset=0`, ["membership.changed"]);
  const countsReq = useGet<Record<string, number>>("/members/counts?role=member", ["membership.changed"]);
  const [more, setMore] = useState<DirectoryItem[]>([]);
  const [loadingMore, setLoadingMore] = useState(false);
  const [done, setDone] = useState(false);
  useEffect(() => { setMore([]); setDone(false); }, [base, members.data]);

  const rows = useMemo(() => [...(members.data ?? []), ...more], [members.data, more]);
  const hasMore = !done && (members.data?.length ?? 0) === PAGE;
  const loadMore = async () => {
    if (loadingMore) return;
    setLoadingMore(true);
    try {
      const page = await api.get<DirectoryItem[]>(`${base}&offset=${rows.length}`);
      setMore((prev) => [...prev, ...page]);
      if (page.length < PAGE) setDone(true);
    } finally {
      setLoadingMore(false);
    }
  };

  const counts = useMemo(() => {
    const c: Record<string, number> = { ...(countsReq.data ?? {}) };
    c.all = Object.values(countsReq.data ?? {}).reduce((a, b) => a + b, 0);
    return c;
  }, [countsReq.data]);
  const refresh = () => { members.refetch(); countsReq.refetch(); };

  return (
    <AppScreen title="Members" subtitle={countsReq.data ? `${compactNumber(counts.all)} members` : undefined} showBackButton onRefresh={refresh}>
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
              <Text type="body-xs" style={{ color: on ? p.inkForeground : p.muted }}>{compactNumber(counts[f.key] ?? 0)}</Text>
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
          {hasMore ? (
            <Pressable onPress={loadMore} disabled={loadingMore} accessibilityRole="button" className="min-h-[52px] items-center justify-center border-t border-border active:bg-surface-secondary">
              <Text type="body-sm" weight="semibold" style={{ color: p.accent }}>{loadingMore ? "Loading…" : "Show more"}</Text>
            </Pressable>
          ) : null}
        </View>
      )}
    </AppScreen>
  );
}
