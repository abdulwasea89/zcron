import React, { useState } from "react";
import { Pressable, View } from "react-native";
import Constants from "expo-constants";
import { Ionicons } from "@expo/vector-icons";

import { AppScreen } from "@/components/app-screen";
import { Text } from "@/components/ui/text";
import { usePalette } from "@/hooks/use-palette";
import { elevation } from "@/lib/theme";
import { useAuthStore } from "@/stores/auth-store";

const FAQ: Record<"member" | "staff" | "admin", { q: string; a: string }[]> = {
  member: [
    { q: "I paid in cash — how do I get access?", a: "Ask the front desk to log it, or upload a photo of your receipt from Home → Upload receipt. Clear receipts are usually approved within minutes." },
    { q: "How do I check in?", a: "Open Profile → My pass and show the QR code at the front desk." },
    { q: "Can I pause my membership?", a: "Yes — Home → Pause membership. Your gym reviews each request." },
  ],
  staff: [
    { q: "Where are my pay stubs?", a: "Open Pay. Each finalized pay period shows your full breakdown." },
    { q: "How do I request an advance?", a: "Pay → Advances → Request. If approved it's repaid from future payroll." },
    { q: "A receipt won't approve.", a: "Approving needs the amount that actually arrived and confirmation the money is in the bank, wallet or drawer. If the amount doesn't match the member's plan, the app shows the right figure." },
  ],
  admin: [
    { q: "Why can't I edit plans or run payroll here?", a: "Money and configuration changes are kept off the phone by design, so they're never made by accident. They're done on the Zcron web portal." },
    { q: "How do I add staff?", a: "Invite staff from the web portal under Staff. They join with your gym code." },
    { q: "What can the AI assistant do?", a: "Answer questions from your gym's data. It never changes anything without you tapping Approve." },
  ],
};

/** Help: answers for your role, contact, and legal. */
export default function HelpScreen() {
  const p = usePalette();
  const role = useAuthStore((s) => s.user?.role);
  const group = role === "member" ? "member" : role === "trainer" || role === "front_desk" ? "staff" : "admin";
  const [open, setOpen] = useState<number | null>(0);
  const version = Constants.expoConfig?.version ?? "1.0.0";

  return (
    <AppScreen title="Help & support" showBackButton showNotifications={false}>
      <Text type="body-sm" weight="semibold" className="mb-2 ml-1 text-foreground">Common questions</Text>
      <View className="mb-5 overflow-hidden rounded-2xl bg-surface" style={elevation.card}>
        {FAQ[group].map((f, i) => {
          const expanded = open === i;
          return (
            <View key={f.q} className={i > 0 ? "border-t border-border" : ""}>
              <Pressable onPress={() => setOpen(expanded ? null : i)} accessibilityRole="button" accessibilityState={{ expanded }} className="min-h-[52px] flex-row items-center gap-3 px-4 py-3 active:bg-surface-secondary">
                <Text type="body-sm" weight="medium" className="flex-1 text-foreground">{f.q}</Text>
                <Ionicons name={expanded ? "chevron-up" : "chevron-down"} size={16} color={p.muted} />
              </Pressable>
              {expanded ? <Text type="body-sm" className="px-4 pb-3.5 text-muted">{f.a}</Text> : null}
            </View>
          );
        })}
      </View>

      <Text type="body-xs" className="mt-1 text-center text-muted">Zcron · version {version}</Text>
    </AppScreen>
  );
}
