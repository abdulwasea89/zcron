import React from "react";
import { Pressable, ScrollView, View } from "react-native";
import Animated, { FadeIn, FadeInDown, FadeInUp, useReducedMotion } from "react-native-reanimated";
import { router, type Href } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useAssistantStore } from "@/stores/assistant-store";
import { useOrgStore } from "@/stores/org-store";
import { useGymSwitcherUi } from "@/components/gym-switcher";

import { Text } from "@/components/ui/text";
import { usePalette } from "@/hooks/use-palette";
import { fonts, space } from "@/lib/theme";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import { useNotificationStore } from "@/stores/notification-store";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
interface Item { icon: IconName; label: string; href: Href; badge?: number }
interface Section { title?: string; items: Item[] }

function sectionsFor(role: UserRole | undefined, unread: number): Section[] {
  const notifications: Item = { icon: "notifications-outline", label: "Notifications", href: "/notifications", badge: unread };
  if (role === "owner" || role === "manager") {
    return [
      { items: [
        { icon: "home-outline", label: "Home", href: "/(admin)/dashboard" },
        { icon: "checkmark-done-outline", label: "Approvals", href: "/approvals" },
        { icon: "receipt-outline", label: "Receipts", href: "/receipts-review" },
        { icon: "people-outline", label: "Members", href: "/members" },
        { icon: "scan-outline", label: "Check in", href: "/check-in" },
        { icon: "checkbox-outline", label: "Tasks", href: "/tasks" },
        { icon: "storefront-outline", label: "Gym status", href: "/gym-status" },
        notifications,
      ] },
      { title: "Grow", items: [
        { icon: "megaphone-outline", label: "Announcement", href: "/announce" },
        { icon: "person-add-outline", label: "Team invites", href: "/team" as Href },
        { icon: "stats-chart-outline", label: "Revenue", href: "/gym-settings/revenue" },
        { icon: "sparkles-outline", label: "Ask Acron AI", href: "/assistant" },
        ...(role === "owner" ? [{ icon: "business-outline" as IconName, label: "Gym settings", href: "/gym-settings" as Href }] : []),
      ] },
    ];
  }
  if (role === "front_desk") {
    return [{ items: [
      { icon: "home-outline", label: "Home", href: "/(staff)/dashboard" },
      { icon: "scan-outline", label: "Check in", href: "/check-in" },
      { icon: "people-outline", label: "Members", href: "/members" },
      { icon: "cash-outline", label: "Cash", href: "/cash-log" },
      { icon: "receipt-outline", label: "Receipts", href: "/receipts" },
      { icon: "time-outline", label: "Shift", href: "/shift" },
      { icon: "wallet-outline", label: "My pay", href: "/pay" },
      notifications,
    ] }];
  }
  if (role === "trainer") {
    return [{ items: [
      { icon: "home-outline", label: "Home", href: "/(staff)/dashboard" },
      { icon: "time-outline", label: "Shift", href: "/shift" },
      { icon: "wallet-outline", label: "Pay & advances", href: "/pay" },
      notifications,
    ] }];
  }
  return [
    { items: [
      { icon: "home-outline", label: "Home", href: "/(member)/dashboard" },
      { icon: "barbell-outline", label: "Classes", href: "/classes" },
      { icon: "card-outline", label: "Payments", href: "/payments" },
      { icon: "qr-code-outline", label: "My pass", href: "/pass" },
      notifications,
    ] },
    { title: "Membership", items: [
      { icon: "refresh-outline", label: "Renew", href: "/renew" },
      { icon: "cloud-upload-outline", label: "Upload a receipt", href: "/upload-receipt" },
      { icon: "swap-horizontal-outline", label: "Change plan", href: "/membership-change" },
      { icon: "pause-circle-outline", label: "Pause membership", href: "/membership-pause" },
      { icon: "flag-outline", label: "Your first 90 days", href: "/onboarding" },
    ] },
  ];
}

/**
 * Everything your role can open, as one full-screen list (after Shopify's
 * menu): icons and sections, only screens that exist in the app. The bottom
 * bar holds Settings, the role's most-used action, and Close.
 */
export default function MoreScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const role = useAuthStore((s) => s.user?.role);
  const gym = useOrgStore((s) => s.activeOrg);
  const unread = useNotificationStore((s) => s.unreadCount);
  const sections = sectionsFor(role, unread);
  const reduce = useReducedMotion();
  // Rows drift in one after another; reduced motion shows them at once.
  const rowIn = (i: number) => (reduce ? undefined : FadeInDown.delay(40 + i * 22).duration(260));
  let rowIndex = 0;

  const primary =
    role === "member" ? { icon: "qr-code-outline" as IconName, label: "My pass", href: "/pass" as Href }
      : role === "trainer" ? { icon: "wallet-outline" as IconName, label: "My pay", href: "/pay" as Href }
        : { icon: "scan-outline" as IconName, label: "Check in", href: "/check-in" as Href };

  const go = (href: Href) => {
    router.back();
    if (href === "/assistant") {
      useAssistantStore.getState().openSheet();
      return;
    }
    // Navigate after the menu starts closing, so the destination isn't stacked on top of it.
    setTimeout(() => router.navigate(href), 0);
  };

  return (
    <Animated.View entering={reduce ? undefined : FadeIn.duration(200)} className="flex-1 bg-background">
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 12, paddingHorizontal: space.gutter - 6, paddingBottom: insets.bottom + 110 }} showsVerticalScrollIndicator={false}>
        {/* Current gym — tap to switch, join another or create one */}
        <Animated.View entering={reduce ? undefined : FadeIn.duration(200)}>
          <Pressable
            onPress={() => { router.back(); setTimeout(() => useGymSwitcherUi.getState().show(), 120); }}
            accessibilityRole="button"
            accessibilityLabel={`${gym?.name ?? "Your gym"}. Switch gym`}
            className="mb-4 flex-row items-center gap-3 rounded-2xl px-3.5 py-2.5 active:bg-surface-secondary"
          >
            <View className="h-10 w-10 items-center justify-center rounded-xl" style={{ backgroundColor: p.ink }}>
              <Text weight="bold" style={{ color: p.inkForeground, fontSize: 16 }}>{(gym?.name ?? "G").charAt(0).toUpperCase()}</Text>
            </View>
            <View className="min-w-0 flex-1">
              <Text type="body" weight="semibold" className="text-foreground" numberOfLines={1}>{gym?.name ?? "Your gym"}</Text>
              <Text type="body-xs" className="text-muted">Switch gym</Text>
            </View>
            <Ionicons name="chevron-down" size={18} color={p.muted} />
          </Pressable>
        </Animated.View>
        {sections.map((section, si) => (
          <View key={si} className={si > 0 ? "mt-5" : ""}>
            {section.title ? (
              <Text type="body-sm" weight="semibold" className="mb-1 px-3.5 text-muted">{section.title}</Text>
            ) : null}
            {section.items.map((item) => (
              <Animated.View key={item.label} entering={rowIn(rowIndex++)}>
              <Pressable
                key={item.label}
                onPress={() => go(item.href)}
                accessibilityRole="button"
                accessibilityLabel={item.badge ? `${item.label}, ${item.badge} unread` : item.label}
                className="flex-row items-center gap-4 rounded-2xl px-3.5 active:bg-surface-secondary"
                style={{ minHeight: 50 }}
              >
                <Ionicons name={item.icon} size={21} color={p.foreground} />
                <Text maxFontSizeMultiplier={1.2} className="flex-1 text-foreground" style={{ fontFamily: fonts.medium, fontSize: 16 }}>{item.label}</Text>
                {item.badge ? (
                  <View className="min-w-[20px] items-center rounded-full bg-danger px-1.5 py-0.5">
                    <Text type="body-xs" weight="bold" className="text-danger-foreground">{item.badge > 99 ? "99+" : item.badge}</Text>
                  </View>
                ) : null}
              </Pressable>
              </Animated.View>
            ))}
          </View>
        ))}
      </ScrollView>

      {/* Bottom bar: Settings · primary action · Close */}
      <Animated.View entering={reduce ? undefined : FadeInUp.delay(80).duration(280)} pointerEvents="box-none" className="absolute left-0 right-0 flex-row items-center justify-center gap-3" style={{ bottom: insets.bottom + 12 }}>
        <Pressable onPress={() => go("/settings")} accessibilityRole="button" accessibilityLabel="Settings" className="h-[52px] w-[52px] items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.surface, borderWidth: 1, borderColor: p.border }}>
          <Ionicons name="settings-outline" size={21} color={p.foreground} />
        </Pressable>
        <Pressable onPress={() => go(primary.href)} accessibilityRole="button" className="h-[52px] flex-row items-center gap-2.5 rounded-full px-6 active:opacity-85" style={{ backgroundColor: p.ink }}>
          <Ionicons name={primary.icon} size={19} color={p.inkForeground} />
          <Text type="body" weight="semibold" style={{ color: p.inkForeground }}>{primary.label}</Text>
        </Pressable>
        <Pressable onPress={() => router.back()} accessibilityRole="button" accessibilityLabel="Close menu" className="h-[52px] w-[52px] items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.surface, borderWidth: 1, borderColor: p.border }}>
          <Ionicons name="close" size={22} color={p.foreground} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}
