import React from "react";
import { View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { AppScreen } from "@/components/app-screen";
import { AppMark } from "@/components/app-mark";
import { Text } from "@/components/ui/text";
import { EmptyState } from "@/components/empty-state";
import { useGet } from "@/hooks/use-api";
import { useDisplayName } from "@/hooks/use-display-name";
import { usePalette } from "@/hooks/use-palette";
import { passPayload } from "@/lib/pass";
import { fonts } from "@/lib/theme";
import { useOrgStore } from "@/stores/org-store";
import type { MeResponse } from "@/types/api";

type ChangeOptions = { current_plan: { id: string; name: string } | null };

const STATUS: Record<string, { label: string; tone: "success" | "warning" | "danger" | "neutral" }> = {
  active: { label: "Active", tone: "success" },
  grace: { label: "Payment due", tone: "warning" },
  frozen: { label: "Paused", tone: "neutral" },
  expired: { label: "Expired", tone: "danger" },
  pending_payment: { label: "Awaiting payment", tone: "warning" },
  cancelled: { label: "Cancelled", tone: "danger" },
};

/**
 * The member's gym pass, styled like a wallet pass: gym and plan on top, a
 * perforated tear line, and a large QR code the front desk scans. The code
 * sits on white with a quiet margin so it scans in either theme.
 */
export default function PassScreen() {
  const p = usePalette();
  const me = useGet<MeResponse>("/auth/me", ["membership.changed"]);
  const plan = useGet<ChangeOptions>(me.data?.member_id ? "/memberships/me/change-options" : null, ["membership.changed"]);
  const name = useDisplayName();
  const gym = useOrgStore((s) => s.activeOrg?.name);
  const memberId = me.data?.member_id;
  const status = STATUS[me.data?.member_status ?? ""] ?? null;
  const toneColor = status ? { success: p.success, warning: p.warning, danger: p.danger, neutral: p.muted }[status.tone] : p.muted;

  return (
    <AppScreen title="My pass" showBackButton showNotifications={false}>
      {!memberId ? (
        <EmptyState title={me.loading ? "Loading your pass…" : "No pass available"} message={me.loading ? undefined : "Passes are for members of this gym."} icon="qrcode" />
      ) : (
        <View className="items-center">
          <View className="w-full max-w-[360px] overflow-hidden rounded-[28px]" style={{ backgroundColor: "#1c1c1c", shadowColor: "#000", shadowOpacity: 0.25, shadowRadius: 24, shadowOffset: { width: 0, height: 12 }, elevation: 10 }}>
            {/* Top: who and where */}
            <View className="px-5 pb-5 pt-5">
              <View className="flex-row items-center gap-2.5">
                <AppMark size={30} />
                <Text type="body-sm" weight="semibold" style={{ color: "#fff" }} numberOfLines={1} className="flex-1">{gym ?? "Your gym"}</Text>
                {status ? (
                  <View className="flex-row items-center gap-1.5 rounded-full px-2.5 py-1" style={{ backgroundColor: "rgba(255,255,255,0.08)" }}>
                    <View className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: toneColor }} />
                    <Text type="body-xs" weight="semibold" style={{ color: "#fff" }}>{status.label}</Text>
                  </View>
                ) : null}
              </View>
              <Text style={{ color: "#b4b4b4", fontSize: 11, letterSpacing: 0.8, marginTop: 18, fontFamily: fonts.medium }}>MEMBER</Text>
              <Text maxFontSizeMultiplier={1.15} numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 24, letterSpacing: -0.4, color: "#fff", marginTop: 2 }}>{name ?? "Member"}</Text>
              <View className="mt-4 flex-row gap-6">
                <View className="min-w-0 flex-1">
                  <Text style={{ color: "#b4b4b4", fontSize: 11, letterSpacing: 0.8, fontFamily: fonts.medium }}>PLAN</Text>
                  <Text type="body-sm" weight="semibold" style={{ color: "#fff" }} numberOfLines={1}>{plan.data?.current_plan?.name ?? "—"}</Text>
                </View>
                <View>
                  <Text style={{ color: "#b4b4b4", fontSize: 11, letterSpacing: 0.8, fontFamily: fonts.medium }}>ID</Text>
                  <Text type="body-sm" weight="semibold" style={{ color: "#fff", fontFamily: fonts.semibold, letterSpacing: 1 }}>{memberId.slice(0, 6).toUpperCase()}</Text>
                </View>
              </View>
            </View>

            {/* Tear line with notches */}
            <View className="flex-row items-center">
              <View className="-ml-3 h-6 w-6 rounded-full" style={{ backgroundColor: p.background }} />
              <View className="flex-1 border-t border-dashed" style={{ borderColor: "rgba(255,255,255,0.18)" }} />
              <View className="-mr-3 h-6 w-6 rounded-full" style={{ backgroundColor: p.background }} />
            </View>

            {/* Bottom: the code */}
            <View className="items-center px-5 pb-6 pt-5">
              <View className="items-center justify-center rounded-2xl bg-white p-4" accessible accessibilityRole="image" accessibilityLabel="Your check-in QR code">
                <QRCode value={passPayload(memberId)} size={196} color="#0d0d0d" backgroundColor="#ffffff" />
              </View>
              <Text type="body-xs" className="mt-4 text-center" style={{ color: "#b4b4b4" }}>Show this at the front desk · one check-in a day</Text>
            </View>
          </View>
          <Text type="body-xs" className="mt-4 text-center text-muted">Turn your brightness up if the scanner has trouble.</Text>
        </View>
      )}
    </AppScreen>
  );
}
