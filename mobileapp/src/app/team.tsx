import React, { useState } from "react";
import { Pressable, Share, TextInput, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";

import { AppScreen } from "@/components/app-screen";
import { DashboardSkeleton } from "@/components/dashboard-skeleton";
import { DashboardError } from "@/components/dashboard-states";
import { EmptyState } from "@/components/empty-state";
import { FloatingSheet } from "@/components/floating-sheet";
import { Text } from "@/components/ui/text";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { api, ApiError } from "@/lib/api";
import { fonts } from "@/lib/theme";
import { useOrgStore } from "@/stores/org-store";

interface Invite { id: string; code: string; role: string; email: string | null; used: boolean }
type StaffRole = "manager" | "trainer" | "front_desk";

const ROLES: { value: StaffRole; label: string; hint: string }[] = [
  { value: "trainer", label: "Trainer", hint: "Classes, check-ins, their own pay" },
  { value: "front_desk", label: "Front desk", hint: "Check-ins, cash, members, receipts" },
  { value: "manager", label: "Manager", hint: "Runs the gym day to day" },
];
const ROLE_LABEL: Record<string, string> = { manager: "Manager", trainer: "Trainer", front_desk: "Front desk" };

/**
 * Team invites (owner and manager): invite someone as a manager, trainer or
 * front desk by email, share their single-use code, and revoke unused ones.
 * They accept it in the app under "I have a code" (or the gym switcher).
 */
export default function TeamScreen() {
  const p = usePalette();
  const gym = useOrgStore((s) => s.activeOrg);
  const invites = useGet<Invite[]>("/staff/invites");
  const [open, setOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [role, setRole] = useState<StaffRole>("trainer");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [created, setCreated] = useState<Invite | null>(null);
  const [copied, setCopied] = useState<string | null>(null);

  const share = (inv: Invite) =>
    Share.share({
      message: `You're invited to join ${gym?.name ?? "our gym"} on Zcron as ${ROLE_LABEL[inv.role] ?? inv.role}. Open the Zcron app → Sign up → "I have a code", and enter this code: ${inv.code}`,
    });
  const copy = async (inv: Invite) => {
    await Clipboard.setStringAsync(inv.code);
    setCopied(inv.id);
    setTimeout(() => setCopied(null), 1500);
  };

  const create = async () => {
    const value = email.trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value)) return setError("Enter their email address.");
    setBusy(true);
    setError(null);
    try {
      const inv = await api.post<Invite>("/staff/invites", { email: value, role }, { idempotent: true });
      invites.mutate((l) => [inv, ...(l ?? [])]);
      setCreated(inv);
      setEmail("");
    } catch (e) {
      setError(e instanceof ApiError ? e.message : "Couldn't create the invite.");
    } finally {
      setBusy(false);
    }
  };

  const revoke = async (inv: Invite) => {
    invites.mutate((l) => (l ?? []).filter((x) => x.id !== inv.id));
    try {
      await api.del(`/staff/invites/${inv.id}`);
    } catch {
      invites.refetch();
    }
  };

  const list = invites.data ?? [];
  const pending = list.filter((i) => !i.used);
  const accepted = list.filter((i) => i.used);

  const row = (inv: Invite, i: number) => (
    <View key={inv.id} className={`flex-row items-center gap-3 px-4 py-3 ${i > 0 ? "border-t border-border" : ""}`}>
      <View className="min-w-0 flex-1">
        <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{inv.email ?? "No email"}</Text>
        <Text type="body-xs" className="text-muted">{ROLE_LABEL[inv.role] ?? inv.role}{inv.used ? " · joined" : ` · code ${inv.code}`}</Text>
      </View>
      {!inv.used ? (
        <View className="flex-row items-center gap-1">
          <Pressable onPress={() => copy(inv)} accessibilityRole="button" accessibilityLabel="Copy code" hitSlop={6} className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-secondary">
            <Ionicons name={copied === inv.id ? "checkmark" : "copy-outline"} size={17} color={p.foreground} />
          </Pressable>
          <Pressable onPress={() => share(inv)} accessibilityRole="button" accessibilityLabel="Share invite" hitSlop={6} className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-secondary">
            <Ionicons name="share-outline" size={17} color={p.foreground} />
          </Pressable>
          <Pressable onPress={() => revoke(inv)} accessibilityRole="button" accessibilityLabel="Revoke invite" hitSlop={6} className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-secondary">
            <Ionicons name="close" size={18} color={p.danger} />
          </Pressable>
        </View>
      ) : <Ionicons name="checkmark-circle" size={18} color={p.success} />}
    </View>
  );

  return (
    <AppScreen title="Team invites" showBackButton onRefresh={invites.refetch}>
      <Pressable onPress={() => { setCreated(null); setError(null); setOpen(true); }} accessibilityRole="button" className="mb-5 h-11 flex-row items-center justify-center gap-1.5 rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
        <Ionicons name="person-add-outline" size={16} color={p.inkForeground} />
        <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Invite someone</Text>
      </Pressable>

      {invites.loading && !invites.data ? (
        <DashboardSkeleton variant="list" />
      ) : invites.forbidden ? (
        <EmptyState icon="lock" title="No access" message="Only owners and managers can invite staff." />
      ) : invites.error ? (
        <DashboardError message={invites.error} onRetry={invites.refetch} />
      ) : list.length === 0 ? (
        <EmptyState icon="person.2" title="No invites yet" message="Invite a manager, trainer or front desk. They join with the code you share." />
      ) : (
        <>
          {pending.length ? (
            <>
              <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Waiting to join · {pending.length}</Text>
              <View className="mb-6 overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>{pending.map(row)}</View>
            </>
          ) : null}
          {accepted.length ? (
            <>
              <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Joined</Text>
              <View className="overflow-hidden rounded-2xl bg-surface" style={{ borderWidth: 1, borderColor: p.border }}>{accepted.map(row)}</View>
            </>
          ) : null}
        </>
      )}

      <FloatingSheet open={open} onClose={() => setOpen(false)} label="Invite someone">
        {created ? (
          <View>
            <Text type="body" weight="semibold" className="text-foreground">Invite ready</Text>
            <Text type="body-xs" className="mb-3 mt-1 text-muted">Send this to {created.email}. They open the app, tap Sign up → “I have a code”, and enter the code. It works once and expires in 14 days.</Text>
            <View className="mb-4 items-center rounded-xl py-4" style={{ borderWidth: 1, borderStyle: "dashed", borderColor: p.separator }}>
              <Text type="body-xs" className="text-muted">{ROLE_LABEL[created.role]} invite code</Text>
              <Text selectable style={{ fontFamily: fonts.bold, fontSize: 22, letterSpacing: 2 }} className="text-foreground">{created.code}</Text>
            </View>
            <View className="flex-row gap-2">
              <Pressable onPress={() => copy(created)} accessibilityRole="button" className="h-11 flex-1 items-center justify-center rounded-full bg-surface-secondary active:opacity-70">
                <Text type="body-sm" weight="semibold" className="text-foreground">{copied === created.id ? "Copied" : "Copy code"}</Text>
              </Pressable>
              <Pressable onPress={() => share(created)} accessibilityRole="button" className="h-11 flex-1 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
                <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Share</Text>
              </Pressable>
            </View>
          </View>
        ) : (
          <View>
            <Text type="body" weight="semibold" className="text-foreground">Invite someone</Text>
            <Text type="body-xs" className="mb-3 mt-1 text-muted">The invite only works for this email address.</Text>
            <TextInput
              value={email}
              onChangeText={setEmail}
              placeholder="their@email.com"
              placeholderTextColor={p.placeholder}
              autoCapitalize="none"
              autoComplete="email"
              keyboardType="email-address"
              accessibilityLabel="Email"
              style={{ fontFamily: fonts.regular, fontSize: 15, color: p.foreground, borderWidth: 1, borderColor: p.border, borderRadius: 12, paddingHorizontal: 12, paddingVertical: 11 }}
            />
            <Text type="body-xs" weight="semibold" className="mb-2 mt-4 text-muted">ROLE</Text>
            <View className="overflow-hidden rounded-xl" style={{ borderWidth: 1, borderColor: p.border }}>
              {ROLES.map((r, i) => (
                <Pressable key={r.value} onPress={() => setRole(r.value)} accessibilityRole="radio" accessibilityState={{ selected: role === r.value }} className={`flex-row items-center gap-3 px-3.5 py-3 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}>
                  <View className="flex-1">
                    <Text type="body-sm" weight="medium" className="text-foreground">{r.label}</Text>
                    <Text type="body-xs" className="text-muted">{r.hint}</Text>
                  </View>
                  <Ionicons name={role === r.value ? "radio-button-on" : "radio-button-off"} size={20} color={role === r.value ? p.foreground : p.separator} />
                </Pressable>
              ))}
            </View>
            {error ? <Text type="body-xs" className="mt-2 text-danger">{error}</Text> : null}
            <Pressable onPress={create} disabled={busy} accessibilityRole="button" className="mt-4 h-11 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink, opacity: busy ? 0.6 : 1 }}>
              <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>{busy ? "Creating…" : "Create invite"}</Text>
            </Pressable>
          </View>
        )}
      </FloatingSheet>
    </AppScreen>
  );
}
