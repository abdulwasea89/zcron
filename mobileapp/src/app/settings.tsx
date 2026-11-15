import React from "react";
import { Linking, View } from "react-native";
import { router } from "expo-router";

import { AppScreen } from "@/components/app-screen";
import { RowGroup } from "@/components/profile-hub";
import { Segmented } from "@/components/auth/segmented";
import { Text } from "@/components/ui/text";
import { useGet } from "@/hooks/use-api";
import { elevation } from "@/lib/theme";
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
  const setMode = useThemeStore((s) => s.setMode);
  const mfa = useGet<MfaStatus>("/auth/mfa");

  return (
    <AppScreen title="Settings" showBackButton showNotifications={false}>
      <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Appearance</Text>
      <View className="mb-1 rounded-2xl bg-surface p-3" style={elevation.card}>
        <Segmented options={THEME_OPTIONS} value={mode} onChange={(v) => setMode(v as ThemeMode)} />
      </View>
      <Text type="body-xs" className="mb-5 ml-1 text-muted">System follows your phone’s light or dark setting.</Text>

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
