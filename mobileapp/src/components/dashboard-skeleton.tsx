import React from "react";
import { View } from "react-native";
import { Skeleton } from "heroui-native";

type Variant = "home" | "list" | "cards" | "detail" | "revenue";

function Block({ className, style }: { className: string; style?: object }) {
  return <Skeleton variant="pulse" className={`bg-surface-tertiary ${className}`} style={style} />;
}

/** A white card holding `n` avatar + two-line rows — lists, notifications, members. */
function RowsCard({ n }: { n: number }) {
  return (
    <View className="overflow-hidden rounded-2xl bg-surface">
      {Array.from({ length: n }, (_, i) => (
        <View key={i} className={`flex-row items-center gap-3 px-4 py-3.5 ${i > 0 ? "border-t border-border" : ""}`}>
          <Block className="h-9 w-9 rounded-full" />
          <View className="flex-1 gap-2">
            <Block className="h-3 w-1/2 rounded-full" />
            <Block className="h-2.5 w-1/3 rounded-full" />
          </View>
          <Block className="h-5 w-14 rounded-full" />
        </View>
      ))}
    </View>
  );
}

/** A review card: name + amount, a status line, and an action row. */
function ActionCard() {
  return (
    <View className="overflow-hidden rounded-2xl bg-surface">
      <View className="gap-2.5 p-4">
        <View className="flex-row justify-between">
          <Block className="h-3.5 w-2/5 rounded-full" />
          <Block className="h-3.5 w-16 rounded-full" />
        </View>
        <Block className="h-2.5 w-3/5 rounded-full" />
        <Block className="mt-1 h-5 w-28 rounded-full" />
      </View>
      <View className="flex-row gap-2 border-t border-border px-3 py-2.5">
        <Block className="h-[42px] flex-1 rounded-full" />
        <Block className="h-[42px] flex-1 rounded-full" />
      </View>
    </View>
  );
}

/**
 * Loading placeholders shaped like the screen that's about to appear, so the
 * layout doesn't jump when data lands. Pick the variant matching the page:
 * - `home`: hero card, two metric tiles, quick-action grid (dashboards)
 * - `list`: rows in one card (notifications, members, tasks, devices)
 * - `cards`: stacked action cards (receipts, approvals)
 * - `detail`: summary card + rows (payments, pay, member profile)
 * - `revenue`: hero, chart, bars
 */
export function DashboardSkeleton({ variant = "home" }: { variant?: Variant }) {
  if (variant === "list") {
    return <RowsCard n={7} />;
  }
  if (variant === "cards") {
    return (
      <View className="gap-3">
        <Block className="h-3 w-40 rounded-full" />
        <ActionCard />
        <ActionCard />
        <ActionCard />
      </View>
    );
  }
  if (variant === "detail") {
    return (
      <View className="gap-6">
        <Block className="h-40 w-full rounded-[30px]" />
        <View className="gap-2.5">
          <Block className="h-3.5 w-32 rounded-full" />
          <RowsCard n={4} />
        </View>
      </View>
    );
  }
  if (variant === "revenue") {
    return (
      <View className="gap-6">
        <Block className="h-44 w-full rounded-[30px]" />
        <View className="gap-3 rounded-2xl bg-surface p-4">
          <Block className="h-3.5 w-36 rounded-full" />
          <View className="h-36 flex-row items-end gap-3 pt-2">
            {[60, 90, 40, 75].map((h, i) => <Block key={i} className="flex-1 rounded-lg" style={{ height: `${h}%` }} />)}
          </View>
        </View>
        <View className="gap-3 rounded-2xl bg-surface p-4">
          {[0, 1, 2].map((i) => (
            <View key={i} className="gap-2">
              <View className="flex-row justify-between"><Block className="h-3 w-24 rounded-full" /><Block className="h-3 w-16 rounded-full" /></View>
              <Block className="h-2 w-full rounded-full" />
            </View>
          ))}
        </View>
      </View>
    );
  }
  // home
  return (
    <View className="gap-6 pb-4">
      <Block className="h-48 w-full rounded-[30px]" />
      <View className="gap-2.5">
        <Block className="h-3.5 w-36 rounded-full" />
        <View className="flex-row gap-3">
          <Block className="h-[108px] flex-1 rounded-2xl" />
          <Block className="h-[108px] flex-1 rounded-2xl" />
        </View>
      </View>
      <View className="gap-2.5">
        <Block className="h-3.5 w-28 rounded-full" />
        <View className="flex-row gap-3">
          <Block className="h-24 flex-1 rounded-2xl" />
          <Block className="h-24 flex-1 rounded-2xl" />
        </View>
      </View>
    </View>
  );
}
