import React from "react";
import { Text, View, useColorScheme } from "react-native";
import { fonts, getTone } from "@/lib/theme";

export type BadgeTone = "success" | "warning" | "danger" | "info" | "neutral" | "accent";

interface BadgeProps {
  tone?: BadgeTone;
  label: string;
  /** Leading status dot — use for live states (active, open, checked in). */
  dot?: boolean;
}

/**
 * Status pill — member states, receipt verdicts, capacity. Colors come from
 * the tone pairs in `theme.ts` (each ink ≥ 4.5:1 on its fill, checked by
 * `scripts/check-ui-theme.cjs`), so a badge always means a status, never
 * decoration. Labels are sentence case; the pill shape marks it as a tag.
 */
export function Badge({ tone = "neutral", label, dot = false }: BadgeProps) {
  const t = getTone(useColorScheme() === "dark", tone);
  const text = label.charAt(0).toUpperCase() + label.slice(1);
  return (
    <View
      accessible
      accessibilityLabel={text}
      className="flex-row items-center gap-1 self-start rounded-full px-2"
      style={{ backgroundColor: t.fill, minHeight: 22 }}
    >
      {dot ? <View style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: t.ink }} /> : null}
      <Text numberOfLines={1} maxFontSizeMultiplier={1.4} style={{ color: t.ink, fontSize: 11, lineHeight: 14, fontFamily: fonts.semibold }}>
        {text}
      </Text>
    </View>
  );
}
