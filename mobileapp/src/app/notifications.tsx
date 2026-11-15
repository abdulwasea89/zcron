import React, { useCallback, useState } from "react";
import { Pressable, View } from "react-native";
import { Text } from "@/components/ui/text";
import { router } from "expo-router";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { Icon, type IconName } from "@/components/icon";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { useGet } from "@/hooks/use-api";
import { ToneIcon } from "@/components/surface";
import { space, type Tone } from "@/lib/theme";
import { api } from "@/lib/api";
import { timeAgo } from "@/lib/format";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import { useNotificationStore } from "@/stores/notification-store";
import type { NotificationCategory, NotificationOut } from "@/types/api";

/** Category glyph + semantic tone. Tone follows meaning (money = success, review = warning), not decoration. */
const CATEGORY_META: Record<NotificationCategory, { icon: IconName; android: string; label: string; tone: Tone }> = {
  approval: { icon: "person.crop.circle.badge.questionmark", android: "query_stats", label: "Approval", tone: "warning" },
  receipt: { icon: "doc.text", android: "receipt_long", label: "Receipt", tone: "info" },
  receipt_review: { icon: "doc.text.magnifyingglass", android: "receipt_long", label: "Receipt review", tone: "warning" },
  payment: { icon: "banknote", android: "payments", label: "Payment", tone: "success" },
  task: { icon: "checklist", android: "task_alt", label: "Task", tone: "neutral" },
  membership: { icon: "figure.strengthtraining.traditional", android: "fitness_center", label: "Membership", tone: "accent" },
  cash: { icon: "dollarsign.circle", android: "payments", label: "Cash", tone: "success" },
  system: { icon: "bell", android: "bell", label: "System", tone: "neutral" },
};

/** Route to deep-link from an alert, per recipient role. */
function deepLinkFor(category: NotificationCategory, role: UserRole): string | null {
  if (category === "receipt" || category === "payment" || category === "membership") {
    return role === "member" ? "/payments" : "/receipts";
  }
  if (category === "receipt_review" || category === "approval" || category === "cash") {
    return role === "member" ? null : "/approvals";
  }
  if (category === "task") return role === "member" ? null : "/tasks";
  return null;
}

export default function Screen_notifications() {
  const notifications = useGet<NotificationOut[]>("/notifications", ["notification.created"]);
  const role = useAuthStore((s) => s.user?.role ?? "member");
  const decrement = useNotificationStore((s) => s.decrement);
  const setUnreadCount = useNotificationStore((s) => s.setUnreadCount);

  const [selected, setSelected] = useState<NotificationOut | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);

  const list = notifications.data ?? [];
  const unreadCount = list.filter((n) => !n.read).length;

  const refresh = useCallback(() => {
    notifications.refetch();
    api.get<{ count: number }>("/notifications/unread-count").then(
      (r) => setUnreadCount(r.count),
      () => undefined,
    );
  }, [notifications, setUnreadCount]);

  const openDetail = async (n: NotificationOut) => {
    setSelected(n);
    if (n.read) return;
    // Optimistically mark read so the badge drops immediately.
    decrement();
    setBusyId(n.id);
    try {
      await api.post(`/notifications/${n.id}/read`);
      notifications.refetch();
    } catch {
      // Reconcile from the server rather than roll back the badge guess.
      api.get<{ count: number }>("/notifications/unread-count").then(
        (r) => setUnreadCount(r.count),
        () => undefined,
      );
    } finally {
      setBusyId(null);
    }
  };

  const markAllRead = async () => {
    try {
      await api.post("/notifications/read-all");
      setUnreadCount(0);
      notifications.refetch();
    } catch {
      /* non-fatal */
    }
  };

  return (
    <AppScreen
      title="Notifications"
      subtitle={unreadCount > 0 ? `${unreadCount} unread` : "You’re all caught up"}
      showBackButton
      showNotifications={false}
      headerRight={unreadCount > 0 ? (
        <Pressable onPress={markAllRead} accessibilityRole="button" accessibilityLabel="Mark all notifications read" className="h-11 w-11 items-center justify-center rounded-full bg-surface shadow-surface active:opacity-60">
          <Icon name="checkmark" android="check" size={18} weight="semibold" className="text-foreground" />
        </Pressable>
      ) : undefined}
    >

      {notifications.loading && !notifications.data ? (
        <DashboardSkeleton />
      ) : notifications.error ? (
        <DashboardError message={notifications.error} onRetry={refresh} />
      ) : list.length === 0 ? (
        <EmptyState
          tone="accent"
          showIcon={false}
          title="No notifications yet"
          message="Payment updates, receipt verdicts and task assignments will land here."
        />
      ) : (
        // Full-bleed list: rows run edge to edge, separated by hairlines,
        // split into "New" and "Earlier" so unread items are found first.
        <View style={{ marginHorizontal: -space.gutter }}>
          {[
            { key: "new", label: "New", items: list.filter((n) => !n.read) },
            { key: "earlier", label: "Earlier", items: list.filter((n) => n.read) },
          ].filter((g) => g.items.length > 0).map((group) => (
            <View key={group.key} className="mb-5">
              <Text accessibilityRole="header" type="body-sm" weight="semibold" className="mb-1 text-muted" style={{ paddingHorizontal: space.gutter }}>
                {group.label}
              </Text>
              <View className="border-t border-border">
                {group.items.map((n) => {
                  const meta = CATEGORY_META[n.category] ?? CATEGORY_META.system;
                  const unread = !n.read;
                  return (
                    <Pressable
                      key={n.id}
                      onPress={() => openDetail(n)}
                      className="border-b border-border active:bg-surface-secondary"
                      accessibilityRole="button"
                      accessibilityLabel={`${unread ? "Unread. " : ""}${meta.label}: ${n.title}. ${n.body}. ${timeAgo(n.created_at)}`}
                      accessibilityHint="Opens the full notification"
                    >
                      <View className="flex-row items-start gap-3.5 py-4" style={{ paddingHorizontal: space.gutter }}>
                        <ToneIcon icon={meta.icon} android={meta.android} tone={unread ? meta.tone : "neutral"} size={42} />
                        <View className="min-w-0 flex-1">
                          <View className="flex-row items-baseline gap-2">
                            <Text type="body" weight={unread ? "semibold" : "medium"} className="flex-1 text-foreground" numberOfLines={1}>
                              {n.title}
                            </Text>
                            <Text type="body-xs" className={unread ? "text-accent" : "text-muted"}>
                              {timeAgo(n.created_at)}
                            </Text>
                          </View>
                          <Text type="body-sm" className="mt-0.5 text-muted" numberOfLines={2}>
                            {n.body}
                          </Text>
                          <View className="mt-2 flex-row items-center gap-2">
                            <Text type="body-xs" weight="medium" className="text-muted">{meta.label}</Text>
                            {busyId === n.id ? <Icon name="hourglass" android="schedule" size={12} className="text-muted" /> : null}
                          </View>
                        </View>
                        {unread ? <View className="mt-2 h-2.5 w-2.5 rounded-full bg-accent" accessibilityElementsHidden importantForAccessibility="no" /> : null}
                      </View>
                    </Pressable>
                  );
                })}
              </View>
            </View>
          ))}
        </View>
      )}

      <Sheet isOpen={selected !== null} onOpenChange={(o) => { if (!o) setSelected(null); }}>
        {selected ? (
          <>
            <View className="items-start">
              <View className="mb-3">
                <ToneIcon
                  icon={(CATEGORY_META[selected.category] ?? CATEGORY_META.system).icon}
                  android={(CATEGORY_META[selected.category] ?? CATEGORY_META.system).android}
                  tone={(CATEGORY_META[selected.category] ?? CATEGORY_META.system).tone}
                  size={48}
                />
              </View>
              <Text type="body-xs" className="mb-1 text-muted">
                {(CATEGORY_META[selected.category] ?? CATEGORY_META.system).label} · {timeAgo(selected.created_at)}
              </Text>
              <SheetTitle>{selected.title}</SheetTitle>
            </View>
            <Text type="body" className="text-foreground leading-relaxed">
              {selected.body}
            </Text>

            {deepLinkFor(selected.category, role) ? (
              <Button
                onPress={() => {
                  const href = deepLinkFor(selected.category, role);
                  setSelected(null);
                  if (href) router.push(href as never);
                }}
              >
                View details
              </Button>
            ) : null}
            <Button variant="ghost" onPress={() => setSelected(null)}>
              Close
            </Button>
          </>
        ) : null}
      </Sheet>
    </AppScreen>
  );
}

