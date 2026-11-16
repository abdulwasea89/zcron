import React, { useState } from "react";
import { Pressable, TextInput, View } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Dialog } from "heroui-native";

import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { DialogHeader } from "@/components/confirm-dialog";
import { Alert } from "@/components/ui/alert";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { fonts } from "@/lib/theme";
import { timeAgo } from "@/lib/format";
import type { HeadlineMetrics, MemberDirectoryItem } from "@/types/api";

const REASONS = ["Gym is full right now", "Couldn't verify details", "Duplicate request"];

/**
 * People asking to join (approved-enrollment mode). One list, one row per
 * person: approve in a tap, or reject with a reason the applicant sees.
 * Decisions apply instantly and sync in the background.
 */
export default function ApprovalsScreen() {
  const p = usePalette();
  const queue = useGet<MemberDirectoryItem[]>("/members/approval-queue", ["membership.changed"]);
  const headline = useGet<HeadlineMetrics>("/analytics/headline");
  const [error, setError] = useState<string | null>(null);
  const [rejecting, setRejecting] = useState<MemberDirectoryItem | null>(null);
  const [reason, setReason] = useState("");

  // Optimistic: the row leaves (and the home count drops) the moment you
  // decide; on failure the real queue comes back with the error.
  const decide = async (m: MemberDirectoryItem, approve: boolean, why?: string) => {
    setError(null);
    setRejecting(null);
    queue.mutate((list) => (list ?? []).filter((x) => x.member_id !== m.member_id));
    headline.mutate((h) => (h ? { ...h, pending_approvals: Math.max(0, h.pending_approvals - 1) } : h));
    try {
      await api.post(`/members/${m.member_id}/approval`, { approve, reason: why || null }, { idempotent: true });
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Could not update member.");
      queue.refetch();
      headline.refetch();
    }
  };

  const members = queue.data ?? [];
  const receipts = headline.data?.pending_receipts ?? 0;

  return (
    <AppScreen title="Approvals" onRefresh={() => { queue.refetch(); headline.refetch(); }}>
      {error ? <View className="mb-4"><Alert type="error" message={error} onDismiss={() => setError(null)} /></View> : null}

      {queue.loading && !queue.data ? (
        <DashboardSkeleton variant="list" />
      ) : queue.error ? (
        <DashboardError message={queue.error} onRetry={queue.refetch} />
      ) : members.length === 0 ? (
        <EmptyState
          title="All clear"
          message="No one is waiting to join."
          icon="checkmark.circle"
          action={receipts > 0 ? (
            <Pressable onPress={() => router.push("/receipts-review")} accessibilityRole="button" className="flex-row items-center gap-1.5 active:opacity-60">
              <Text type="body-sm" weight="semibold" className="text-accent">{receipts} receipt{receipts === 1 ? "" : "s"} to review</Text>
              <Ionicons name="arrow-forward" size={15} color={p.accent} />
            </Pressable>
          ) : undefined}
        />
      ) : (
        <>
          <Text type="body-xs" className="mb-3 ml-0.5 text-muted">{members.length} waiting to join</Text>
          <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>
            {members.map((m, i) => {
              const name = m.full_name || "Unnamed member";
              const initials = name.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
              return (
                <View key={m.member_id} className={`px-4 py-3.5 ${i > 0 ? "border-t border-border" : ""}`}>
                  <View className="flex-row items-center gap-3">
                    <View className="h-10 w-10 items-center justify-center rounded-full bg-surface-tertiary">
                      <Text style={{ fontFamily: fonts.semibold, fontSize: 14 }} className="text-foreground">{initials || "?"}</Text>
                    </View>
                    <View className="min-w-0 flex-1">
                      <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{name}</Text>
                      <Text type="body-xs" className="text-muted" numberOfLines={1}>{m.email}{m.phone ? ` · ${m.phone}` : ""}</Text>
                    </View>
                    <Text type="body-xs" className="text-muted">{timeAgo(m.created_at)}</Text>
                  </View>
                  <View className="mt-3 flex-row gap-2 pl-[52px]">
                    <Pressable onPress={() => decide(m, true)} accessibilityRole="button" accessibilityLabel={`Approve ${name}`} className="h-8 flex-row items-center gap-1 rounded-full px-3.5 active:opacity-80" style={{ backgroundColor: p.ink }}>
                      <Ionicons name="checkmark" size={14} color={p.inkForeground} />
                      <Text type="body-xs" weight="semibold" style={{ color: p.inkForeground }}>Approve</Text>
                    </Pressable>
                    <Pressable onPress={() => { setReason(""); setRejecting(m); }} accessibilityRole="button" accessibilityLabel={`Reject ${name}`} className="h-8 justify-center rounded-full bg-surface-secondary px-3.5 active:opacity-70">
                      <Text type="body-xs" weight="semibold" className="text-foreground">Reject</Text>
                    </Pressable>
                  </View>
                </View>
              );
            })}
          </View>
        </>
      )}

      <Dialog isOpen={rejecting !== null} onOpenChange={(o) => { if (!o) setRejecting(null); }}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="mx-4 rounded-3xl bg-surface p-5">
            <DialogHeader title={`Reject ${rejecting?.full_name || "this request"}?`} description="They'll see the reason you give." onClose={() => setRejecting(null)} />
            <View className="mb-3 flex-row flex-wrap gap-2">
              {REASONS.map((r) => (
                <Pressable key={r} onPress={() => setReason(r)} accessibilityRole="button" accessibilityState={{ selected: reason === r }} className="h-8 justify-center rounded-full px-3 active:opacity-70" style={{ backgroundColor: reason === r ? p.ink : p.surfaceSecondary }}>
                  <Text type="body-xs" weight="medium" style={{ color: reason === r ? p.inkForeground : p.foreground }}>{r}</Text>
                </Pressable>
              ))}
            </View>
            <TextInput
              value={reason}
              onChangeText={setReason}
              placeholder="Or write a reason (optional)"
              placeholderTextColor={p.placeholder}
              accessibilityLabel="Reason"
              style={{ fontFamily: fonts.regular, fontSize: 14, color: p.foreground, borderWidth: 1, borderColor: p.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 10 }}
            />
            <View className="mt-4 flex-row gap-2">
              <Button size="sm" variant="secondary" className="flex-1" onPress={() => setRejecting(null)}>Cancel</Button>
              <Button size="sm" variant="danger" className="flex-1" onPress={() => rejecting && decide(rejecting, false, reason.trim())}>Reject</Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </AppScreen>
  );
}
