import React, { useEffect, useState } from "react";
import { create } from "zustand";
import { ActivityIndicator, Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { router, type Href } from "expo-router";

import { Text } from "@/components/ui/text";
import { FloatingSheet } from "@/components/floating-sheet";
import { usePalette } from "@/hooks/use-palette";
import { useDisplayName } from "@/hooks/use-display-name";
import { api, ApiError, BASE_URL, PREFIX } from "@/lib/api";
import { routeForRole } from "@/components/auth-guard";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import { toOrgSummary, useOrgStore } from "@/stores/org-store";
import { useRegisterStore } from "@/stores/register-store";
import type { LoginResponse, MeResponse, OrgSummaryResponse } from "@/types/api";

const ROLE: Record<string, string> = { owner: "Owner", manager: "Manager", trainer: "Trainer", front_desk: "Front desk", member: "Member" };

/**
 * Switch to another gym on the same account. The switch completes fully —
 * new session for the target gym, your role there — before anything changes
 * on screen; a failure leaves you where you were.
 */
export function useSwitchGym() {
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const orgs = useOrgStore((s) => s.orgs);
  const setActiveOrg = useOrgStore((s) => s.setActiveOrg);

  return async (orgId: string) => {
    // The switch endpoint returns only tokens; ask the target gym who we are.
    const tokens = await api.post<Pick<LoginResponse, "access_token" | "refresh_token">>("/auth/switch-org", { organization_id: orgId });
    const res = await fetch(`${BASE_URL}${PREFIX}/auth/me`, {
      headers: { Authorization: `Bearer ${tokens.access_token}`, "X-Organization-Id": orgId, "ngrok-skip-browser-warning": "true" },
    });
    if (!res.ok) throw new Error("Couldn't open that gym. Try again.");
    const who = (await res.json()) as MeResponse;
    const role = who.role as UserRole;
    setSession(
      { accessToken: tokens.access_token, refreshToken: tokens.refresh_token },
      { user_id: who.user_id, email: user?.email ?? "", role, org_id: who.org_id, member_id: who.member_id, member_status: who.member_status, full_name: user?.full_name },
    );
    const target = orgs.find((o) => o.id === orgId);
    if (target) setActiveOrg(target);
    router.replace(routeForRole(role));
  };
}

/** The gym switcher sheet: your gyms, plus join / accept an invite / create one. */
export function GymSwitcher({ open, onClose }: { open: boolean; onClose: () => void }) {
  const p = usePalette();
  const user = useAuthStore((s) => s.user);
  const name = useDisplayName();
  const orgs = useOrgStore((s) => s.orgs);
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const setOrgs = useOrgStore((s) => s.setOrgs);
  const startAddingGym = useRegisterStore((s) => s.startAddingGym);
  const switchGym = useSwitchGym();
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Refresh the list each time it opens (a gym joined elsewhere shows up).
  useEffect(() => {
    if (!open) return;
    setError(null);
    api.get<OrgSummaryResponse[]>("/auth/my-organizations").then((rows) => setOrgs(rows.map(toOrgSummary)), () => undefined);
  }, [open, setOrgs]);

  const pick = async (orgId: string) => {
    if (orgId === activeOrg?.id) return onClose();
    setBusy(orgId);
    setError(null);
    try {
      await switchGym(orgId);
      onClose();
    } catch (e) {
      setError(e instanceof ApiError || e instanceof Error ? e.message : "Couldn't switch gyms. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const go = (href: Href) => { onClose(); setTimeout(() => router.push(href), 50); };

  const action = (icon: keyof typeof Ionicons.glyphMap, label: string, hint: string, onPress: () => void) => (
    <Pressable key={label} onPress={onPress} accessibilityRole="button" className="min-h-[52px] flex-row items-center gap-3.5 rounded-xl px-2 active:bg-surface-secondary">
      <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary">
        <Ionicons name={icon} size={18} color={p.foreground} />
      </View>
      <View className="flex-1">
        <Text type="body-sm" weight="medium" className="text-foreground">{label}</Text>
        <Text type="body-xs" className="text-muted">{hint}</Text>
      </View>
      <Ionicons name="chevron-forward" size={16} color={p.muted} />
    </Pressable>
  );

  return (
    <FloatingSheet open={open} onClose={onClose} label="Switch gym">
      <Text type="body" weight="semibold" className="text-foreground">Your gyms</Text>
      <Text type="body-xs" className="mb-3 mt-0.5 text-muted">One login, separate membership, role and data in each.</Text>

      <View className="overflow-hidden rounded-2xl" style={{ borderWidth: 1, borderColor: p.border }}>
        {orgs.map((o, i) => {
          const current = o.id === activeOrg?.id;
          return (
            <Pressable key={o.id} onPress={() => pick(o.id)} disabled={busy !== null} accessibilityRole="radio" accessibilityState={{ selected: current }}
              className={`min-h-[56px] flex-row items-center gap-3 px-3.5 py-3 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}>
              <View className="h-9 w-9 items-center justify-center rounded-xl" style={{ backgroundColor: current ? p.ink : p.surfaceSecondary }}>
                <Text type="body-sm" weight="bold" style={{ color: current ? p.inkForeground : p.foreground }}>{o.name.charAt(0).toUpperCase()}</Text>
              </View>
              <View className="min-w-0 flex-1">
                <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{o.name}</Text>
                <Text type="body-xs" className="text-muted">{ROLE[o.role ?? ""] ?? o.role} · {o.org_code}</Text>
              </View>
              {busy === o.id ? <ActivityIndicator size="small" color={p.muted} /> : current ? <Ionicons name="checkmark-circle" size={20} color={p.foreground} /> : null}
            </Pressable>
          );
        })}
      </View>
      {error ? <Text type="body-xs" accessibilityLiveRegion="polite" className="mt-2 text-danger">{error}</Text> : null}

      <View className="mt-3 gap-0.5">
        {action("enter-outline", "Join with a code", "A gym code, or an invite code you were sent", () => go("/(auth)/code"))}
        {user?.role === "owner"
          ? action("add-circle-outline", "Create a new gym", "On this account, billed separately", () => {
            startAddingGym(user.email, name ?? user.full_name ?? user.email);
            go("/(auth)/register/gym-details");
          })
          : null}
      </View>
    </FloatingSheet>
  );
}

/** Open/close state for the app-wide switcher (mounted once in the root layout). */
export const useGymSwitcherUi = create<{ open: boolean; show: () => void; hide: () => void }>()((set) => ({
  open: false,
  show: () => set({ open: true }),
  hide: () => set({ open: false }),
}));

/** Mount once at the root; open with `useGymSwitcherUi.getState().show()`. */
export function GymSwitcherHost() {
  const open = useGymSwitcherUi((s) => s.open);
  const hide = useGymSwitcherUi((s) => s.hide);
  const signedIn = useAuthStore((s) => Boolean(s.accessToken));
  if (!signedIn) return null;
  return <GymSwitcher open={open} onClose={hide} />;
}
