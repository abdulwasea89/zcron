import React, { useState } from "react";
import { Pressable, Share, View, useColorScheme } from "react-native";
import { router } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { Dialog } from "heroui-native";
import { useAssistantStore } from "@/stores/assistant-store";

import { AppScreen } from "@/components/app-screen";
import { HeroArt } from "@/components/summary-card";
import { Text } from "@/components/ui/text";
import { Button } from "@/components/ui/button";
import { useGymSwitcherUi } from "@/components/gym-switcher";
import { Badge } from "@/components/ui/badge";
import { memberStatusTone } from "@/components/status-chip";
import { useGet } from "@/hooks/use-api";
import { usePalette } from "@/hooks/use-palette";
import { useDisplayName } from "@/hooks/use-display-name";
import { elevation, fonts, getPastel, pastelFor, summaryPalette } from "@/lib/theme";
import { useAuthStore, type UserRole } from "@/stores/auth-store";
import { useOrgStore } from "@/stores/org-store";
import type { MeResponse } from "@/types/api";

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
  const clearSession = useAuthStore((s) => s.clearSession);
  const activeOrg = useOrgStore((s) => s.activeOrg);
  const name = useDisplayName();
  const me = useGet<MeResponse>("/auth/me", ["membership.changed"]);
  const referrals = useGet<{ enabled: boolean; code: string | null; organization_code: string; reward_description: string }>(user?.role === "member" ? "/referrals/me" : null);

  const [signOutOpen, setSignOutOpen] = useState(false);

  const role = user?.role as UserRole | undefined;
  const isMember = role === "member";
  const isOwner = role === "owner";
  const isStaff = role === "trainer" || role === "front_desk";
  const avatarTone = getPastel(isDark, pastelFor(name ?? user?.email ?? "a"));

  const openSwitcher = () => useGymSwitcherUi.getState().show();

  const highlight = isMember
    ? referrals.data?.enabled && referrals.data.code
      ? { title: "Invite friends", body: `You both get ${referrals.data.reward_description} when they join.`, icon: "gift-outline" as IconName, onPress: () => Share.share({ message: `Join me at ${activeOrg?.name ?? "my gym"}! Gym code ${referrals.data?.organization_code}, referral code ${referrals.data?.code}.` }) }
      : { title: "Your gym pass", body: "Show the QR code at the front desk to check in.", icon: "qr-code-outline" as IconName, onPress: () => router.push("/pass") }
    : isStaff
      ? { title: "My pay", body: "Pay statements, breakdowns and advances.", icon: "wallet-outline" as IconName, onPress: () => router.navigate("/pay") }
      : { title: "Ask Acron AI", body: "Questions about revenue, members and classes — answered from your data.", icon: "sparkles" as IconName, onPress: () => useAssistantStore.getState().openSheet() };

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
