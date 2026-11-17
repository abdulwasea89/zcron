import React, { useState } from "react";
import { View } from "react-native";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { EmptyState } from "@/components/empty-state";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { elevation } from "@/lib/theme";

interface SessionOut {
  id: string;
  device_type: string | null;
  os: string | null;
  ip_address: string | null;
  last_activity_at: string | null;
  revoked: boolean;
  current: boolean;
}

/**
 * Every device signed in to this account. Signing a device out invalidates
 * its refresh token immediately (Security rule 8). This device can't be
 * signed out from here — use Sign out on Profile.
 */
export default function SessionsScreen() {
  const p = usePalette();
  const sessions = useGet<SessionOut[]>("/auth/sessions");
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const active = (sessions.data ?? []).filter((s) => !s.revoked).sort((a, b) => Number(b.current) - Number(a.current));

  const revoke = async (id: string) => {
    setBusy(id);
    setError(null);
    try {
      await api.del(`/auth/sessions/${id}`, { idempotent: true });
      sessions.refetch();
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't sign that device out.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <AppScreen title="Signed-in devices" subtitle="Sign out any device you don't recognise" showBackButton showNotifications={false} onRefresh={sessions.refetch}>
      {error ? <Text type="body-sm" accessibilityLiveRegion="polite" className="mb-3 text-danger">{error}</Text> : null}
      {sessions.loading && !sessions.data ? (
        <DashboardSkeleton variant="list" />
      ) : sessions.error ? (
        <DashboardError message={sessions.error} onRetry={sessions.refetch} />
      ) : active.length === 0 ? (
        <EmptyState title="No active sessions" icon="iphone" />
      ) : (
        <View className="overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
          {active.map((s, i) => {
            const label = [s.device_type, s.os].filter(Boolean).join(" · ") || "Unknown device";
            const mobile = /ios|android|mobile|phone/i.test(`${s.device_type} ${s.os}`);
            return (
              <View key={s.id} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
                <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary">
                  <Ionicons name={mobile ? "phone-portrait-outline" : "laptop-outline"} size={18} color={p.foreground} />
                </View>
                <View className="min-w-0 flex-1">
                  <Text type="body-sm" weight="medium" className="text-foreground" numberOfLines={1}>{label}</Text>
                  <Text type="body-xs" className="text-muted" numberOfLines={1}>{s.last_activity_at ? `Active ${timeAgo(s.last_activity_at)}` : "Activity unknown"}{s.ip_address ? ` · ${s.ip_address}` : ""}</Text>
                </View>
                {s.current ? <Badge tone="success" dot label="This device" /> : (
                  <Button variant="secondary" loading={busy === s.id} onPress={() => revoke(s.id)} className="px-3">Sign out</Button>
                )}
              </View>
            );
          })}
        </View>
      )}
    </AppScreen>
  );
}
