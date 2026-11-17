import React from "react";
import { View, useColorScheme } from "react-native";
import { Text } from "@/components/ui/text";
import { Icon } from "@/components/icon";
import { PressableScale } from "@/components/motion";
import { formatDay, formatTime } from "@/lib/format";
import { fonts, getPastel, pastelFor, radius } from "@/lib/theme";
import type { ClassSessionOut } from "@/types/api";

interface ClassCardProps {
  session: ClassSessionOut;
  booked?: boolean;
  /** Show the day as well as the time (cross-day rails). */
  showDay?: boolean;
  onPress: () => void;
  width?: number;
}

/**
 * A class as a soft pastel card: time up top, the class name large, and
 * capacity at the foot. Each class keeps a stable pastel (hashed from its
 * title) so the same class is recognisable across days. Capacity and booking
 * state are always written out, not implied by color.
 */
export function ClassCard({ session: s, booked = false, showDay = false, onPress, width }: ClassCardProps) {
  const isDark = useColorScheme() === "dark";
  const t = getPastel(isDark, pastelFor(s.title));
  const left = Math.max(0, s.capacity - s.booked_count);
  const full = left === 0;
  const fill = s.capacity > 0 ? Math.min(100, Math.round((s.booked_count / s.capacity) * 100)) : 100;
  const status = booked ? "You’re booked" : full ? "Class full" : `${left} spot${left === 1 ? "" : "s"} left`;

  return (
    <PressableScale
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${s.title}, ${showDay ? `${formatDay(s.starts_at)}, ` : ""}${formatTime(s.starts_at)}. ${status}`}
      accessibilityHint="Opens booking details"
      scale={0.97}
      style={width ? { width } : undefined}
    >
      {/* In a rail (fixed width) every card gets the same height too, so the
          row reads as an even set whatever the title length. */}
      <View className="justify-between p-3.5" style={{ height: width ? 150 : undefined, minHeight: 128, backgroundColor: t.fill, borderRadius: radius.lg, borderCurve: "continuous", opacity: full && !booked ? 0.72 : 1 }}>
        <View className="flex-row items-center justify-between gap-2">
          <View className="rounded-full px-2.5 py-1" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.10)" : "rgba(255,255,255,0.7)" }}>
            <Text type="body-xs" weight="semibold" style={{ color: t.ink }}>
              {showDay ? `${formatDay(s.starts_at)} · ` : ""}{formatTime(s.starts_at)}
            </Text>
          </View>
          {booked ? (
            <View className="h-7 w-7 items-center justify-center rounded-full" style={{ backgroundColor: t.ink }}>
              <Icon name="checkmark" android="check" size={13} weight="bold" color={t.fill} />
            </View>
          ) : null}
        </View>
        <Text numberOfLines={2} maxFontSizeMultiplier={1.15} style={{ fontFamily: fonts.bold, fontSize: 17, lineHeight: 22, letterSpacing: -0.4, color: t.ink, marginTop: 10 }}>
          {s.title}
        </Text>
        <View className="mt-3 gap-1.5">
          <View className="h-1.5 overflow-hidden rounded-full" style={{ backgroundColor: isDark ? "rgba(255,255,255,0.12)" : "rgba(255,255,255,0.75)" }} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
            <View className="h-full rounded-full" style={{ width: `${fill}%`, backgroundColor: t.ink }} />
          </View>
          <Text type="body-xs" weight="medium" style={{ color: t.ink }}>{status}</Text>
        </View>
      </View>
    </PressableScale>
  );
}
