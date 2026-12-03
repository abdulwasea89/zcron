import React, { useState } from "react";
import { Pressable, RefreshControl, View, ScrollView, useColorScheme, type GestureResponderEvent } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { router } from "expo-router";
import { Text } from "@/components/ui/text";
import { Eyebrow, Title, TitleCompact } from "@/components/ui/typography";
import { useDockLeadsWithAssistant, useTabBarInset } from "@/components/tab-bar";
import { NotificationBell } from "@/components/notification-bell";
import { usePalette } from "@/hooks/use-palette";
import { useThemeStore } from "@/stores/theme-store";
import { elevation, space } from "@/lib/theme";

interface AppScreenProps {
  title?: string;
  subtitle?: string;
  headerRight?: React.ReactNode;
  showNotifications?: boolean;
  showBackButton?: boolean;
  headerVariant?: "default" | "dashboard";
  footer?: React.ReactNode;
  fab?: React.ReactNode;
  children: React.ReactNode;
  noBottomInset?: boolean;
  onRefresh?: () => void;
  /** Skip the title (the screen leads with its own hero, e.g. Profile). */
  hideTitle?: boolean;
}

/** Round white utility control that floats on the canvas. */
export function headerButton(label: string, onPress: (e: GestureResponderEvent) => void, children: React.ReactNode) {
  return (
    <Pressable
      key={label}
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={6}
      className="h-10 w-10 items-center justify-center rounded-full bg-surface active:opacity-60"
      style={elevation.card}
    >
      {children}
    </Pressable>
  );
}

/**
 * Screen frame. A compact header (context line, one-line title, bell) stays
 * pinned while content scrolls beneath it; a hairline appears only once
 * something is under it.
 *
 * - `dashboard`: a small context line (the club, with a live dot) above a bold
 *   greeting.
 * - `default`: title and optional subtitle; `showBackButton` adds a bare back
 *   arrow and a compact title. `hideTitle` drops the title row text.
 *
 * `onRefresh` wires pull-to-refresh, and also a "Refresh page" accessibility
 * action on the title row for screen-reader users.
 */
export function AppScreen({
  title, subtitle, headerRight, showNotifications, showBackButton = false,
  headerVariant = "default", footer, fab, children, noBottomInset, onRefresh, hideTitle = false,
}: AppScreenProps) {
  const insets = useSafeAreaInsets();
  const tabBarInset = useTabBarInset();
  const p = usePalette();
  const bottomInset = tabBarInset || insets.bottom;
  // Inside the tab navigator the bell usually lives in the dock; owners and
  // managers have the AI there instead, so their bell stays in the header.
  const assistantInDock = useDockLeadsWithAssistant();
  const bell = showNotifications ?? (tabBarInset === 0 || assistantInDock);
  const isDark = useColorScheme() === "dark";
  const changeTheme = useThemeStore((s) => s.changeWithReveal);
  const dashboard = headerVariant === "dashboard";
  const Heading = showBackButton ? TitleCompact : Title;
  const [refreshing, setRefreshing] = useState(false);

  const refresh = onRefresh
    ? () => {
        setRefreshing(true);
        onRefresh();
        // Data hooks don't report completion; a short beat confirms the pull.
        setTimeout(() => setRefreshing(false), 700);
      }
    : undefined;

  return (
    <View className="flex-1 bg-background">
      <View
        className="bg-background"
        style={{ paddingTop: Math.max(insets.top, 16) + 6, paddingHorizontal: space.gutter, paddingBottom: 10 }}
      >
        {dashboard && subtitle ? (
          <View className="mb-1.5 flex-row items-center gap-2">
            <View className="h-2 w-2 rounded-full bg-accent" />
            <Eyebrow numberOfLines={1} className="min-w-0 flex-1">{subtitle}</Eyebrow>
          </View>
        ) : null}
        <View
          className="flex-row items-center gap-3"
          accessibilityActions={refresh ? [{ name: "refresh", label: "Refresh page" }] : undefined}
          onAccessibilityAction={refresh ? (e) => { if (e.nativeEvent.actionName === "refresh") refresh(); } : undefined}
        >
          {showBackButton ? (
            <Pressable onPress={() => (router.canGoBack() ? router.back() : router.replace("/"))} accessibilityRole="button" accessibilityLabel="Go back" hitSlop={10} className="-ml-1 h-10 w-8 items-center justify-center active:opacity-50">
              <Ionicons name="arrow-back" size={22} color={p.foreground} />
            </Pressable>
          ) : null}
          {hideTitle ? <View className="flex-1" /> : <Heading accessibilityRole="header" className="min-w-0 flex-1 text-foreground" numberOfLines={1}>{title || "Zcron"}</Heading>}
          <View className="shrink-0 flex-row items-center gap-2">
            {headerRight}
            {/* Quick light/dark switch on home screens; Profile → Appearance
                also offers "System". The icon shows where a tap takes you. */}
            {dashboard
              ? headerButton(isDark ? "Switch to light mode" : "Switch to dark mode", (e) => changeTheme(isDark ? "light" : "dark", e.nativeEvent.pageX, e.nativeEvent.pageY),
                  <Ionicons name={isDark ? "sunny-outline" : "moon-outline"} size={19} color={p.foreground} />)
              : null}
            {bell ? <NotificationBell /> : null}
          </View>
        </View>
        {!dashboard && subtitle ? <Text type="body-sm" className="mt-1.5 text-muted">{subtitle}</Text> : null}
      </View>
      <ScrollView
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: 12, paddingBottom: noBottomInset ? 0 : bottomInset + 28 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
        showsVerticalScrollIndicator={false}
        refreshControl={refresh ? <RefreshControl refreshing={refreshing} onRefresh={refresh} tintColor={p.accent} colors={[p.accent]} /> : undefined}
      >
        {children}
        {footer ? <View className="pt-6">{footer}</View> : null}
      </ScrollView>
      {fab ? <View className="absolute" style={{ right: space.gutter, bottom: bottomInset + 16 }}>{fab}</View> : null}
    </View>
  );
}
