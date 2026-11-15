import React from "react";
import { View } from "react-native";
import { SectionTitle } from "@/components/ui/typography";

interface SectionCardProps {
  title: string;
  /** Trailing element on the header row (e.g. "See all"). */
  action?: React.ReactNode;
  children: React.ReactNode;
}

/** Grouped content block under a compact section heading. */
export function SectionCard({ title, action, children }: SectionCardProps) {
  return (
    <View className="mb-6">
      <View className="mb-2.5 min-h-9 flex-row items-center justify-between gap-3">
        <SectionTitle className="min-w-0 flex-1 text-foreground">{title}</SectionTitle>
        {action ? <View className="min-h-11 shrink-0 items-center justify-center">{action}</View> : null}
      </View>
      {children}
    </View>
  );
}
