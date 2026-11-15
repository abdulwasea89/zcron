import React from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";
import type { IconName } from "@/components/icon";
import { ToneIcon } from "@/components/surface";
import { elevation, radius } from "@/lib/theme";

interface EmptyStateProps {
  title: string;
  message?: string;
  icon?: IconName;
  showIcon?: boolean;
  /** Use the brand color when the empty state is a primary destination. */
  tone?: "neutral" | "accent";
  action?: React.ReactNode;
}

/** Friendly empty state for lists and dashboards with no data yet. */
export function EmptyState({ title, message, icon = "tray", showIcon = true, tone = "neutral", action }: EmptyStateProps) {
  const isAccent = tone === "accent";

  return (
    <View className="items-center bg-surface px-5 py-6" style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}>
      {showIcon ? (
        <View className="mb-4">
          <ToneIcon icon={icon} android="inbox" tone={isAccent ? "accent" : "neutral"} size={44} />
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
