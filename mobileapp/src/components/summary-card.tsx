import React from "react";
import { StyleSheet, View } from "react-native";
import { Text } from "@/components/ui/text";
import { Eyebrow, Money } from "@/components/ui/typography";
import { elevation, fonts, radius, summaryPalette as p } from "@/lib/theme";

interface SummaryCardProps {
  label: string;
  title: string;
  description?: string;
  trailing?: React.ReactNode;
  children?: React.ReactNode;
  /** Render `title` as a money figure (lighter cents). Default true when it looks like an amount. */
  money?: boolean;
}

/**
 * Flat hero fill — ChatGPT-style raised graphite, no gradient or glow. Kept as
 * a component so cards that layer content over it stay unchanged.
 */
export function HeroArt() {
  return (
    <View
      pointerEvents="none"
      style={[StyleSheet.absoluteFill, { backgroundColor: p.background }]}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
    />
  );
}

/**
 * The focal card on a screen — membership, revenue today, total paid. Flat
 * graphite, identical in light and dark, with a small
 * label, and a large figure whose cents recede.
 */
export function SummaryCard({ label, title, description, trailing, children, money }: SummaryCardProps) {
  const isMoney = money ?? /\d[.,]\d{2}\D*$/.test(title);
  return (
    <View style={[{ borderRadius: radius.xl, borderCurve: "continuous", backgroundColor: p.background }, elevation.floating, { shadowOpacity: 0.16 }]}>
      <View className="overflow-hidden p-5" style={{ borderRadius: radius.xl, borderCurve: "continuous", borderWidth: 1, borderColor: p.border }}>
        <HeroArt />
        <View className="flex-row items-center justify-between gap-3">
          <Eyebrow className="min-w-0 flex-1" style={{ color: p.muted }}>{label}</Eyebrow>
          {trailing}
        </View>
        <View className="mt-4">
          {isMoney ? (
            <Money value={title} color={p.foreground} />
          ) : (
            <Text maxFontSizeMultiplier={1.2} style={{ color: p.foreground, fontFamily: fonts.semibold, fontSize: 30, lineHeight: 36, letterSpacing: -0.8 }}>{title}</Text>
          )}
        </View>
        {description ? <Text type="body-sm" className="mt-1.5" style={{ color: p.muted }}>{description}</Text> : null}
        {children ? <View className="mt-5">{children}</View> : null}
      </View>
    </View>
  );
}
