import React from "react";
import { StyleSheet, View } from "react-native";
import Svg, { Circle, Defs, LinearGradient, RadialGradient, Rect, Stop } from "react-native-svg";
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

/** Static gradient + glow art. Hidden from assistive technology. */
export function HeroArt() {
  return (
    <View pointerEvents="none" style={StyleSheet.absoluteFill} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
    <Svg width="100%" height="100%" preserveAspectRatio="none" viewBox="0 0 100 100">
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor={p.gradientFrom} />
          <Stop offset="1" stopColor={p.gradientTo} />
        </LinearGradient>
        <RadialGradient id="glowA" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={p.glowA} stopOpacity="0.45" />
          <Stop offset="1" stopColor={p.glowA} stopOpacity="0" />
        </RadialGradient>
        <RadialGradient id="glowB" cx="0.5" cy="0.5" r="0.5">
          <Stop offset="0" stopColor={p.glowB} stopOpacity="0.35" />
          <Stop offset="1" stopColor={p.glowB} stopOpacity="0" />
        </RadialGradient>
      </Defs>
      <Rect x="0" y="0" width="100" height="100" fill="url(#bg)" />
      <Circle cx="92" cy="6" r="46" fill="url(#glowA)" />
      <Circle cx="10" cy="104" r="40" fill="url(#glowB)" />
    </Svg>
    </View>
  );
}

/**
 * The focal card on a screen — membership, revenue today, total paid. A
 * deep-green gradient with soft glows, identical in light and dark, a small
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
