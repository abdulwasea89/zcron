import React, { useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Text } from "@/components/ui/text";
import { usePalette } from "@/hooks/use-palette";

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

const sameDay = (a: Date, b: Date) => a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

/**
 * A tap-only month calendar: arrows to change month, a 7-column grid of days.
 * No scroll wheels, so it never fights a sheet's drag gesture. Days before
 * `minimumDate` are disabled; today is ringed; the selected day is filled.
 */
export function MonthCalendar({ value, onChange, minimumDate }: {
  value: Date | null;
  onChange: (day: Date) => void;
  minimumDate?: Date;
}) {
  const p = usePalette();
  const today = new Date();
  const [month, setMonth] = useState(() => {
    const d = value ?? today;
    return new Date(d.getFullYear(), d.getMonth(), 1);
  });

  const min = minimumDate ? new Date(minimumDate.getFullYear(), minimumDate.getMonth(), minimumDate.getDate()) : null;
  const first = month.getDay();
  const days = new Date(month.getFullYear(), month.getMonth() + 1, 0).getDate();
  const cells: (Date | null)[] = [
    ...Array.from({ length: first }, () => null),
    ...Array.from({ length: days }, (_, i) => new Date(month.getFullYear(), month.getMonth(), i + 1)),
  ];
  while (cells.length % 7) cells.push(null);
  const canGoBack = !min || new Date(month.getFullYear(), month.getMonth(), 0) >= min;
  const title = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });

  return (
    <View>
      <View className="mb-2 flex-row items-center justify-between">
        <Text type="body-sm" weight="semibold" className="text-foreground" accessibilityRole="header">{title}</Text>
        <View className="flex-row">
          <Pressable disabled={!canGoBack} onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() - 1, 1))} accessibilityRole="button" accessibilityLabel="Previous month" hitSlop={6} className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-secondary" style={{ opacity: canGoBack ? 1 : 0.3 }}>
            <Ionicons name="chevron-back" size={18} color={p.foreground} />
          </Pressable>
          <Pressable onPress={() => setMonth(new Date(month.getFullYear(), month.getMonth() + 1, 1))} accessibilityRole="button" accessibilityLabel="Next month" hitSlop={6} className="h-9 w-9 items-center justify-center rounded-full active:bg-surface-secondary">
            <Ionicons name="chevron-forward" size={18} color={p.foreground} />
          </Pressable>
        </View>
      </View>
      <View className="flex-row">
        {WEEKDAYS.map((d, i) => <Text key={i} type="body-xs" className="flex-1 text-center text-muted">{d}</Text>)}
      </View>
      <View className="mt-1 flex-row flex-wrap">
        {cells.map((d, i) => {
          if (!d) return <View key={i} style={{ width: `${100 / 7}%`, height: 40 }} />;
          const disabled = !!min && d < min;
          const selected = !!value && sameDay(d, value);
          const isToday = sameDay(d, today);
          return (
            <View key={i} style={{ width: `${100 / 7}%`, height: 40 }} className="items-center justify-center">
              <Pressable
                disabled={disabled}
                onPress={() => onChange(d)}
                accessibilityRole="button"
                accessibilityState={{ selected, disabled }}
                accessibilityLabel={d.toDateString()}
                className="h-9 w-9 items-center justify-center rounded-full"
                style={{ backgroundColor: selected ? p.ink : "transparent", borderWidth: isToday && !selected ? 1 : 0, borderColor: p.separator }}
              >
                <Text type="body-sm" weight={selected ? "semibold" : "medium"} style={{ color: selected ? p.inkForeground : disabled ? p.placeholder : p.foreground, opacity: disabled ? 0.5 : 1 }}>{d.getDate()}</Text>
              </Pressable>
            </View>
          );
        })}
      </View>
    </View>
  );
}
