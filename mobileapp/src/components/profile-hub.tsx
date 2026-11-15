import React, { useState } from "react";
import { Pressable, Share, View, useColorScheme } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Dialog } from "heroui-native";

import { AppScreen } from "@/components/app-screen";
import { HeroArt } from "@/components/summary-card";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { Badge } from "@/components/ui/badge";
import { memberStatusTone } from "@/components/status-chip";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { useDisplayName } from "@/hooks/use-display-name";
import { api, ApiError } from "@/lib/api";
import { elevation, fonts, getPastel, pastelFor, summaryPalette } from "@/lib/theme";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import { toOrgSummary, useOrgStore } from "@/stores/org-store";
import { routeForRole } from "@/components/auth-guard";
import type { LoginResponse, MeResponse, OrgSummaryResponse } from "@/types/api";

type IconName = React.ComponentProps<typeof Ionicons>["name"];
interface Row { icon: IconName; label: string; value?: string; onPress: () => void; danger?: boolean }

/** One grouped card of rows, NayaPay-style: icon, label, optional value, chevron. */
export function RowGroup({ rows }: { rows: Row[] }) {
  const p = usePalette();
  return (
    <View className="mb-4 overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
      {rows.map((r, i) => (
        <Pressable key={r.label} onPress={r.onPress} accessibilityRole="button" className={`min-h-[52px] flex-row items-center gap-3.5 px-4 py-3 active:bg-surface-secondary ${i > 0 ? "border-t border-border" : ""}`}>
          <Ionicons name={r.icon} size={19} color={r.danger ? p.danger : p.foreground} />
          <Text type="body-sm" weight="medium" className={`flex-1 ${r.danger ? "text-danger" : "text-foreground"}`}>{r.label}</Text>
          {r.value ? <Text type="body-xs" className="text-muted" numberOfLines={1}>{r.value}</Text> : null}
          <Ionicons name="chevron-forward" size={15} color={p.muted} />
        </Pressable>
      ))}
    </View>
  );
}

function initialsOf(name?: string | null, email?: string | null) {
  const n = (name ?? "").trim();
  if (n) return n.split(/\s+/).slice(0, 2).map((w) => w.charAt(0).toUpperCase()).join("");
  return (email ?? "?").charAt(0).toUpperCase();
}

/**
 * Profile hub for every role: who you are (big initials avatar, name, email,
 * status), one highlight card that fits your role, then grouped rows — your
 * details and settings, your gym, help — and sign out. Detail pages hang off
 * the rows (My profile, Settings, Gym settings, Help).
 */
export function ProfileHub() {
  const p = usePalette();
  const isDark = useColorScheme() === "dark";
  const user = useAuthStore((s) => s.user);
  const setSession = useAuthStore((s) => s.setSession);
  const clearSession = useAuthStore((s) => s.clearSession);
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const orgs = useOrgStore((s) => s.orgs);
  const setOrgs = useOrgStore((s) => s.setOrgs);
  const setActiveOrg = useOrgStore((s) => s.setActiveOrg);
  const name = useDisplayName();
  const me = useGet<MeResponse>("/auth/me", ["membership.changed"]);
  const referrals = useGet<{ enabled: boolean; code: string | null; organization_code: string; reward_description: string }>(user?.role === "member" ? "/referrals/me" : null);

  const [signOutOpen, setSignOutOpen] = useState(false);
  const [switchOpen, setSwitchOpen] = useState(false);
  const [switching, setSwitching] = useState<string | null>(null);
  const [switchError, setSwitchError] = useState<string | null>(null);

  const role = user?.role as UserRole | undefined;
  const isMember = role === "member";
  const isOwner = role === "owner";
  const isStaff = role === "trainer" || role === "front_desk";
  const avatarTone = getPastel(isDark, pastelFor(name ?? user?.email ?? "a"));

  const openSwitcher = async () => {
    setSwitchError(null);
    setSwitchOpen(true);
    try {
      const rows = await api.get<OrgSummaryResponse[]>("/auth/my-organizations");
      setOrgs(rows.map(toOrgSummary));
    } catch { /* keep the cached list */ }
  };

  const switchTo = async (orgId: string) => {
    if (orgId === activeOrg?.id) return setSwitchOpen(false);
    setSwitching(orgId);
    setSwitchError(null);
    try {
      const res = await api.post<LoginResponse>("/auth/switch-org", { organization_id: orgId });
      const target = orgs.find((o) => o.id === orgId);
      if (target) setActiveOrg(target);
      setSession(
        { accessToken: res.access_token, refreshToken: res.refresh_token },
        { user_id: res.user.user_id, email: res.user.email, role: res.user.role as UserRole, org_id: res.user.org_id, member_id: res.user.member_id, member_status: res.user.member_status, full_name: user?.full_name },
      );
      setSwitchOpen(false);
      router.replace(routeForRole(res.user.role as UserRole));
    } catch (e) {
      setSwitchError(e instanceof ApiError ? e.message : "Couldn't switch gyms. Try again.");
    } finally {
      setSwitching(null);
    }
  };

  const highlight = isMember
    ? referrals.data?.enabled && referrals.data.code
      ? { title: "Invite friends", body: `You both get ${referrals.data.reward_description} when they join.`, icon: "gift-outline" as IconName, onPress: () => Share.share({ message: `Join me at ${activeOrg?.name ?? "my gym"}! Gym code ${referrals.data?.organization_code}, referral code ${referrals.data?.code}.` }) }
      : { title: "Your gym pass", body: "Show the QR code at the front desk to check in.", icon: "qr-code-outline" as IconName, onPress: () => router.push("/pass") }
    : isStaff
      ? { title: "My pay", body: "Pay statements, breakdowns and advances.", icon: "wallet-outline" as IconName, onPress: () => router.navigate("/pay") }
      : { title: "Ask Acron AI", body: "Questions about revenue, members and classes — answered from your data.", icon: "sparkles" as IconName, onPress: () => router.push("/assistant") };

  return (
    <AppScreen
      title="Profile"
      hideTitle
      showNotifications={false}
      headerRight={isMember ? (
        <Pressable onPress={() => router.push("/pass")} accessibilityRole="button" accessibilityLabel="Show my pass" hitSlop={6} className="h-10 w-10 items-center justify-center rounded-full bg-surface active:opacity-60" style={elevation.card}>
          <Ionicons name="qr-code-outline" size={18} color={p.foreground} />
        </Pressable>
      ) : undefined}
    >
      <View className="mb-6 items-center">
        <View className="h-24 w-24 items-center justify-center rounded-full" style={{ backgroundColor: avatarTone.fill }}>
          <Text maxFontSizeMultiplier={1} style={{ fontFamily: fonts.bold, fontSize: 34, color: avatarTone.ink }}>{initialsOf(name, user?.email)}</Text>
        </View>
        <Text maxFontSizeMultiplier={1.15} className="mt-3 text-foreground" style={{ fontFamily: fonts.bold, fontSize: 19 }}>{name ?? "Your account"}</Text>
        <Text type="body-sm" className="text-muted">{user?.email}</Text>
        <View className="mt-2 flex-row gap-1.5">
          <Badge tone="neutral" label={(role ?? "member").replace(/_/g, " ")} />
          {me.data?.member_status && isMember ? <Badge tone={memberStatusTone(me.data.member_status)} dot label={me.data.member_status.replace(/_/g, " ")} /> : null}
        </View>
      </View>

      <Pressable onPress={highlight.onPress} accessibilityRole="button" className="mb-5 overflow-hidden rounded-2xl active:opacity-90" style={{ backgroundColor: summaryPalette.background }}>
        <HeroArt />
        <View className="flex-row items-center gap-4 p-4">
          <View className="min-w-0 flex-1">
            <Text type="body" weight="bold" style={{ color: summaryPalette.foreground }}>{highlight.title}</Text>
            <Text type="body-xs" className="mt-0.5" style={{ color: summaryPalette.muted }}>{highlight.body}</Text>
          </View>
          <View className="h-12 w-12 items-center justify-center rounded-full" style={{ backgroundColor: summaryPalette.accent }}>
            <Ionicons name={highlight.icon} size={22} color="#0f1412" />
          </View>
        </View>
      </Pressable>

      <RowGroup rows={[
        { icon: "person-outline", label: "My profile", onPress: () => router.push("/account") },
        { icon: "settings-outline", label: "Settings", onPress: () => router.push("/settings") },
      ]} />

      <RowGroup rows={[
        { icon: "swap-horizontal-outline", label: "Switch gym", value: activeOrg?.name, onPress: openSwitcher },
        ...(isOwner ? [{ icon: "business-outline" as IconName, label: "Gym settings", value: activeOrg?.org_code, onPress: () => router.push("/gym-settings") }] : [{ icon: "key-outline" as IconName, label: "Gym code", value: activeOrg?.org_code, onPress: () => Share.share({ message: `${activeOrg?.name ?? "Gym"} code: ${activeOrg?.org_code ?? ""}` }) }]),
        ...(isMember ? [{ icon: "qr-code-outline" as IconName, label: "My pass", onPress: () => router.push("/pass") }] : []),
      ]} />

      <RowGroup rows={[
        { icon: "help-circle-outline", label: "Help & support", onPress: () => router.push("/help") },
      ]} />

      <RowGroup rows={[{ icon: "log-out-outline", label: "Sign out", danger: true, onPress: () => setSignOutOpen(true) }]} />

      <Sheet isOpen={switchOpen} onOpenChange={setSwitchOpen}>
        <SheetTitle>Switch gym</SheetTitle>
        <Text type="body-sm" className="mb-3 text-muted">Each gym has its own membership, payments and data.</Text>
        <View className="overflow-hidden rounded-2xl bg-surface-secondary">
          {orgs.map((o, i) => {
            const current = o.id === activeOrg?.id;
            return (
              <Pressable key={o.id} onPress={() => switchTo(o.id)} disabled={switching !== null} accessibilityRole="radio" accessibilityState={{ selected: current }} className={`min-h-[56px] flex-row items-center gap-3 px-4 py-3 active:opacity-70 ${i > 0 ? "border-t border-border" : ""}`}>
                <View className="h-9 w-9 items-center justify-center rounded-full" style={{ backgroundColor: summaryPalette.background }}>
                  <Text type="body-xs" weight="bold" style={{ color: summaryPalette.accent }}>{o.name.charAt(0).toUpperCase()}</Text>
                </View>
                <View className="min-w-0 flex-1">
                  <Text type="body-sm" weight="semibold" className="text-foreground" numberOfLines={1}>{o.name}</Text>
                  <Text type="body-xs" className="text-muted">{o.role?.replace(/_/g, " ")} · {o.org_code}</Text>
                </View>
                {switching === o.id ? <Text type="body-xs" className="text-muted">Switching…</Text> : current ? <Ionicons name="checkmark-circle" size={20} color={p.accent} /> : null}
              </Pressable>
            );
          })}
        </View>
        {orgs.length <= 1 ? <Text type="body-xs" className="mt-3 text-muted">You belong to one gym. Join another with its gym code from the welcome screen.</Text> : null}
        {switchError ? <Text type="body-sm" accessibilityLiveRegion="polite" className="mt-3 text-danger">{switchError}</Text> : null}
      </Sheet>

      <Dialog isOpen={signOutOpen} onOpenChange={setSignOutOpen}>
        <Dialog.Portal>
          <Dialog.Overlay />
          <Dialog.Content className="mx-4 rounded-3xl bg-surface p-5">
            <Text type="body" weight="bold" className="text-foreground">Sign out?</Text>
            <Text type="body-sm" className="mt-1 text-muted">{`You'll need to sign in again to use ${activeOrg?.name ?? "this gym"}.`}</Text>
            <View className="mt-4 flex-row gap-2">
              <Button size="sm" variant="secondary" className="flex-1" onPress={() => setSignOutOpen(false)}>Cancel</Button>
              <Button size="sm" variant="danger" className="flex-1" onPress={() => { clearSession(); router.replace("/"); }}>Sign out</Button>
            </View>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog>
    </AppScreen>
  );
}
