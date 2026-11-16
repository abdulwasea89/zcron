import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { FadeIn } from "react-native-reanimated";
import { Text } from "@/components/ui/text";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { fonts } from "@/lib/theme";
import type { OrganizationOut } from "@/types/api";

type Status = "open" | "half_day" | "closed";
type IconName = keyof typeof Ionicons.glyphMap;

const STATUSES: { value: Status; label: string; icon: IconName; detail: string; members: string }[] = [
  { value: "open", label: "Open", icon: "sunny-outline", detail: "Normal hours", members: "Members can book classes and walk in as usual." },
  { value: "half_day", label: "Half day", icon: "partly-sunny-outline", detail: "Shorter hours today", members: "Bookings stay open. Members see that hours are shorter today." },
  { value: "closed", label: "Closed", icon: "moon-outline", detail: "No bookings or walk-ins", members: "The gym shows as unavailable. No new bookings or walk-ins." },
];

/**
 * Gym status, laid out like the profile screen: the current state up top,
 * then one grouped list to change it. Changes show at once and save in the
 * background; a failed save flips back with a note.
 */
export default function GymStatusScreen() {
  const p = usePalette();
  const org = useGet<OrganizationOut>("/organizations/me", ["gym_status.changed"]);
  const [error, setError] = useState<string | null>(null);

  const current = (org.data?.gym_status ?? "open") as Status;
  const meta = STATUSES.find((s) => s.value === current) ?? STATUSES[0];
  const dot = current === "open" ? p.success : current === "half_day" ? p.warning : p.danger;

  const setStatus = async (status: Status) => {
    if (status === current) return;
    const previous = current;
    setError(null);
    org.mutate((o) => (o ? { ...o, gym_status: status } : o));
    try {
      await api.patch<OrganizationOut>("/organizations/me/gym-status", { gym_status: status }, { idempotent: true });
    } catch (e) {
      org.mutate((o) => (o ? { ...o, gym_status: previous } : o));
      setError(e instanceof ApiError ? e.message : "Couldn't change the status. Try again.");
    }
  };

  return (
    <AppScreen title="Gym status" onRefresh={org.refetch}>
      {org.loading && !org.data ? (
        <DashboardSkeleton variant="list" />
      ) : org.error && !org.data ? (
        <DashboardError message={org.error} onRetry={org.refetch} />
      ) : (
        <>
          {/* Current state */}
          <Animated.View key={current} entering={FadeIn.duration(180)} className="mb-6 items-center pt-2">
            <View className="h-16 w-16 items-center justify-center rounded-full bg-surface-secondary">
              <Ionicons name={meta.icon} size={30} color={p.foreground} />
            </View>
            <Text className="mt-3 text-foreground" style={{ fontFamily: fonts.bold, fontSize: 22, letterSpacing: -0.4 }}>{meta.label}</Text>
            <View className="mt-1 flex-row items-center gap-1.5">
              <View className="h-2 w-2 rounded-full" style={{ backgroundColor: dot }} />
              <Text type="body-xs" className="text-muted">{org.data?.name ?? "Your gym"} · live now</Text>
            </View>
          </Animated.View>

          {/* Change it */}
          <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Set status</Text>
          <View className="mb-3 overflow-hidden rounded-2xl bg-surface" accessibilityRole="radiogroup" style={{ borderWidth: 1, borderColor: p.border }}>
            {STATUSES.map((s, i) => {
              const on = s.value === current;
              return (
                <Pressable
                  key={s.value}
                  onPress={() => setStatus(s.value)}
                  accessibilityRole="radio"
                  accessibilityState={{ selected: on }}
                  accessibilityLabel={`${s.label}, ${s.detail}`}
                  className={`min-h-[56px] flex-row items-center gap-3.5 px-4 py-3 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}
                >
                  <Ionicons name={s.icon} size={20} color={p.foreground} />
                  <View className="flex-1">
                    <Text type="body-sm" weight="medium" className="text-foreground">{s.label}</Text>
                    <Text type="body-xs" className="text-muted">{s.detail}</Text>
                  </View>
                  {on ? <Ionicons name="checkmark-circle" size={22} color={p.foreground} /> : <View className="h-[22px] w-[22px] rounded-full" style={{ borderWidth: 1.5, borderColor: p.separator }} />}
                </Pressable>
              );
            })}
          </View>

          {/* What members see */}
          <View className="flex-row items-start gap-2.5 px-1">
            <Ionicons name={error ? "alert-circle-outline" : "phone-portrait-outline"} size={15} color={error ? p.danger : p.muted} style={{ marginTop: 1 }} />
            <Text type="body-xs" accessibilityLiveRegion="polite" className={`flex-1 ${error ? "text-danger" : "text-muted"}`}>
              {error ?? `Members see this straight away. ${meta.members}`}
            </Text>
          </View>
        </>
      )}
    </AppScreen>
  );
}
