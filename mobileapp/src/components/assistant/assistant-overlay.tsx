import React, { useEffect, useMemo, useRef, useState } from "react";
import type { TextInputInstance, ScrollViewInstance } from "react-native";
import {
  ActivityIndicator,
  BackHandler,
  Keyboard,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  TextInput,
  View,
  useWindowDimensions,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { Gesture, GestureDetector } from "react-native-gesture-handler";
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  interpolate,
  runOnJS,
  useAnimatedStyle,
  useReducedMotion,
  useSharedValue,
  withTiming,
  type SharedValue,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { Text } from "@/components/ui/text";
import { TurnView } from "@/components/assistant/turn-view";
import { AssistantMenu } from "@/components/assistant/assistant-menu";
import { usePalette } from "@/hooks/use-palette";
import { useDisplayName } from "@/hooks/use-display-name";
import { useKeyboardHeight } from "@/hooks/use-keyboard";
import { timeAgo } from "@/lib/format";
import { fonts, space, summaryPalette } from "@/lib/theme";
import type { Conversation } from "@/lib/assistant";
import { useAssistantStore, type AssistantRef, type AssistantStage } from "@/stores/assistant-store";
import { useAuthStore } from "@/stores/auth-store";

/* ------------------------------------------------------------------------ */
/* Motion: short, eased, no overshoot.                                       */
/* ------------------------------------------------------------------------ */

const ENTER = { duration: 280, easing: Easing.bezier(0.2, 0, 0, 1) };
const EXIT = { duration: 200, easing: Easing.bezier(0.4, 0, 1, 1) };
const QUICK = { duration: 160, easing: Easing.bezier(0.2, 0, 0, 1) };

/** Gap between the bar and the home indicator; matches the dock. */
const GAP = 12;
const BAR_HEIGHT = 52;
const SIDE = 12;

/** Web: one-row textarea without the browser focus ring or resize handle. */
const WEB_INPUT = Platform.OS === "web" ? ({ outlineStyle: "none", resize: "none" } as object) : null;

const REF_ICON: Record<AssistantRef["kind"], keyof typeof Ionicons.glyphMap> = {
  member: "person-outline", plan: "pricetag-outline", class: "calendar-outline", receipt: "receipt-outline", task: "checkbox-outline",
};

const SUGGESTIONS = [
  { icon: "trending-up-outline", text: "How did revenue do this week?" },
  { icon: "people-outline", text: "Which members are at risk of leaving?" },
  { icon: "receipt-outline", text: "Summarize receipts waiting for review" },
  { icon: "calendar-outline", text: "Which classes are filling up?" },
] as const;

/* ------------------------------------------------------------------------ */
/* Composer — one input that lives through every stage.                       */
/* ------------------------------------------------------------------------ */

function Composer({ inputRef, menuOpen, onToggleMenu, onCloseMenu }: {
  inputRef: React.RefObject<TextInputInstance | null>;
  menuOpen: boolean;
  onToggleMenu: () => void;
  onCloseMenu: () => void;
}) {
  const p = usePalette();
  const busy = useAssistantStore((s) => s.busy);
  const ask = useAssistantStore((s) => s.ask);
  const stop = useAssistantStore((s) => s.stop);
  const refs = useAssistantStore((s) => s.refs);
  const removeRef = useAssistantStore((s) => s.removeRef);
  const [draft, setDraft] = useState("");
  const canSend = (draft.trim().length > 0 || refs.length > 0) && !busy;
  const active = busy || canSend;

  const send = () => {
    if (!canSend) return;
    const text = draft;
    setDraft("");
    onCloseMenu();
    ask(text);
  };

  return (
    <View>
    {refs.length ? (
      <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 6, paddingHorizontal: 10, paddingTop: 8 }}>
        {refs.map((r) => (
          <View key={r.id} className="h-7 flex-row items-center gap-1 rounded-full bg-surface-secondary pl-2.5 pr-1">
            <Ionicons name={REF_ICON[r.kind]} size={12} color={p.muted} />
            <Text type="body-xs" weight="medium" className="text-foreground" numberOfLines={1} style={{ maxWidth: 160 }}>{r.label}</Text>
            <Pressable onPress={() => removeRef(r.id)} accessibilityRole="button" accessibilityLabel={`Remove ${r.label}`} hitSlop={8} className="h-5 w-5 items-center justify-center">
              <Ionicons name="close" size={12} color={p.muted} />
            </Pressable>
          </View>
        ))}
      </ScrollView>
    ) : null}
    <View className="flex-row items-end gap-1 px-1.5" style={{ minHeight: BAR_HEIGHT - 2, paddingVertical: 5 }}>
      <Pressable
        onPress={() => { Keyboard.dismiss(); onToggleMenu(); }}
        accessibilityRole="button"
        accessibilityLabel={menuOpen ? "Close menu" : "More options"}
        accessibilityState={{ expanded: menuOpen }}
        className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-secondary"
      >
        <Ionicons name={menuOpen ? "close" : "add"} size={menuOpen ? 21 : 24} color={p.foreground} />
      </Pressable>
      <TextInput
        ref={inputRef}
        value={draft}
        onChangeText={setDraft}
        onFocus={onCloseMenu}
        placeholder="Ask anything about your gym"
        placeholderTextColor={p.placeholder}
        multiline
        maxLength={4000}
        maxFontSizeMultiplier={1.2}
        accessibilityLabel="Message"
        style={[{ flex: 1, fontFamily: fonts.regular, fontSize: 15, lineHeight: 20, color: p.foreground, maxHeight: 112, paddingTop: 10, paddingBottom: 10 }, WEB_INPUT]}
        {...(Platform.OS === "web" ? { rows: 1 } : null)}
      />
      <Pressable
        onPress={() => (busy ? stop() : send())}
        disabled={!active}
        accessibilityRole="button"
        accessibilityLabel={busy ? "Stop answer" : "Send"}
        className="h-10 w-10 items-center justify-center rounded-full"
        style={{ backgroundColor: active ? p.ink : "transparent" }}
      >
        <Ionicons name={busy ? "stop" : "arrow-up"} size={busy ? 14 : 19} color={active ? p.inkForeground : p.muted} />
      </Pressable>
    </View>
    </View>
  );
}

/* ------------------------------------------------------------------------ */
/* Chat history                                                              */
/* ------------------------------------------------------------------------ */

function groupConversations(list: Conversation[]) {
  const start = new Date();
  start.setHours(0, 0, 0, 0);
  const day = 86_400_000;
  const groups: { title: string; items: Conversation[] }[] = [
    { title: "Today", items: [] }, { title: "Yesterday", items: [] }, { title: "Previous 7 days", items: [] }, { title: "Older", items: [] },
  ];
  for (const c of list) {
    // Naive UTC timestamps from the API: read them as UTC, not local time.
    const raw = /T\d{2}:\d{2}(:\d{2}(\.\d+)?)?$/.test(c.last_message_at) ? `${c.last_message_at}Z` : c.last_message_at;
    const t = new Date(raw).getTime();
    const g = t >= start.getTime() ? 0 : t >= start.getTime() - day ? 1 : t >= start.getTime() - 7 * day ? 2 : 3;
    groups[g].items.push(c);
  }
  return groups.filter((g) => g.items.length);
}

/** Past conversations: search, grouped by recency; ⋮ reveals Delete. */
function History({ bottomSpace }: { bottomSpace: number }) {
  const p = usePalette();
  const history = useAssistantStore((s) => s.history);
  const current = useAssistantStore((s) => s.conversationId);
  const openConversation = useAssistantStore((s) => s.openConversation);
  const removeConversation = useAssistantStore((s) => s.removeConversation);
  const newChat = useAssistantStore((s) => s.newChat);
  const [query, setQuery] = useState("");
  const [menuFor, setMenuFor] = useState<string | null>(null);

  const groups = useMemo(() => {
    const q = query.trim().toLowerCase();
    return groupConversations((history ?? []).filter((c) => !q || c.title.toLowerCase().includes(q)));
  }, [history, query]);

  return (
    <Animated.View entering={FadeIn.duration(150)} className="flex-1">
      <View className="mx-4 mb-1 h-10 flex-row items-center gap-2 rounded-full bg-surface-secondary px-3.5">
        <Ionicons name="search" size={16} color={p.muted} />
        <TextInput
          value={query}
          onChangeText={setQuery}
          placeholder="Search chats"
          placeholderTextColor={p.placeholder}
          accessibilityLabel="Search chats"
          style={[{ flex: 1, fontFamily: fonts.regular, fontSize: 14, color: p.foreground, paddingVertical: 0 }, WEB_INPUT]}
        />
      </View>
      <ScrollView contentContainerStyle={{ paddingHorizontal: space.gutter, paddingBottom: bottomSpace }} keyboardShouldPersistTaps="handled" showsVerticalScrollIndicator={false}>
        <Pressable onPress={newChat} accessibilityRole="button" className="min-h-[46px] flex-row items-center gap-3 active:opacity-60">
          <Ionicons name="create-outline" size={18} color={p.foreground} />
          <Text type="body-sm" weight="semibold" className="text-foreground">New chat</Text>
        </Pressable>
        {history === null ? (
          <View className="mt-8 items-center"><ActivityIndicator color={p.muted} /></View>
        ) : groups.length === 0 ? (
          <Text type="body-sm" className="mt-6 text-center text-muted">{query ? "No chats match." : "No chats yet. Ask your first question."}</Text>
        ) : groups.map((g) => (
          <View key={g.title} className="mt-3">
            <Text type="body-xs" weight="semibold" className="mb-1 text-muted">{g.title}</Text>
            {g.items.map((c) => (
              <View key={c.id} className="min-h-[46px] flex-row items-center gap-2">
                <Pressable onPress={() => openConversation(c)} accessibilityRole="button" className="min-w-0 flex-1 flex-row items-center gap-2 py-2 active:opacity-60">
                  <Text type="body-sm" weight={c.id === current ? "semibold" : "medium"} numberOfLines={1} className="flex-1 text-foreground">{c.title || "Untitled chat"}</Text>
                  {menuFor !== c.id ? <Text type="body-xs" className="text-muted">{timeAgo(c.last_message_at)}</Text> : null}
                </Pressable>
                {menuFor === c.id ? (
                  <Animated.View entering={FadeIn.duration(120)}>
                    <Pressable
                      onPress={() => { setMenuFor(null); removeConversation(c.id); }}
                      accessibilityRole="button"
                      accessibilityLabel={`Delete ${c.title}`}
                      className="h-8 flex-row items-center gap-1 rounded-full px-3 active:opacity-70"
                      style={{ backgroundColor: "rgba(229,72,77,0.12)" }}
                    >
                      <Ionicons name="trash-outline" size={14} color={p.danger} />
                      <Text type="body-xs" weight="semibold" style={{ color: p.danger }}>Delete</Text>
                    </Pressable>
                  </Animated.View>
                ) : null}
                <Pressable
                  onPress={() => setMenuFor(menuFor === c.id ? null : c.id)}
                  hitSlop={8}
                  accessibilityRole="button"
                  accessibilityLabel={menuFor === c.id ? "Cancel" : "Chat options"}
                  className="h-8 w-7 items-center justify-center active:opacity-50"
                >
                  <Ionicons name={menuFor === c.id ? "close" : "ellipsis-vertical"} size={16} color={p.muted} />
                </Pressable>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </Animated.View>
  );
}

/* ------------------------------------------------------------------------ */
/* Chat body                                                                 */
/* ------------------------------------------------------------------------ */

/** Empty chat: a short greeting and starter questions. */
function Welcome() {
  const p = usePalette();
  const first = (useDisplayName() ?? "").trim().split(/\s+/)[0];
  const ask = useAssistantStore((s) => s.ask);
  const briefing = useAssistantStore((s) => s.briefing);
  return (
    <Animated.View entering={FadeIn.duration(180)} className="flex-1 justify-end pb-2">
      <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: summaryPalette.background, alignItems: "center", justifyContent: "center" }}>
        <Ionicons name="sparkles" size={19} color={summaryPalette.accent} />
      </View>
      <Text className="mt-4 text-foreground" style={{ fontFamily: fonts.semibold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4 }}>
        {first ? `Hi ${first}, how can I help?` : "How can I help?"}
      </Text>
      <Text type="body-sm" className="mt-1 text-muted">Ask about revenue, members, classes, receipts or staff. I’ll check with you before changing anything.</Text>
      <View className="mt-5 gap-2">
        <Pressable onPress={briefing} accessibilityRole="button" className="min-h-[44px] flex-row items-center gap-3 rounded-2xl px-3.5 active:opacity-80" style={{ backgroundColor: summaryPalette.background }}>
          <Ionicons name="calendar-outline" size={17} color={summaryPalette.accent} />
          <Text type="body-sm" weight="semibold" className="flex-1" style={{ color: summaryPalette.foreground }}>Weekly briefing</Text>
          <Ionicons name="arrow-forward" size={15} color={summaryPalette.foreground} />
        </Pressable>
        {SUGGESTIONS.map((s) => (
          <Pressable key={s.text} onPress={() => ask(s.text)} accessibilityRole="button" className="min-h-[44px] flex-row items-center gap-3 rounded-2xl bg-surface-secondary px-3.5 active:opacity-70">
            <Ionicons name={s.icon} size={17} color={p.foreground} />
            <Text type="body-sm" weight="medium" className="flex-1 text-foreground">{s.text}</Text>
          </Pressable>
        ))}
      </View>
    </Animated.View>
  );
}

function ChatBody({ bottomSpace, keyboard }: { bottomSpace: number; keyboard: SharedValue<number> }) {
  const p = usePalette();
  const scrollRef = useRef<ScrollViewInstance>(null);
  const turns = useAssistantStore((s) => s.turns);
  const busy = useAssistantStore((s) => s.busy);
  const loading = useAssistantStore((s) => s.loading);
  const decide = useAssistantStore((s) => s.decide);
  const rate = useAssistantStore((s) => s.rate);

  // Grows with the keyboard so the newest message stays above the lifted input.
  const spacer = useAnimatedStyle(() => ({ height: keyboard.value }));

  useEffect(() => {
    const sub = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => {
      setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 60);
    });
    return () => sub.remove();
  }, []);

  if (loading) {
    return <View className="flex-1 items-center justify-center" style={{ paddingBottom: bottomSpace }}><ActivityIndicator color={p.muted} /></View>;
  }

  return (
    <ScrollView
      ref={scrollRef}
      className="flex-1"
      contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: 8, paddingBottom: bottomSpace, flexGrow: 1 }}
      keyboardShouldPersistTaps="handled"
      keyboardDismissMode="interactive"
      // While an answer streams, jump without animating so the text doesn't wobble.
      onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: !busy })}
      showsVerticalScrollIndicator={false}
    >
      {turns.length === 0 ? <Welcome /> : (
        <View className="gap-5">
          {turns.map((t, i) => (
            <TurnView key={t.key} turn={t} isLast={i === turns.length - 1} busy={busy} onDecide={decide} onRate={(v) => rate(t, v)} />
          ))}
        </View>
      )}
      <Animated.View style={spacer} />
    </ScrollView>
  );
}

/* ------------------------------------------------------------------------ */
/* The overlay                                                               */
/* ------------------------------------------------------------------------ */

/**
 * Everything on screen while the assistant is open, in three layers (plus
 * the "+" sheet over them):
 *   1. a scrim over the app (tap to close);
 *   2. the chat panel, which rises behind the input when a chat opens;
 *   3. the input pill, which never unmounts — it grows out of the dock's AI
 *      button, rides on the keyboard, stays put while the panel opens, and
 *      folds back into the button on close.
 */
function Surface({ onGone }: { onGone: () => void }) {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const reduce = useReducedMotion();
  const keyboard = useKeyboardHeight();

  const stage = useAssistantStore((s) => s.stage);
  const view = useAssistantStore((s) => s.view);
  const origin = useAssistantStore((s) => s.origin);
  const title = useAssistantStore((s) => s.title);
  const hasChat = useAssistantStore((s) => s.turns.length > 0);
  const close = useAssistantStore((s) => s.close);
  const minimize = useAssistantStore((s) => s.minimize);
  const setView = useAssistantStore((s) => s.setView);
  const openSheet = useAssistantStore((s) => s.openSheet);
  const newChat = useAssistantStore((s) => s.newChat);

  const inputRef = useRef<TextInputInstance>(null);
  const [menu, setMenu] = useState(false);
  const [pillHeight, setPillHeight] = useState(BAR_HEIGHT);
  const rest = insets.bottom + GAP;

  const morph = useSharedValue(0); // 0 → 1: AI button stretched into the bar
  const panel = useSharedValue(0); // 0 → 1: chat panel in place
  const scrim = useSharedValue(0); // 0 → 1: scrim strength (bar lighter than chat)
  const drag = useSharedValue(0);  // finger drag on the panel header

  const prevStage = useRef<AssistantStage>("closed");
  useEffect(() => {
    const from = prevStage.current;
    prevStage.current = stage;
    const time = (cfg: typeof ENTER) => (reduce ? { duration: 0 } : cfg);

    if (stage === "closed") {
      setMenu(false);
      Keyboard.dismiss();
      panel.value = withTiming(0, time(EXIT));
      scrim.value = withTiming(0, time(EXIT));
      morph.value = withTiming(0, time({ ...EXIT, duration: 230 }), (done) => { if (done) runOnJS(onGone)(); });
      return;
    }
    morph.value = withTiming(1, time(ENTER));
    scrim.value = withTiming(stage === "sheet" ? 1 : 0.6, time(ENTER));
    if (stage === "sheet") {
      drag.value = 0;
      panel.value = withTiming(1, time({ ...ENTER, duration: 300 }));
    } else {
      panel.value = withTiming(0, time(EXIT));
    }
    // Opened from the dock: the keyboard comes up with the bar, ready to type.
    if (stage === "bar" && from === "closed") setTimeout(() => inputRef.current?.focus(), reduce ? 0 : 120);
    // Only react to stage changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [stage]);

  // Android back: menu → history → close. While the keyboard is up the
  // system spends the first back on hiding it, and the bar settles back down.
  useEffect(() => {
    const sub = BackHandler.addEventListener("hardwareBackPress", () => {
      if (menu) setMenu(false);
      else if (stage === "sheet" && view === "history") setView("chat");
      else close();
      return true;
    });
    return () => sub.remove();
  }, [menu, stage, view, close, setView]);

  const fromX = origin?.x ?? SIDE;
  const fromSize = origin?.size ?? BAR_HEIGHT;
  const full = width - SIDE * 2;

  const scrimStyle = useAnimatedStyle(() => ({ opacity: scrim.value * 0.55 }));
  // Ride on the keyboard; at rest, sit exactly where the dock sits.
  const liftStyle = useAnimatedStyle(() => ({ transform: [{ translateY: -Math.max(0, keyboard.value + 8 - rest) }] }));
  const pillStyle = useAnimatedStyle(() => ({
    marginLeft: interpolate(morph.value, [0, 1], [fromX - SIDE, 0]),
    width: interpolate(morph.value, [0, 1], [fromSize, full]),
    minHeight: interpolate(morph.value, [0, 1], [fromSize, BAR_HEIGHT]),
    borderRadius: interpolate(morph.value, [0, 1], [fromSize / 2, 26]),
    // Fully faded before it gets small, so the squeezed contents never show.
    opacity: interpolate(morph.value, [0.1, 0.45], [0, 1], "clamp"),
  }));
  const contentStyle = useAnimatedStyle(() => ({ opacity: interpolate(morph.value, [0.6, 1], [0, 1], "clamp") }));
  const panelStyle = useAnimatedStyle(() => ({
    opacity: panel.value,
    transform: [{ translateY: (1 - panel.value) * 32 + drag.value }],
  }));

  // Drag the panel down to fold it into the compact bar (the chat is kept).
  const pan = Gesture.Pan()
    .activeOffsetY(8)
    .onUpdate((e) => { drag.value = Math.max(0, e.translationY); })
    .onEnd((e) => {
      if (drag.value > 110 || e.velocityY > 900) runOnJS(minimize)();
      else drag.value = withTiming(0, QUICK);
    });

  const sheetOpen = stage === "sheet";
  const heading = view === "history" ? "Chat history" : title || (hasChat ? "New chat" : "Ask Acron");
  const bottomSpace = pillHeight + rest + 16; // room under the panel's content for the floating input

  return (
    <>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: "#060807" }, scrimStyle]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={close} accessibilityLabel="Close assistant" accessibilityRole="button" />
      </Animated.View>

      {/* Chat panel */}
      <Animated.View
        pointerEvents={sheetOpen ? "auto" : "none"}
        accessibilityElementsHidden={!sheetOpen}
        aria-hidden={!sheetOpen}
        importantForAccessibility={sheetOpen ? "auto" : "no-hide-descendants"}
        className="absolute bottom-0 left-0 right-0 overflow-hidden rounded-t-[28px] bg-background"
        style={[{ top: insets.top + 8, borderTopWidth: 1, borderColor: p.border }, panelStyle]}
      >
        <GestureDetector gesture={pan}>
          <View className="pb-1.5 pt-2">
            <View className="mb-1 h-1 w-9 self-center rounded-full bg-surface-tertiary" />
            <View className="flex-row items-center px-2">
              <Pressable onPress={close} accessibilityRole="button" accessibilityLabel="Close assistant" hitSlop={6} className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-secondary">
                <Ionicons name="close" size={22} color={p.foreground} />
              </Pressable>
              <Pressable
                onPress={() => setView(view === "history" ? "chat" : "history")}
                accessibilityRole="button"
                accessibilityLabel={`${heading}. ${view === "history" ? "Back to chat" : "Show chat history"}`}
                className="min-w-0 flex-1 flex-row items-center justify-center gap-1 px-2 active:opacity-60"
              >
                <Text type="body-sm" weight="semibold" numberOfLines={1} className="shrink text-foreground">{heading}</Text>
                <Ionicons name={view === "history" ? "chevron-up" : "chevron-down"} size={14} color={p.muted} />
              </Pressable>
              <Pressable onPress={newChat} accessibilityRole="button" accessibilityLabel="New chat" hitSlop={6} className="h-10 w-10 items-center justify-center rounded-full active:bg-surface-secondary">
                <Ionicons name="create-outline" size={20} color={p.foreground} />
              </Pressable>
            </View>
          </View>
        </GestureDetector>
        {view === "history" ? <History bottomSpace={bottomSpace} /> : <ChatBody bottomSpace={bottomSpace} keyboard={keyboard} />}
      </Animated.View>

      {/* Input: menu + chips + pill, pinned to the dock line and lifted by the keyboard */}
      <Animated.View pointerEvents="box-none" style={[{ position: "absolute", left: SIDE, right: SIDE, bottom: rest }, liftStyle]}>
        {stage === "bar" ? (
          <Animated.View entering={FadeIn.delay(reduce ? 0 : 90).duration(160)} exiting={FadeOut.duration(100)} className="mb-2.5 flex-row items-center justify-between" pointerEvents="box-none">
            <Pressable
              onPress={() => openSheet(hasChat ? "chat" : "history")}
              accessibilityRole="button"
              className="h-9 flex-row items-center gap-1.5 rounded-full bg-surface px-3.5 active:opacity-70"
              style={{ borderWidth: 1, borderColor: p.border }}
            >
              <Ionicons name={hasChat ? "chatbubble-ellipses-outline" : "time-outline"} size={15} color={p.foreground} />
              <Text type="body-xs" weight="semibold" className="text-foreground">{hasChat ? "Back to chat" : "Chat history"}</Text>
            </Pressable>
            <Pressable
              onPress={close}
              accessibilityRole="button"
              accessibilityLabel="Close assistant"
              className="h-9 w-9 items-center justify-center rounded-full bg-surface active:opacity-70"
              style={{ borderWidth: 1, borderColor: p.border }}
            >
              <Ionicons name="close" size={18} color={p.foreground} />
            </Pressable>
          </Animated.View>
        ) : null}

        <Animated.View
          onLayout={(e) => setPillHeight(Math.round(e.nativeEvent.layout.height))}
          className="justify-center overflow-hidden bg-surface"
          style={[pillStyle, { borderWidth: 1, borderColor: p.border, shadowColor: "#000", shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 6 }, elevation: 8 }]}
        >
          <Animated.View style={contentStyle}>
            <Composer inputRef={inputRef} menuOpen={menu} onToggleMenu={() => setMenu((m) => !m)} onCloseMenu={() => setMenu(false)} />
          </Animated.View>
        </Animated.View>
      </Animated.View>

      {/* "+" sheet, above everything else in the overlay */}
      <AssistantMenu open={menu} onClose={() => setMenu(false)} />
    </>
  );
}

/**
 * Ask Acron, mounted once at the app root (like Shopify's Sidekick). Only
 * owners and managers can use the assistant. The surface stays mounted until
 * its closing animation ends, so the bar can fold back into the dock.
 */
export function AssistantOverlay() {
  const stage = useAssistantStore((s) => s.stage);
  const role = useAuthStore((s) => s.user?.role);
  const allowed = role === "owner" || role === "manager";
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    if (stage !== "closed") setMounted(true);
  }, [stage]);

  const show = allowed && (mounted || stage !== "closed");
  return (
    <View pointerEvents="box-none" style={[StyleSheet.absoluteFill, { zIndex: 1500 }]}>
      {show ? <Surface onGone={() => { if (useAssistantStore.getState().stage === "closed") setMounted(false); }} /> : null}
    </View>
  );
}
