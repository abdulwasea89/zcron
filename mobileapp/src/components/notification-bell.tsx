import React from "react";
import { Pressable, View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import { router } from "expo-router";

import { Icon } from "@/components/icon";
import { elevation, fonts, getPalette } from "@/lib/theme";
import { useNotificationStore } from "@/stores/notification-store";

/**
 * Top-right bell that opens the notifications feed. Rendered by `AppScreen` on
 * every in-app screen. The unread badge reads the live store, which is seeded
 * from the API at launch and bumped by the WebSocket client.
 *
 * Deliberately a plain `Pressable`, not a HeroUI `Button`: on Android the
 * button's animated press-feedback surface can render a stuck translucent disc
 * (Reanimated mismatch), and an explicit transparent background guarantees a
 * clean circular hit target on every platform.
 */
export function NotificationBell() {
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  const isDark = useColorScheme() === "dark";
  const palette = getPalette(isDark);
  const bellColor = palette.foreground;

  return (
    <View className="relative">
      <Pressable
        onPress={() => router.push("/notifications")}
        accessibilityRole="button"
        accessibilityLabel={`Notifications${unreadCount > 0 ? `, ${unreadCount} unread` : ""}`}
        hitSlop={6}
        style={({ pressed }) => [
          {
            width: 40,
            height: 40,
            alignItems: "center",
            justifyContent: "center",
            borderRadius: 20,
            backgroundColor: palette.surface,
            opacity: pressed ? 0.6 : 1,
          },
          elevation.card,
        ]}
      >
        <Icon name={unreadCount > 0 ? "bell.badge.fill" : "bell"} android={unreadCount > 0 ? "bell_fill" : "bell"} size={18} color={bellColor} weight="medium" />
      </Pressable>

      {unreadCount > 0 ? (
        <View pointerEvents="none" className="absolute -right-0.5 -top-0.5 h-[18px] min-w-[18px] items-center justify-center rounded-full border-2 border-background bg-danger px-1">
          <Text maxFontSizeMultiplier={1.1} className="text-[10px] leading-none text-danger-foreground" style={{ fontFamily: fonts.bold }}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      ) : null}
    </View>
  );
}
