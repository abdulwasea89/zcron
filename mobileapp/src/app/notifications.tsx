import React, { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";

import { Text } from "@/components/ui/text";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { FloatingSheet } from "@/components/floating-sheet";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api } from "@/lib/api";
import { space } from "@/lib/theme";
import { timeAgo } from "@/lib/format";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import { useNotificationStore } from "@/stores/notification-store";
import type { NotificationOut } from "@/types/api";

type IconName = keyof typeof Ionicons.glyphMap;

/** Glyph + short label per backend notification kind (core/constants.py NotificationKind). */
const KINDS: Record<string, { icon: IconName; label: string }> = {
  approval: { icon: "person-add-outline", label: "Join request" },
  receipt: { icon: "receipt-outline", label: "Receipt" },
  receipt_review: { icon: "receipt-outline", label: "Receipt to review" },
  payment: { icon: "card-outline", label: "Payment" },
  task: { icon: "checkbox-outline", label: "Task" },
  membership: { icon: "barbell-outline", label: "Membership" },
  cash: { icon: "cash-outline", label: "Cash" },
  onboarding: { icon: "sparkles-outline", label: "New member" },
  celebration: { icon: "gift-outline", label: "Celebration" },
  win_back: { icon: "heart-outline", label: "Win-back" },
  nps: { icon: "chatbubble-ellipses-outline", label: "Feedback" },
  challenge: { icon: "trophy-outline", label: "Challenge" },
  streak: { icon: "flame-outline", label: "Streak" },
  campaign: { icon: "megaphone-outline", label: "Announcement" },
  system: { icon: "notifications-outline", label: "Update" },
};
const kindOf = (n: NotificationOut) => KINDS[n.category] ?? KINDS.system;

/**
 * Where a notification leads, for the person reading it — only to screens
 * that role can open. `null` means it's informational: tapping shows the
 * full message instead.
 */
function routeFor(n: NotificationOut, role: UserRole): Href | null {
  const data = (n.data ?? {}) as Record<string, unknown>;
  const memberId = typeof data.member_id === "string" ? data.member_id : null;
  const admin = role === "owner" || role === "manager";
  const staff = role === "trainer" || role === "front_desk";

  if (role === "member") {
    if (["receipt", "payment", "membership"].includes(n.category)) return "/payments";
    if (typeof data.class_session_id === "string" || ["streak", "challenge"].includes(n.category)) return "/classes";
    return null;
  }
  if (admin) {
    switch (n.category) {
      case "approval": return "/approvals";
      case "receipt":
      case "receipt_review": return "/receipts-review";
      case "payment":
      case "cash": return "/gym-settings/revenue";
      case "task": return "/tasks";
    }
  }
  if (staff) {
    switch (n.category) {
      case "receipt":
      case "receipt_review": return "/receipts";
      case "cash": return "/cash-log";
    }
  }
  return memberId ? (`/members/${memberId}` as Href) : null;
}

/**
 * Notifications, compact: one tight row each, unread first. Tapping marks it
 * read and goes straight to the screen it's about; messages with nowhere to
 * go open in full. The ✓ marks everything read.
 */
export default function NotificationsScreen() {
  const p = usePalette();
  const notifications = useGet<NotificationOut[]>("/notifications", ["notification.created"]);
  const role = useAuthStore((s) => s.user?.role ?? "member");
  const decrement = useNotificationStore((s) => s.decrement);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);
  const [reading, setReading] = useState<NotificationOut | null>(null);

  const list = notifications.data ?? [];
  const unreadCount = list.filter((n) => !n.read).length;

  const syncCount = useCallback(() => {
    api.get<{ count: number }>("/notifications/unread-count").then((r) => setUnreadCount(r.count), () => undefined);
  }, [setUnreadCount]);

  const markRead = (n: NotificationOut) => {
    if (n.read) return;
    decrement();
    notifications.mutate((l) => (l ?? []).map((x) => (x.id === n.id ? { ...x, read: true } : x)));
    api.post(`/notifications/${n.id}/read`).catch(syncCount);
  };

  const open = (n: NotificationOut) => {
    markRead(n);
    const href = routeFor(n, role);
    if (href) router.push(href);
    else setReading(n);
  };

  const markAllRead = () => {
    setUnreadCount(0);
    notifications.mutate((l) => (l ?? []).map((x) => ({ ...x, read: true })));
    api.post("/notifications/read-all").catch(() => { notifications.refetch(); syncCount(); });
  };

  const groups = [
    { key: "new", label: "New", items: list.filter((n) => !n.read) },
    { key: "earlier", label: "Earlier", items: list.filter((n) => n.read) },
  ].filter((g) => g.items.length > 0);

  return (
    <AppScreen
      title="Notifications"
      showBackButton
      showNotifications={false}
      onRefresh={() => { notifications.refetch(); syncCount(); }}
      headerRight={unreadCount > 0 ? (
        <Pressable onPress={markAllRead} accessibilityRole="button" accessibilityLabel="Mark all as read" hitSlop={8} className="h-9 flex-row items-center gap-1 px-1 active:opacity-50">
          <Ionicons name="checkmark-done" size={18} color={p.foreground} />
          <Text type="body-xs" weight="semibold" className="text-foreground">Read all</Text>
        </Pressable>
      ) : undefined}
    >
      {notifications.loading && !notifications.data ? (
        <DashboardSkeleton variant="list" />
      ) : notifications.error ? (
        <DashboardError message={notifications.error} onRetry={notifications.refetch} />
      ) : list.length === 0 ? (
        <EmptyState icon="bell" title="No notifications" message="Payments, receipts and tasks will show up here." />
      ) : (
        <View style={{ marginHorizontal: -space.gutter }}>
          {groups.map((group) => (
            <View key={group.key} className="mb-4">
              <Text accessibilityRole="header" type="body-xs" weight="semibold" className="mb-1 text-muted" style={{ paddingHorizontal: space.gutter }}>
                {group.label}{group.key === "new" ? ` · ${group.items.length}` : ""}
              </Text>
              {group.items.map((n) => {
                const kind = kindOf(n);
                const unread = !n.read;
                const goes = routeFor(n, role) !== null;
                return (
                  <Pressable
                    key={n.id}
                    onPress={() => open(n)}
                    className="flex-row items-start gap-3 py-2.5 active:bg-surface-secondary"
                    style={{ paddingHorizontal: space.gutter }}
                    accessibilityRole="button"
                    accessibilityLabel={`${unread ? "Unread. " : ""}${n.title}. ${n.body}. ${timeAgo(n.created_at)}`}
                    accessibilityHint={goes ? "Opens the related screen" : "Shows the full message"}
                  >
                    <View className="mt-0.5 h-8 w-8 items-center justify-center rounded-full bg-surface-secondary">
                      <Ionicons name={kind.icon} size={15} color={p.foreground} />
                    </View>
                    <View className="min-w-0 flex-1">
                      <View className="flex-row items-center gap-2">
                        <Text type="body-sm" weight={unread ? "semibold" : "medium"} className="flex-1 text-foreground" numberOfLines={1}>{n.title}</Text>
                        <Text type="body-xs" className="text-muted">{timeAgo(n.created_at)}</Text>
                      </View>
                      <Text type="body-xs" className="mt-0.5 text-muted" numberOfLines={2}>{n.body}</Text>
                    </View>
                    <View className="mt-1 w-2 items-center">
                      {unread ? <View className="h-2 w-2 rounded-full bg-accent" /> : null}
                    </View>
                  </Pressable>
                );
              })}
            </View>
          ))}
        </View>
      )}

      <FloatingSheet open={reading !== null} onClose={() => setReading(null)} label="Notification">
        {reading ? (
          <View>
            <View className="mb-3 flex-row items-center gap-2.5">
              <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary">
                <Ionicons name={kindOf(reading).icon} size={17} color={p.foreground} />
              </View>
              <Text type="body-xs" className="text-muted">{kindOf(reading).label} · {timeAgo(reading.created_at)}</Text>
            </View>
            <Text type="body" weight="semibold" className="text-foreground">{reading.title}</Text>
            <Text type="body-sm" className="mt-1.5 text-foreground" style={{ lineHeight: 20 }}>{reading.body}</Text>
            <Pressable onPress={() => setReading(null)} accessibilityRole="button" className="mt-5 h-11 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
              <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Done</Text>
            </Pressable>
          </View>
        ) : null}
      </FloatingSheet>
    </AppScreen>
  );
}
