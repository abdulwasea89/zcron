import React from "react";
import { View } from "react-native";
import { Text } from "@/components/ui/text";

import { Button } from "@/components/ui/button";
import { ToneIcon } from "@/components/surface";
import { elevation, radius } from "@/lib/theme";

interface DashboardErrorProps {
  message?: string;
  onRetry?: () => void;
}

/** Compact inline error card for a failed dashboard request. */
export function DashboardError({ message, onRetry }: DashboardErrorProps) {
  return (
    <View accessibilityRole="alert" className="bg-surface p-5" style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}>
      <View className="mb-3">
        <ToneIcon icon="wifi.exclamationmark" android="wifi_off" tone="danger" size={40} />
      </View>
      <Text type="body" weight="semibold" className="text-foreground">
        Couldn’t load this page
      </Text>
      {message ? (
        <Text type="body-sm" color="muted" className="mt-1">
          {message}
        </Text>
      ) : null}
      {onRetry ? (
        <View className="mt-4">
          <Button variant="secondary" onPress={onRetry}>
            Try again
          </Button>
        </View>
      ) : null}
    </View>
  );
}