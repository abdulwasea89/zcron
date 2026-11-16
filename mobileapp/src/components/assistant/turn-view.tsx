import React, { useEffect, useState } from "react";
import { Pressable, View } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import Animated, { Easing, FadeIn, useAnimatedStyle, useReducedMotion, useSharedValue, withRepeat, withTiming } from "react-native-reanimated";

import { Text } from "@/components/ui/text";
import { MarkdownText } from "@/components/markdown-text";
import { usePalette } from "@/hooks/use-palette";
import { elevation, summaryPalette } from "@/lib/theme";
import type { AssistantRef, Turn } from "@/stores/assistant-store";

/** Long messages collapse to this many lines with a "Show more" toggle. */
const COLLAPSED_LINES = 6;
const isLong = (text: string) => text.length > 320 || text.split("\n").length > COLLAPSED_LINES;

const REF_ICON: Record<AssistantRef["kind"], keyof typeof Ionicons.glyphMap> = {
  member: "person-outline", plan: "pricetag-outline", class: "calendar-outline", receipt: "receipt-outline", task: "checkbox-outline",
};

function UserBubble({ text, refs }: { text: string; refs?: AssistantRef[] }) {
  const p = usePalette();
  const long = isLong(text);
  const [open, setOpen] = useState(false);
  return (
    <View className="max-w-[85%] items-end gap-1.5 self-end">
    {refs?.length ? (
      <View className="flex-row flex-wrap justify-end gap-1.5">
        {refs.map((r) => (
          <View key={r.id} className="h-7 flex-row items-center gap-1 rounded-full bg-surface-secondary px-2.5">
            <Ionicons name={REF_ICON[r.kind]} size={12} color={p.muted} />
            <Text type="body-xs" weight="medium" className="text-foreground" numberOfLines={1} style={{ maxWidth: 180 }}>{r.label}</Text>
          </View>
        ))}
      </View>
    ) : null}
    <Animated.View entering={FadeIn.duration(160)} className="rounded-[20px] rounded-br-md px-3.5 py-2.5" style={{ backgroundColor: p.ink }}>
      <Text type="body-sm" selectable numberOfLines={long && !open ? COLLAPSED_LINES : undefined} style={{ color: p.inkForeground }}>{text}</Text>
      {long ? (
        <Pressable onPress={() => setOpen((o) => !o)} accessibilityRole="button" hitSlop={8} className="mt-1.5 self-start active:opacity-60">
          <Text type="body-xs" weight="semibold" style={{ color: p.inkForeground, opacity: 0.7 }}>{open ? "Show less" : "Show more"}</Text>
        </Pressable>
      ) : null}
    </Animated.View>
    </View>
  );
}

/** "Thinking…" — the label breathes softly while the assistant works. */
function Status({ text }: { text: string }) {
  const reduce = useReducedMotion();
  const pulse = useSharedValue(1);
  useEffect(() => {
    if (!reduce) pulse.value = withRepeat(withTiming(0.45, { duration: 800, easing: Easing.inOut(Easing.quad) }), -1, true);
  }, [reduce, pulse]);
  const style = useAnimatedStyle(() => ({ opacity: pulse.value }));
  return (
    <Animated.View entering={FadeIn.duration(140)} className="flex-row items-center gap-2 self-start py-1" accessibilityLabel={text}>
      <Ionicons name="sparkles" size={13} color={summaryPalette.glowB} />
      <Animated.View style={style}>
        <Text type="body-sm" weight="medium" className="text-muted">{text}</Text>
      </Animated.View>
    </Animated.View>
  );
}

/** One message in the chat: the owner's bubble, or the assistant's streamed answer with its extras. */
export function TurnView({ turn, isLast, busy, onDecide, onRate }: {
  turn: Turn; isLast: boolean; busy: boolean; onDecide: (approved: boolean) => void; onRate: (v: "up" | "down") => void;
}) {
  const p = usePalette();

  if (turn.role === "user") return <UserBubble text={turn.text} refs={turn.refs} />;

  return (
    <View className="gap-2" accessibilityLiveRegion={turn.streaming ? "polite" : "none"}>
      {turn.status ? <Status text={turn.status} /> : null}
      {turn.text ? <MarkdownText>{turn.text}</MarkdownText> : null}

      {turn.proposal ? (
        <View className="gap-3 rounded-2xl bg-surface p-4" style={[{ borderWidth: 1, borderColor: p.border }, elevation.card]}>
          <View className="flex-row items-center gap-2">
            <Ionicons name="shield-checkmark-outline" size={18} color={p.accent} />
            <Text type="body-sm" weight="semibold" className="text-foreground">Needs your approval</Text>
          </View>
          <Text type="body-sm" className="text-foreground">{turn.proposal.summary}</Text>
          <View className="flex-row gap-2">
            <Pressable disabled={busy} onPress={() => onDecide(true)} accessibilityRole="button" className="h-10 flex-1 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
              <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Approve</Text>
            </Pressable>
            <Pressable disabled={busy} onPress={() => onDecide(false)} accessibilityRole="button" className="h-10 flex-1 items-center justify-center rounded-full bg-surface-secondary active:opacity-80">
              <Text type="body-sm" weight="semibold" className="text-foreground">Decline</Text>
            </Pressable>
          </View>
        </View>
      ) : null}

      {turn.error ? (
        <View className="flex-row items-start gap-2 rounded-2xl p-3" style={{ backgroundColor: p.surfaceSecondary }}>
          <Ionicons name="alert-circle-outline" size={18} color={p.danger} />
          <Text type="body-sm" className="flex-1 text-foreground">{turn.error}</Text>
        </View>
      ) : null}

      {turn.sources?.length ? (
        <View className="flex-row flex-wrap gap-1.5">
          {turn.sources.slice(0, 4).map((s) => (
            <View key={s} className="rounded-full bg-surface-secondary px-2.5 py-1">
              <Text type="body-xs" className="text-muted">{s}</Text>
            </View>
          ))}
        </View>
      ) : null}

      {!turn.streaming && turn.id && turn.text && !(isLast && busy) ? (
        <View className="-ml-2 flex-row">
          {(["up", "down"] as const).map((v) => (
            <Pressable key={v} onPress={() => onRate(v)} hitSlop={6} accessibilityRole="button" accessibilityLabel={v === "up" ? "Good answer" : "Bad answer"} accessibilityState={{ selected: turn.feedback === v }} className="h-8 w-8 items-center justify-center rounded-full active:opacity-60">
              <Ionicons name={turn.feedback === v ? (v === "up" ? "thumbs-up" : "thumbs-down") : (v === "up" ? "thumbs-up-outline" : "thumbs-down-outline")} size={15} color={turn.feedback === v ? p.foreground : p.muted} />
            </Pressable>
          ))}
        </View>
      ) : null}
    </View>
  );
}
