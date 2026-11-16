import React, { use, useEffect, useState } from "react";
import { Keyboard, Platform, Pressable, View, useColorScheme, useWindowDimensions } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { useAnimatedStyle, useSharedValue, withDelay, withTiming } from "react-native-reanimated";
import { BottomTabBarHeightContext, type BottomTabBarProps, type BottomTabNavigationOptions } from "@react-navigation/bottom-tabs";
import { router } from "expo-router";
import { TabIcon } from "@/components/tab-icon";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { useAssistantStore } from "@/stores/assistant-store";
import { useNotificationStore } from "@/stores/notification-store";
import { useAuthStore } from "@/stores/auth-store";
import { useDisplayName } from "@/hooks/use-display-name";
import type { TabSymbol } from "@/components/tab-icon";
import { fonts, getPalette } from "@/lib/theme";

/** Dock geometry: button size, pill padding, gap above the home indicator. */
const BUTTON_MAX = 48;
const PAD = 5;
export const DOCK_HEIGHT = BUTTON_MAX + PAD * 2;
const BOTTOM_GAP = 12;

/**
 * Space content must leave at the bottom so the last row clears the floating
 * dock. Zero outside a tab navigator (pushed screens use the safe area).
 */
export function useTabBarInset() {
  const inTabs = use(BottomTabBarHeightContext) !== undefined;
  const insets = useSafeAreaInsets();
  return inTabs ? DOCK_HEIGHT + BOTTOM_GAP + insets.bottom + 8 : 0;
}

/**
 * Owners and managers get the AI assistant in the dock's left slot (where
 * Shopify puts search); their bell lives in the pinned header instead.
 * Everyone else keeps the bell in the dock.
 */
export function useDockLeadsWithAssistant() {
  const role = useAuthStore((s) => s.user?.role);
  return role === "owner" || role === "manager";
}

export function useTabIcon() {
  return (symbol: TabSymbol) =>
    function TabBarIcon({ focused }: { focused: boolean }) {
      return <TabIcon symbol={symbol} focused={focused} />;
    };
}

export const tabScreenLayout = ({ children }: { children: React.ReactElement }) => children;

/** Screen options shared by the role navigators; the dock itself is `DockTabBar`. */
export function useTabScreenOptions(): BottomTabNavigationOptions {
  const p = getPalette(useColorScheme() === "dark");
  return {
    headerShown: false,
    sceneStyle: { backgroundColor: p.background },
  };
}

/** A route the current user isn't offered (hidden via `tabBarItemStyle: display none`). */
function isHidden(options: BottomTabNavigationOptions) {
  const style = options.tabBarItemStyle as { display?: string } | undefined;
  return style?.display === "none";
}

/**
 * Floating dock, built like Shopify's: three outlined white shapes —
 *   [ notifications ]  [ main tabs pill ]  [ profile ]
 * The bell (with its unread badge) is always one tap away on every tab; the
 * current tab sits on a light grey disc with a filled glyph; the profile
 * button shows the user's initials. Each control is named for assistive tech.
 */
export function DockTabBar({ state, descriptors, navigation }: BottomTabBarProps) {
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  const insets = useSafeAreaInsets();
  const [keyboardOpen, setKeyboardOpen] = useState(false);

  // Android resizes the window for the keyboard, which would lift the dock
  // over the field being typed into; hide it while the keyboard is up.
  useEffect(() => {
    if (Platform.OS !== "android") return;
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardOpen(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardOpen(false));
    return () => { show.remove(); hide.remove(); };
  }, []);

  const { width } = useWindowDimensions();
  const visible = state.routes
    .map((route, index) => ({ route, index, options: descriptors[route.key].options }))
    .filter(({ options }) => !isHidden(options));
  const profile = visible.find(({ route }) => route.name === "profile");
  const main = visible.filter((v) => v !== profile);
  // Size buttons so the pill (tabs + menu) and the two circles always fit:
  // (n + 2) buttons, plus pill padding, borders, gaps and screen margins.
  const pillCount = main.length + 1;
  const BUTTON = Math.max(38, Math.min(BUTTON_MAX, Math.floor((width - 66) / (pillCount + 2))));

  const OUTER = BUTTON + PAD * 2;
  const unread = useNotificationStore((s) => s.unreadCount);
  const assistantFirst = useDockLeadsWithAssistant();
  const assistantStage = useAssistantStore((s) => s.stage);
  const openAssistant = useAssistantStore((s) => s.openBar);
  const assistantOpen = assistantStage !== "closed";
  // The dock steps aside while the assistant bar grows out of its AI button,
  // and returns once the bar has folded back into it.
  const fade = useSharedValue(1);
  useEffect(() => {
    fade.value = assistantOpen ? withTiming(0, { duration: 140 }) : withDelay(160, withTiming(1, { duration: 180 }));
  }, [assistantOpen, fade]);
  const dockFade = useAnimatedStyle(() => ({ opacity: fade.value }));
  const fullName = useDisplayName();
  const initials = (fullName ?? "").trim().split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");

  // Thin outline + faint lift, as in the reference: shapes read on any content.
  const surface = {
    backgroundColor: p.surface,
    borderWidth: 1,
    borderColor: isDark ? "#2c3330" : "#e3e6e4",
    shadowColor: "#000",
    shadowOpacity: isDark ? 0.35 : 0.07,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 4,
  };
  const round = { width: OUTER, height: OUTER, borderRadius: OUTER / 2, alignItems: "center" as const, justifyContent: "center" as const };

  const button = ({ route, index, options }: (typeof visible)[number]) => {
    const focused = state.index === index;
    const label = options.title ?? route.name;
    const onPress = () => {
      const event = navigation.emit({ type: "tabPress", target: route.key, canPreventDefault: true });
      if (!focused && !event.defaultPrevented) navigation.navigate(route.name, route.params);
    };
    return (
      <Pressable
        key={route.key}
        onPress={onPress}
        onLongPress={() => navigation.emit({ type: "tabLongPress", target: route.key })}
        accessibilityRole="tab"
        accessibilityState={{ selected: focused }}
        accessibilityLabel={label}
        hitSlop={2}
        style={({ pressed }) => ({
          width: BUTTON,
          height: BUTTON,
          borderRadius: BUTTON / 2,
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: focused ? (isDark ? p.surfaceTertiary : "#eef0ef") : pressed ? p.surfaceSecondary : "transparent",
        })}
      >
        {options.tabBarIcon?.({ focused, color: p.foreground, size: 24 })}
      </Pressable>
    );
  };

  if (keyboardOpen) return null;

  return (
    <Animated.View
      pointerEvents={assistantOpen ? "none" : "box-none"}
      accessibilityElementsHidden={assistantOpen}
      importantForAccessibility={assistantOpen ? "no-hide-descendants" : "auto"}
      style={[dockFade, { position: "absolute", left: 0, right: 0, bottom: insets.bottom + BOTTOM_GAP, flexDirection: "row", justifyContent: "center", alignItems: "center", gap: 6, paddingHorizontal: 12 }]}
    >
      {assistantFirst ? (
        <Pressable
          onPress={(e) => {
            const { pageX, pageY, locationX, locationY } = e.nativeEvent;
            openAssistant({ x: pageX - locationX, y: pageY - locationY, size: OUTER });
          }}
          accessibilityRole="button"
          accessibilityLabel="Ask Acron AI"
          accessibilityHint="Ask questions about your gym's data"
          style={({ pressed }) => [round, surface, pressed ? { backgroundColor: p.surfaceSecondary } : null]}
        >
          <View style={{ width: BUTTON - 6, height: BUTTON - 6, borderRadius: (BUTTON - 6) / 2, alignItems: "center", justifyContent: "center", backgroundColor: p.accent }}>
            <Ionicons name="sparkles" size={18} color={p.accentForeground} />
          </View>
        </Pressable>
      ) : (
        <Pressable
          onPress={() => router.push("/notifications")}
          accessibilityRole="button"
          accessibilityLabel={`Notifications${unread > 0 ? `, ${unread} unread` : ""}`}
          style={({ pressed }) => [round, surface, pressed ? { backgroundColor: p.surfaceSecondary } : null]}
        >
          <Ionicons name="notifications-outline" size={23} color={p.foreground} />
          {unread > 0 ? (
            <View pointerEvents="none" style={{ position: "absolute", top: OUTER * 0.22, right: OUTER * 0.24, minWidth: 10, height: 10, borderRadius: 5, backgroundColor: p.danger, borderWidth: 2, borderColor: p.surface }} />
          ) : null}
        </Pressable>
      )}
      <View accessibilityRole="tablist" style={[{ flexDirection: "row", padding: PAD - 1, borderRadius: OUTER / 2 }, surface]}>
        {main.map(button)}
        <Pressable
          onPress={() => router.push("/more")}
          accessibilityRole="button"
          accessibilityLabel="More"
          accessibilityHint="Opens the full menu"
          hitSlop={2}
          style={({ pressed }) => ({ width: BUTTON, height: BUTTON, borderRadius: BUTTON / 2, alignItems: "center", justifyContent: "center", backgroundColor: pressed ? p.surfaceSecondary : "transparent" })}
        >
          <Ionicons name="menu-outline" size={24} color={p.foreground} />
        </Pressable>
      </View>
      {profile ? (
        <Pressable
          onPress={() => {
            const event = navigation.emit({ type: "tabPress", target: profile.route.key, canPreventDefault: true });
            if (!event.defaultPrevented) navigation.navigate(profile.route.name, profile.route.params);
          }}
          accessibilityRole="tab"
          accessibilityState={{ selected: state.index === profile.index }}
          accessibilityLabel={profile.options.title ?? "Profile"}
          style={({ pressed }) => [round, surface, pressed ? { backgroundColor: p.surfaceSecondary } : null]}
        >
          <View style={{ width: BUTTON - 6, height: BUTTON - 6, borderRadius: (BUTTON - 6) / 2, alignItems: "center", justifyContent: "center", backgroundColor: state.index === profile.index ? p.foreground : (isDark ? p.surfaceTertiary : "#eef0ef") }}>
            {initials ? (
              <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.bold, fontSize: 15, color: state.index === profile.index ? p.background : p.foreground }}>{initials}</Text>
            ) : (
              profile.options.tabBarIcon?.({ focused: state.index === profile.index, color: p.foreground, size: 22 })
            )}
          </View>
        </Pressable>
      ) : null}
    </Animated.View>
  );
}
