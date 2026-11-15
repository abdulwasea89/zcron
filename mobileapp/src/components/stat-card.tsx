import React from "react";
import { View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import type { IconName } from "@/components/icon";
import { Icon } from "@/components/icon";
import { fonts, getPalette, getPastel, radius, type Pastel, type Tone } from "@/lib/theme";

interface StatCardProps {
  label: string;
  value: string | number;
  icon?: IconName;
  /** Material Symbol name for Android/web when `icon` has no cross-platform pair. */
  android?: string;
  /** Status tone colors the figure (warning/danger/success). */
  tone?: Tone;
  /** Soft tile color. Defaults by tone; pass explicitly to identify a metric. */
  pastel?: Pastel;
  hint?: string;
  /** Kept for call-site compatibility; values always render immediately. */
  animate?: boolean;
  /** Formatter for a numeric `value` (e.g. `money`). */
  format?: (n: number) => string;
  /** Kept for call-site compatibility. */
  wide?: boolean;
}

const TONE_PASTEL: Record<Tone, Pastel> = { accent: "mint", success: "mint", warning: "peach", danger: "peach", info: "sky", neutral: "sky" };

/**
 * Metric tile — a soft pastel block (no border, no shadow) with a small label,
 * a large figure and an icon disc. Pastels identify the metric; status still
 * reads from the hint text, never from color alone.
 */
export function StatCard({ label, value, icon, android, tone = "neutral", pastel, hint, format }: StatCardProps) {
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  const t = getPastel(isDark, pastel ?? TONE_PASTEL[tone]);
  const display = typeof value === "number" && format ? format(value) : String(value);

  return (
    <View
      accessible
      accessibilityLabel={`${label}: ${display}${hint ? `. ${hint}` : ""}`}
      className="min-h-[108px] min-w-0 flex-1 justify-between p-3.5"
      style={{ backgroundColor: t.fill, borderRadius: radius.lg, borderCurve: "continuous" }}
    >
      <View className="flex-row items-start justify-between gap-2">
        <Text type="body-sm" weight="medium" className="flex-1" style={{ color: t.ink }} numberOfLines={2}>{label}</Text>
        {icon ? (
          <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.7)" }}>
            <Icon name={icon} android={android} size={13} color={t.ink} weight="semibold" />
          </View>
        ) : null}
      </View>
      <View>
        <Text maxFontSizeMultiplier={1.15} style={{ fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.5, color: tone === "danger" ? p.danger : t.ink, fontVariant: ["tabular-nums"] }} numberOfLines={1} adjustsFontSizeToFit>
          {display}
        </Text>
        {hint ? <Text type="body-xs" style={{ color: t.ink, opacity: 0.8 }}>{hint}</Text> : null}
      </View>
    </View>
  );
}
