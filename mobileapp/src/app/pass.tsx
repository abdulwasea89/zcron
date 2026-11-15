import React from "react";
import { View } from "react-native";
import QRCode from "react-native-qrcode-svg";

import { AppScreen } from "@/components/app-screen";
import { HeroArt } from "@/components/summary-card";
import { Text } from "@/components/ui/text";
import { Badge } from "@/components/ui/badge";
import { memberStatusTone } from "@/components/status-chip";
import { EmptyState } from "@/components/empty-state";
import { useGet } from "@/hooks/use-api";
import { useDisplayName } from "@/hooks/use-display-name";
import { passPayload } from "@/lib/pass";
import { fonts, radius, summaryPalette } from "@/lib/theme";
import { useOrgStore } from "@/stores/org-store";
import type { MeResponse } from "@/types/api";

/**
 * The member's gym pass: a large QR code the front desk scans to check them
 * in (Check in → scan), with name, gym and membership status. The code is
 * drawn on white with a quiet margin so it scans reliably in any theme.
 */
export default function PassScreen() {
  const me = useGet<MeResponse>("/auth/me", ["membership.changed"]);
  const name = useDisplayName();
  const gym = useOrgStore((s) => s.activeOrg?.name);
  const memberId = me.data?.member_id;
  const status = me.data?.member_status ?? null;

  return (
    <AppScreen title="My pass" subtitle="Show this at the front desk" showBackButton showNotifications={false}>
      {!memberId ? (
        <EmptyState title={me.loading ? "Loading your pass…" : "No pass available"} message={me.loading ? undefined : "Passes are for members of this gym."} icon="qrcode" />
      ) : (
        <View className="overflow-hidden" style={{ borderRadius: radius.xl, backgroundColor: summaryPalette.background }}>
          <HeroArt />
          <View className="items-center px-6 pb-7 pt-6">
            <Text type="body-sm" style={{ color: summaryPalette.muted }}>{gym ?? "Your gym"}</Text>
            <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: fonts.bold, fontSize: 22, color: summaryPalette.foreground, marginTop: 2 }}>{name ?? "Member"}</Text>
            {status ? <View className="mt-2"><Badge tone={memberStatusTone(status)} dot label={status.replace(/_/g, " ")} /></View> : null}
            <View
              className="mt-6 items-center justify-center bg-white"
              style={{ padding: 18, borderRadius: 22 }}
              accessible
              accessibilityRole="image"
              accessibilityLabel="Your check-in QR code"
            >
              <QRCode value={passPayload(memberId)} size={200} color="#0f1412" backgroundColor="#ffffff" />
            </View>
            <Text type="body-xs" className="mt-4 text-center" style={{ color: summaryPalette.muted }}>
              Turn your screen brightness up if the scanner has trouble.
            </Text>
          </View>
        </View>
      )}
    </AppScreen>
  );
}
