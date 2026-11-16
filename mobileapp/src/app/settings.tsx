import React from "react";
import { Linking, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { usePalette } from "@/hooks/use-palette";
import { router } from "expo-router";

import { AppScreen } from "@/components/app-screen";
import { RowGroup } from "@/components/profile-hub";
import { Text } from "@/components/ui/text";
import { useGet } from "@/hooks/use-api";
import { elevation, palette } from "@/lib/theme";
import { useThemeStore, type ThemeMode } from "@/stores/theme-store";
import type { MfaStatus } from "@/types/api";

const THEME_OPTIONS = [
  { label: "System", value: "system" },
  { label: "Light", value: "light" },
  { label: "Dark", value: "dark" },
] as const;

/** Settings: appearance, notifications, signed-in devices and sign-in security. */
export default function SettingsScreen() {
  const mode = useThemeStore((s) => s.mode);
  const changeWithReveal = useThemeStore((s) => s.changeWithReveal);
  const mfa = useGet<MfaStatus>("/auth/mfa");

  return (
    <AppScreen title="Settings" showBackButton showNotifications={false}>
      <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Appearance</Text>
      <View className="mb-6 flex-row gap-2.5">
        {THEME_OPTIONS.map((o) => <ThemeCard key={o.value} value={o.value} label={o.label} selected={mode === o.value} onPick={(x, y) => changeWithReveal(o.value, x, y)} />)}
      </View>

      <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Notifications & devices</Text>
      <RowGroup rows={[
        { icon: "notifications-outline", label: "Notifications", value: "Phone settings", onPress: () => Linking.openSettings() },
        { icon: "phone-portrait-outline", label: "Signed-in devices", onPress: () => router.push("/sessions") },
      ]} />

      <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Security</Text>
      <RowGroup rows={[
        { icon: "key-outline", label: "Change password", value: "By email link", onPress: () => router.push("/forgot-password") },
        { icon: "shield-checkmark-outline", label: "Two-step sign-in", value: mfa.data ? (mfa.data.mfa_enabled ? "On" : "Off") : undefined, onPress: () => router.push("/mfa-enroll") },
      ]} />
    </AppScreen>
  );
}

/** Mini phone preview in a theme's colours: header bar, hero card, two rows. */
function Preview({ dark }: { dark: boolean }) {
  const c = dark ? palette.dark : palette.light;
  return (
    <View className="h-[74px] w-full overflow-hidden rounded-xl p-2" style={{ backgroundColor: c.background, borderWidth: 1, borderColor: c.border }}>
      <View className="mb-1.5 h-1.5 w-8 rounded-full" style={{ backgroundColor: c.foreground, opacity: 0.8 }} />
      <View className="mb-1.5 h-5 rounded-md" style={{ backgroundColor: "#1c1c1c" }} />
      <View className="mb-1 h-2.5 rounded" style={{ backgroundColor: c.surface }} />
      <View className="h-2.5 rounded" style={{ backgroundColor: c.surface }} />
    </View>
  );
}

function ThemeCard({ value, label, selected, onPick }: { value: ThemeMode; label: string; selected: boolean; onPick: (x: number, y: number) => void }) {
  const p = usePalette();
  return (
    <Pressable
      onPress={(e) => onPick(e.nativeEvent.pageX, e.nativeEvent.pageY)}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      accessibilityLabel={`${label} theme`}
      className="flex-1 items-center gap-2 rounded-2xl bg-surface p-2.5 active:opacity-80"
      style={[{ borderWidth: selected ? 2 : 1, borderColor: selected ? p.accent : p.border }, elevation.card]}
    >
      {value === "system" ? (
        <View className="w-full flex-row overflow-hidden rounded-xl">
          <View className="flex-1 overflow-hidden"><Preview dark={false} /></View>
          <View className="flex-1 overflow-hidden"><Preview dark /></View>
        </View>
      ) : (
        <Preview dark={value === "dark"} />
      )}
      <View className="flex-row items-center gap-1">
        {selected ? <Ionicons name="checkmark-circle" size={14} color={p.accent} /> : null}
        <Text type="body-xs" weight="semibold" className="text-foreground">{label}</Text>
      </View>
    </Pressable>
  );
}
