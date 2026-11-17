import React, { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, StyleSheet, TextInput, View, useColorScheme, useWindowDimensions } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/text";
import { getPalette } from "@/lib/theme";
import { timeAgo } from "@/lib/format";
import { useGet } from "@/hooks/use-api";
import { useAssistantStore, type AssistantRef } from "@/stores/assistant-store";

type IconName = keyof typeof Ionicons.glyphMap;

const ENTER = { duration: 300, easing: Easing.bezier(0.2, 0, 0, 1) };
const EXIT = { duration: 220, easing: Easing.bezier(0.4, 0, 1, 1) };
const SNAP = { duration: 260, easing: Easing.bezier(0.2, 0, 0, 1) };

/** Things you can point the assistant at: where to list them and how to name each one. */
interface Source {
  kind: AssistantRef["kind"];
  icon: IconName;
  label: string;
  path: string;
  toItem: (row: Record<string, unknown>) => { id: string; label: string; detail?: string };
}
const str = (v: unknown) => (typeof v === "string" ? v : v == null ? "" : String(v));
const SOURCES: Source[] = [
  { kind: "member", icon: "people-outline", label: "Members", path: "/members?role=member",
    toItem: (r) => ({ id: str(r.member_id), label: str(r.display_name || r.full_name || r.email), detail: str(r.member_status).replace(/_/g, " ") }) },
  { kind: "plan", icon: "pricetag-outline", label: "Plans", path: "/plans",
    toItem: (r) => ({ id: str(r.id), label: str(r.name), detail: r.price != null ? `${str(r.currency ?? "")} ${str(r.price)}`.trim() : undefined }) },
  { kind: "class", icon: "calendar-outline", label: "Classes", path: "/classes",
    toItem: (r) => ({ id: str(r.id), label: str(r.title), detail: r.starts_at ? new Date(str(r.starts_at)).toLocaleString(undefined, { weekday: "short", hour: "numeric", minute: "2-digit" }) : undefined }) },
  { kind: "receipt", icon: "receipt-outline", label: "Receipts", path: "/receipts/review-queue",
    toItem: (r) => ({ id: str(r.id), label: `Receipt from ${str(r.extracted_payer) || "unknown payer"}`, detail: r.extracted_amount != null ? str(r.extracted_amount) : undefined }) },
  { kind: "task", icon: "checkbox-outline", label: "Tasks", path: "/staff/tasks",
    toItem: (r) => ({ id: str(r.id), label: str(r.title), detail: r.done ? "Done" : "Open" }) },
];

/** Searchable list of one kind of record; tapping one attaches it to the next message. */
function RefPicker({ source, onBack, onPick }: { source: Source; onBack: () => void; onPick: (ref: AssistantRef) => void }) {
  const p = getPalette(useColorScheme() === "dark");
  const list = useGet<Record<string, unknown>[]>(source.path);
  const attached = useAssistantStore((s) => s.refs);
  const [q, setQ] = useState("");
  const items = (list.data ?? []).map(source.toItem).filter((it) => it.id && it.label.toLowerCase().includes(q.trim().toLowerCase()));
  return (
    <Animated.View entering={FadeIn.duration(160)} className="flex-1 px-3">
      <View className="mb-2 flex-row items-center gap-2 px-1">
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel="Back" hitSlop={8} className="h-10 w-8 justify-center active:opacity-60">
          <Ionicons name="arrow-back" size={20} color={p.foreground} />
        </Pressable>
        <Text type="body" weight="semibold" className="flex-1 text-foreground">{source.label}</Text>
      </View>
      <View className="mx-1 mb-2 h-10 flex-row items-center gap-2 rounded-full px-3.5" style={{ backgroundColor: p.surfaceSecondary }}>
        <Ionicons name="search" size={15} color={p.muted} />
        <TextInput value={q} onChangeText={setQ} placeholder={`Search ${source.label.toLowerCase()}`} placeholderTextColor={p.placeholder} accessibilityLabel={`Search ${source.label}`} style={{ flex: 1, fontSize: 14, color: p.foreground, paddingVertical: 0 }} />
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingBottom: 24 }}>
        {list.loading && !list.data ? (
          <View className="py-8"><ActivityIndicator color={p.muted} /></View>
        ) : list.forbidden ? (
          <Text type="body-sm" className="px-2 py-6 text-center text-muted">You don’t have access to {source.label.toLowerCase()}.</Text>
        ) : items.length === 0 ? (
          <Text type="body-sm" className="px-2 py-6 text-center text-muted">{q ? "Nothing matches." : `No ${source.label.toLowerCase()} yet.`}</Text>
        ) : items.slice(0, 60).map((it) => {
          const on = attached.some((r) => r.id === it.id);
          return (
            <Pressable key={it.id} onPress={() => onPick({ kind: source.kind, id: it.id, label: it.label })} accessibilityRole="button" accessibilityState={{ selected: on }} className="min-h-[48px] flex-row items-center gap-3 rounded-xl px-3 active:bg-surface-secondary">
              <View className="min-w-0 flex-1">
                <Text type="body-sm" className="text-foreground" numberOfLines={1}>{it.label}</Text>
                {it.detail ? <Text type="body-xs" className="text-muted" numberOfLines={1}>{it.detail}</Text> : null}
              </View>
              <Ionicons name={on ? "checkmark-circle" : "add-circle-outline"} size={20} color={on ? p.foreground : p.muted} />
            </Pressable>
          );
        })}
      </ScrollView>
    </Animated.View>
  );
}

/**
 * The assistant's "+" sheet, as in Shopify's Sidekick: a floating card with
 * three quick actions, then rows for each kind of record (members, plans,
 * classes, receipts, tasks) — pick one to attach it to your next message.
 * Drag it up to expand it edge to edge (recent chats appear below); drag down
 * to shrink it, and again to close.
 */
export function AssistantMenu({ open, onClose }: { open: boolean; onClose: () => void }) {
  const isDark = useColorScheme() === "dark";
  const p = getPalette(isDark);
  const insets = useSafeAreaInsets();
  const { height: screenH } = useWindowDimensions();
  const reduce = useReducedMotion();

  const briefing = useAssistantStore((s) => s.briefing);
  const openSheet = useAssistantStore((s) => s.openSheet);
  const newChat = useAssistantStore((s) => s.newChat);
  const addRef = useAssistantStore((s) => s.addRef);
  const loadHistory = useAssistantStore((s) => s.loadHistory);
  const openConversation = useAssistantStore((s) => s.openConversation);
  const history = useAssistantStore((s) => s.history);

  const [mounted, setMounted] = useState(open);
  const [topic, setTopic] = useState<string | null>(null);

  const sheetBg = isDark ? p.surface : p.background;
  const tileBg = isDark ? p.surfaceSecondary : p.surface;
  const compactH = Math.min(Math.round(screenH * 0.6), 470);
  const fullH = screenH - insets.top - 8;
  const restBottom = insets.bottom + 8;

  const progress = useSharedValue(0); // 0 floating card · 1 full sheet
  const offset = useSharedValue(compactH + restBottom); // slide in/out + dismiss drag
  const start = useSharedValue(0);
  const dim = useSharedValue(0);

  useEffect(() => {
    if (open) {
      setMounted(true);
      setTopic(null);
      loadHistory();
      progress.value = 0;
      offset.value = compactH + restBottom;
      offset.value = withTiming(0, reduce ? { duration: 0 } : ENTER);
      dim.value = withTiming(1, reduce ? { duration: 0 } : ENTER);
    } else if (mounted) {
      const gone = () => setMounted(false);
      dim.value = withTiming(0, reduce ? { duration: 0 } : EXIT);
      offset.value = withTiming(fullH, reduce ? { duration: 0 } : EXIT, (f) => { if (f) runOnJS(gone)(); });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  const range = Math.max(1, fullH - compactH);
  const pan = Gesture.Pan()
    .activeOffsetY([-8, 8])
    .onStart(() => { start.value = progress.value; })
    .onUpdate((e) => {
      if (start.value === 0 && e.translationY > 0) {
        offset.value = e.translationY; // pulling the card down: on its way out
      } else {
        offset.value = 0;
        progress.value = Math.min(1, Math.max(0, start.value - e.translationY / range));
      }
    })
    .onEnd((e) => {
      if (start.value === 0 && e.translationY > 0) {
        if (e.translationY > 90 || e.velocityY > 800) runOnJS(onClose)();
        else offset.value = withTiming(0, SNAP);
        return;
      }
      const target = e.velocityY < -500 ? 1 : e.velocityY > 500 ? 0 : progress.value > 0.5 ? 1 : 0;
      progress.value = withTiming(target, SNAP);
    });

  const sheetStyle = useAnimatedStyle(() => {
    const r = interpolate(progress.value, [0, 1], [28, 0]);
    const side = interpolate(progress.value, [0, 1], [12, 0]);
    return {
      left: side,
      right: side,
      bottom: interpolate(progress.value, [0, 1], [restBottom, 0]),
      height: interpolate(progress.value, [0, 1], [compactH, fullH]),
      borderBottomLeftRadius: r,
      borderBottomRightRadius: r,
      transform: [{ translateY: offset.value }],
    };
  });
  const dimStyle = useAnimatedStyle(() => ({ opacity: dim.value * 0.4 }));

  if (!mounted) return null;

  const run = (action: () => void) => { onClose(); action(); };
  const current = SOURCES.find((t) => t.kind === topic);

  const row = (key: string, icon: IconName, label: string, onPress: () => void, trailing?: React.ReactNode) => (
    <Pressable key={key} onPress={onPress} accessibilityRole="button" className="min-h-[50px] flex-row items-center gap-3.5 rounded-xl px-3 active:bg-surface-secondary">
      <Ionicons name={icon} size={21} color={p.foreground} />
      <Text type="body" className="flex-1 text-foreground" numberOfLines={1}>{label}</Text>
      {trailing ?? <Ionicons name="chevron-forward" size={18} color={p.muted} />}
    </Pressable>
  );

  return (
    <View pointerEvents="box-none" style={StyleSheet.absoluteFill}>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#000" }, dimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityRole="button" accessibilityLabel="Close menu" />
      </Animated.View>

      <GestureDetector gesture={pan}>
        <Animated.View
          accessibilityViewIsModal
          className="absolute overflow-hidden rounded-t-[28px]"
          style={[{ backgroundColor: sheetBg, borderWidth: isDark ? 1 : 0, borderColor: p.border, shadowColor: "#000", shadowOpacity: 0.18, shadowRadius: 24, shadowOffset: { width: 0, height: 8 }, elevation: 16 }, sheetStyle]}
        >
          <View className="items-center pb-3 pt-2.5">
            <View className="h-1 w-9 rounded-full" style={{ backgroundColor: p.separator }} />
          </View>

          {current ? (
            <RefPicker key={current.kind} source={current} onBack={() => setTopic(null)} onPick={(ref) => { addRef(ref); onClose(); }} />
          ) : (
            <Animated.View key="home" entering={FadeIn.duration(160)}>
              <View className="flex-row gap-2.5 px-4">
                {([
                  { icon: "sparkles-outline", label: "Briefing", onPress: () => run(briefing) },
                  { icon: "time-outline", label: "History", onPress: () => run(() => openSheet("history")) },
                  { icon: "create-outline", label: "New chat", onPress: () => run(newChat) },
                ] as { icon: IconName; label: string; onPress: () => void }[]).map((t) => (
                  <Pressable key={t.label} onPress={t.onPress} accessibilityRole="button" className="h-[76px] flex-1 items-center justify-center gap-1.5 rounded-2xl active:opacity-70" style={{ backgroundColor: tileBg }}>
                    <Ionicons name={t.icon} size={21} color={p.foreground} />
                    <Text type="body-sm" className="text-foreground">{t.label}</Text>
                  </Pressable>
                ))}
              </View>

              <View className="mt-3 px-3">
                <Text type="body-xs" weight="semibold" className="mb-1 px-3 text-muted">Add a reference</Text>
                {SOURCES.map((t) => row(t.kind, t.icon, t.label, () => { setTopic(t.kind); progress.value = withTiming(1, SNAP); }))}
              </View>

              {(history ?? []).length > 0 ? (
                <View className="mx-4 mt-3 border-t pt-3" style={{ borderColor: p.border }}>
                  <Text type="body-xs" weight="semibold" className="mb-1 px-0.5 text-muted">Recent chats</Text>
                  {(history ?? []).slice(0, 4).map((c) => (
                    <Pressable key={c.id} onPress={() => run(() => { openSheet("chat"); openConversation(c); })} accessibilityRole="button" className="min-h-[46px] flex-row items-center gap-3.5 active:opacity-60">
                      <Ionicons name="chatbubbles-outline" size={20} color={p.foreground} />
                      <Text type="body-sm" className="flex-1 text-foreground" numberOfLines={1}>{c.title || "Untitled chat"}</Text>
                      <Text type="body-xs" className="text-muted">{timeAgo(c.last_message_at)}</Text>
                    </Pressable>
                  ))}
                </View>
              ) : null}
            </Animated.View>
          )}
        </Animated.View>
      </GestureDetector>
    </View>
  );
}
