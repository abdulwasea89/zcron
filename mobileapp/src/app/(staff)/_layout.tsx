import { Tabs } from "expo-router";
import type { TabsScreenOptions as BottomTabNavigationOptions } from "expo-router/tabs";
import type { TabSymbol } from "@/components/tab-icon";
import { DockTabBar, tabScreenLayout, useTabIcon, useTabScreenOptions } from "@/components/tab-bar";
import { RequireAuth } from "@/components/auth-guard";
import { useAuthStore } from "@/stores/auth-store";

const SYMBOLS = {
  dashboard: { glyph: "home" },
  shift: { glyph: "time" },
  cashLog: { glyph: "cash" },
  receipts: { glyph: "receipt" },
  pay: { glyph: "card" },
  profile: { glyph: "person" },
} satisfies Record<string, TabSymbol>;

/** Route stays registered (deep links, shortcuts) but has no dock button. */
const HIDDEN: BottomTabNavigationOptions = { tabBarItemStyle: { display: "none" }, tabBarButton: () => null };

/**
 * Staff tabs follow what each role is allowed to do on the backend:
 * - Front desk: Home, Shift, Cash, Receipts (pay reachable from Home).
 * - Trainer:    Home, Shift, Pay (cash logging and receipt review aren't
 *   trainer permissions, so those tabs would only ever show errors).
 */
export default function StaffLayout() {
  const screenOptions = useTabScreenOptions();
  const icon = useTabIcon();
  const isDesk = useAuthStore((s) => s.user?.role) === "front_desk";

  return (
    <RequireAuth roles={["trainer", "front_desk"]}>
      <Tabs screenOptions={screenOptions} screenLayout={tabScreenLayout} tabBar={(props) => <DockTabBar {...props} />}>
        <Tabs.Screen name="dashboard" options={{ title: "Home", tabBarIcon: icon(SYMBOLS.dashboard) }} />
        <Tabs.Screen name="shift" options={{ title: "Shift", tabBarIcon: icon(SYMBOLS.shift) }} />
        <Tabs.Screen name="cash-log" options={isDesk ? { title: "Cash", tabBarIcon: icon(SYMBOLS.cashLog) } : HIDDEN} />
        <Tabs.Screen name="receipts" options={isDesk ? { title: "Receipts", tabBarIcon: icon(SYMBOLS.receipts) } : HIDDEN} />
        <Tabs.Screen name="pay" options={isDesk ? HIDDEN : { title: "Pay", tabBarIcon: icon(SYMBOLS.pay) }} />
        <Tabs.Screen name="profile" options={{ title: "Profile", tabBarIcon: icon(SYMBOLS.profile) }} />
      </Tabs>
    </RequireAuth>
  );
}
