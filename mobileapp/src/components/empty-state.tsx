import React from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import { Ionicons } from "@expo/vector-icons";
import type { IconName } from "@/components/icon";
import { usePalette } from "@/hooks/use-palette";

/** SF Symbol names used by callers → the same idea in Ionicons, so Android and
 *  web show the right glyph too (not a generic inbox). */
const GLYPH: Record<string, keyof typeof Ionicons.glyphMap> = {
  tray: "file-tray-outline", "checkmark.circle": "checkmark-circle-outline", "doc.text": "document-text-outline",
  banknote: "cash-outline", bell: "notifications-outline", creditcard: "card-outline", "figure.run": "walk-outline",
  iphone: "phone-portrait-outline", lock: "lock-closed-outline", person: "person-outline", "person.2": "people-outline",
  qrcode: "qr-code-outline",
};

interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: IconName;
  showIcon?: boolean;
  /** Use the brand color when the empty state is a primary destination. */
  tone?: "neutral" | "accent";
  action?: React.ReactNode;
}

/** Friendly empty state for lists and dashboards with no data yet — sits
 *  straight on the page (no card behind it). */
export function EmptyState({ title, message, icon = "tray", showIcon = true, tone = "neutral", action }: EmptyStateProps) {
  const isAccent = tone === "accent";
  const p = usePalette();

  return (
    <View className="items-center px-6 py-12">
      {showIcon ? (
        <View className="mb-4 h-14 w-14 items-center justify-center rounded-full bg-surface-secondary">
          <Ionicons name={GLYPH[icon] ?? "file-tray-outline"} size={24} color={isAccent ? p.accent : p.muted} />
        </View>
      ) : null}
      <Text type="body" weight="semibold" className="text-center text-foreground">
        {title}
      </Text>
      {message ? (
        <Text type="body-sm" color="muted" className="mt-1.5 text-center">
          {message}
        </Text>
      ) : null}
      {action ? <View className="mt-5">{action}</View> : null}
    </View>
  );
}
