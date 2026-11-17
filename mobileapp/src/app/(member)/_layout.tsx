import { useEffect } from "react";
import { router, Tabs } from "expo-router";
import type { TabsScreenOptions as BottomTabNavigationOptions } from "expo-router/tabs";
import type { TabSymbol } from "@/components/tab-icon";
import { DockTabBar, tabScreenLayout, useTabIcon, useTabScreenOptions } from "@/components/tab-bar";
import { RequireAuth } from "@/components/auth-guard";
import { getIndustry } from "@/lib/industries";
import { recoverPendingReceipt } from "@/lib/pending-receipt";
import { useOrgStore } from "@/stores/org-store";

const SYMBOLS = {
  dashboard: { glyph: "home" },
  classes: { glyph: "barbell" },
  space: { glyph: "business" },
  payments: { glyph: "card" },
  profile: { glyph: "person" },
} satisfies Record<string, TabSymbol>;

/**
 * A tab the current member isn't offered: removed from the bar (display none
 * + no button) while the route stays registered. Office seat-holders don't
 * pay individually (their company is billed), so the gym "Classes" and
 * "Payments" tabs hide for them and a "Space" booking tab appears instead.
 */
const HIDDEN: BottomTabNavigationOptions = {
  tabBarItemStyle: { display: "none" },
  tabBarButton: () => null,
};

export default function MemberLayout() {
  const screenOptions = useTabScreenOptions();
  const icon = useTabIcon();
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const isOffice = getIndustry(activeOrg?.industry).key === "office";

  // Android can kill the app while the camera or gallery is open; it restarts
  // on Home. Bring a photo picked for a receipt back to the upload screen.
  useEffect(() => {
    let alive = true;
    recoverPendingReceipt().then((found) => {
      if (found && alive) router.navigate("/(member)/upload-receipt");
    });
    return () => { alive = false; };
  }, []);

  return (
    <RequireAuth roles={["member"]}>
      <Tabs screenOptions={screenOptions} screenLayout={tabScreenLayout} tabBar={(props) => <DockTabBar {...props} />}>
        <Tabs.Screen
          name="dashboard"
          options={{ title: "Home", tabBarIcon: icon(SYMBOLS.dashboard) }}
        />
        <Tabs.Screen
          name="classes"
          options={isOffice ? HIDDEN : { title: "Classes", tabBarIcon: icon(SYMBOLS.classes) }}
        />
        <Tabs.Screen
          name="space"
          options={isOffice ? { title: "Space", tabBarIcon: icon(SYMBOLS.space) } : HIDDEN}
        />
        <Tabs.Screen
          name="payments"
          options={isOffice ? HIDDEN : { title: "Payments", tabBarIcon: icon(SYMBOLS.payments) }}
        />
        <Tabs.Screen
          name="profile"
          options={{ title: "Profile", tabBarIcon: icon(SYMBOLS.profile) }}
        />
        <Tabs.Screen name="onboarding" options={HIDDEN} />
        <Tabs.Screen name="membership-pause" options={HIDDEN} />
        <Tabs.Screen name="membership-change" options={HIDDEN} />
        <Tabs.Screen name="renew" options={HIDDEN} />
        <Tabs.Screen name="upload-receipt" options={HIDDEN} />
      </Tabs>
    </RequireAuth>
  );
}
