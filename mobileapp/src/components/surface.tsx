import React from "react";
import { Pressable, View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import { PressableScale } from "@/components/motion/pressable-scale";

import { Icon, type IconName } from "@/components/icon";
import { elevation, getPalette, getTone, radius, type Tone } from "@/lib/theme";

/**
 * Shared surface vocabulary for every screen: a tonal icon tile, a card panel
 * with hairline rows, compact quick actions and a selectable option
 * row. Colors come from `theme.ts`, so light and dark both read correctly.
 */

interface ToneIconProps {
  icon: IconName;
  android?: string;
  tone?: Tone;
  /** Tile edge length. The glyph scales with it. */
  size?: number;
}

/** Rounded square with a soft tonal fill and a matching glyph. */
export function ToneIcon({ icon, android, tone = "neutral", size = 40 }: ToneIconProps) {
  const isDark = useColorScheme() === "dark";
  const t = getTone(isDark, tone);
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        borderCurve: "continuous",
        backgroundColor: t.fill,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Icon name={icon} android={android} size={Math.round(size * 0.48)} color={t.ink} weight="semibold" />
    </View>
  );
}

/** Card surface. Rows inside are separated with `PanelRow`'s hairlines. */
export function Panel({ children, padded = false, className = "" }: { children: React.ReactNode; padded?: boolean; className?: string }) {
  return (
    <View
      className={`overflow-hidden bg-surface ${padded ? "p-4" : ""} ${className}`}
      style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}
    >
      {children}
    </View>
  );
}

interface PanelRowProps {
  title: string;
  subtitle?: string;
  icon?: IconName;
  android?: string;
  tone?: Tone;
  trailing?: React.ReactNode;
  onPress?: () => void;
  /** The first row in a panel has no hairline above it. */
  first?: boolean;
  chevron?: boolean;
}

/** One row inside a `Panel`: icon tile, two lines of text, trailing slot. */
export function PanelRow({ title, subtitle, icon, android, tone = "neutral", trailing, onPress, first = false, chevron }: PanelRowProps) {
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  const body = (
    <View className="min-h-[60px] flex-row items-center gap-3 px-4 py-3">
      {icon ? <ToneIcon icon={icon} android={android} tone={tone} size={34} /> : null}
      <View className="min-w-0 flex-1">
        <Text type="body" weight="medium" className="text-foreground" numberOfLines={2}>
          {title}
        </Text>
        {subtitle ? (
          <Text type="body-sm" color="muted" className="mt-0.5" numberOfLines={2}>
            {subtitle}
          </Text>
        ) : null}
      </View>
      {trailing}
      {chevron ?? Boolean(onPress) ? (
        <Icon name="chevron.right" android="chevron_right" size={14} color={p.separator} weight="semibold" />
      ) : null}
    </View>
  );
  const divider = first ? null : (
    <View style={{ height: 1, backgroundColor: p.border, marginLeft: icon ? 62 : 16, marginRight: 16 }} />
  );
  if (!onPress) return <>{divider}{body}</>;
  return (
    <>
      {divider}
      <Pressable
        onPress={onPress}
        accessibilityRole="button"
        android_ripple={{ color: isDark ? "rgba(255,255,255,0.06)" : "rgba(15,23,42,0.05)" }}
        style={({ pressed }) => ({ backgroundColor: pressed ? p.surfaceSecondary : "transparent" })}
      >
        {body}
      </Pressable>
    </>
  );
}

export interface QuickAction {
  label: string;
  hint?: string;
  icon: IconName;
  android?: string;
  tone?: Tone;
  onPress: () => void;
}

/**
 * Two-column shortcuts that name both the action and its purpose.
 *
 * Tiles are deliberately monochrome: only an `accent` action (the one the
 * screen most wants you to take) gets the brand tint. Per-tile rainbow colors
 * competed with real status color and made four equal shortcuts look unequal.
 */
export function QuickActions({ actions }: { actions: QuickAction[] }) {
  return (
    <View className="flex-row flex-wrap justify-between gap-y-3">
      {actions.map((action) => (
        <PressableScale
          key={action.label}
          onPress={action.onPress}
          accessibilityRole="button"
          accessibilityLabel={action.label}
          accessibilityHint={action.hint}
          scale={0.97}
          style={{ width: actions.length === 1 ? "100%" : "48.5%" }}
        >
          <View className="min-h-[96px] justify-between bg-surface p-3.5" style={[{ borderRadius: radius.lg, borderCurve: "continuous" }, elevation.card]}>
            <ToneIcon icon={action.icon} android={action.android} tone={action.tone === "accent" ? "accent" : "neutral"} size={34} />
            <View className="mt-3">
              <Text type="body-sm" weight="semibold" className="text-foreground">{action.label}</Text>
              {action.hint ? <Text type="body-xs" className="mt-0.5 text-muted">{action.hint}</Text> : null}
            </View>
          </View>
        </PressableScale>
      ))}
    </View>
  );
}

interface OptionRowProps {
  title: string;
  detail?: string;
  value?: string;
  selected: boolean;
  onPress: () => void;
}

/** Selectable row (radio semantics) — plan pickers and similar single choices. */
export function OptionRow({ title, detail, value, selected, onPress }: OptionRowProps) {
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  return (
    <Pressable
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className="min-h-[52px] flex-row items-center gap-3 px-4 py-3"
      style={({ pressed }) => ({
        borderRadius: radius.lg,
        borderCurve: "continuous",
        borderWidth: selected ? 1.5 : 1,
        borderColor: selected ? p.accent : p.border,
        backgroundColor: selected ? getTone(isDark, "accent").fill : p.surface,
        opacity: pressed ? 0.85 : 1,
      })}
    >
      <View
        className="h-5 w-5 items-center justify-center rounded-full"
        style={{ borderWidth: selected ? 0 : 1.5, borderColor: p.separator, backgroundColor: selected ? p.accent : "transparent" }}
      >
        {selected ? <Icon name="checkmark" android="check" size={12} weight="bold" color={p.accentForeground} /> : null}
      </View>
      <View className="min-w-0 flex-1">
        <Text type="body" weight="semibold" className="text-foreground" numberOfLines={1}>
          {title}
        </Text>
        {detail ? (
          <Text type="body-xs" color="muted" className="mt-0.5">
            {detail}
          </Text>
        ) : null}
      </View>
      {value ? (
        <Text type="body" weight="semibold" className="text-foreground tabular-nums">
          {value}
        </Text>
      ) : null}
    </Pressable>
  );
}
