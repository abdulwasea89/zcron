import React, { useCallback, useEffect, useRef, useState } from "react";
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { router } from "expo-router";

import { Text } from "@/components/ui/text";
import { Sheet, SheetTitle } from "@/components/ui/sheet";
import { Icon } from "@/components/icon";
import { HeroArt } from "@/components/summary-card";
import { MarkdownText } from "@/components/markdown-text";
import { usePalette } from "@/hooks/use-palette";
import { useDisplayName } from "@/hooks/use-display-name";
import { ApiError } from "@/lib/api";
import {
  assistantApi,
  proposalOf,
  streamReply,
  streamResume,
  toolLabel,
  type AssistantMessage,
  type Conversation,
  type Proposal,
  type StreamFrame,
} from "@/lib/assistant";
import { timeAgo } from "@/lib/format";
import { elevation, fonts, space, summaryPalette } from "@/lib/theme";
import { useOrgStore } from "@/stores/org-store";

/** One turn on screen. Assistant turns fill in while streaming. */
interface Turn {
  key: string;
  role: "user" | "assistant";
  text: string;
  id?: string;               // server message id, once known
  status?: string;           // "Checking revenue…" while working
  sources?: string[];
  proposal?: Proposal | null; // a write waiting for approval
  error?: string | null;
  streaming?: boolean;
  feedback?: "up" | "down" | null;
}

const SUGGESTIONS = [
  { icon: "trending-up-outline", text: "How did revenue do this week?" },
  { icon: "people-outline", text: "Which members are at risk of leaving?" },
  { icon: "receipt-outline", text: "Summarize receipts waiting for review" },
  { icon: "calendar-outline", text: "Which classes are filling up?" },
] as const;

let seq = 0;
const nextKey = () => `t${++seq}`;

function fromServer(m: AssistantMessage): Turn {
  return { key: m.id, id: m.id, role: m.role === "user" ? "user" : "assistant", text: m.content, error: m.error, feedback: m.feedback ?? null };
}

/**
 * Ask Acron — the owner's AI assistant over their gym's data.
 *
 * Answers stream in as they're written, lookups show as "Checking …", and any
 * change the assistant proposes (a refund, say) waits for an explicit
 * Approve / Decline — it never acts on its own say-so.
 */
export default function AssistantScreen() {
  const p = usePalette();
  const insets = useSafeAreaInsets();
  const fullName = useDisplayName();
  const orgName = useOrgStore((s) => s.activeOrg?.name);

  const [conversationId, setConversationId] = useState<string | null>(null);
  const [turns, setTurns] = useState<Turn[]>([]);
  const [draft, setDraft] = useState("");
  const [busy, setBusy] = useState(false);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [history, setHistory] = useState<Conversation[] | null>(null);
  const scrollRef = useRef<ScrollView>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const patchLast = useCallback((fn: (t: Turn) => Turn) => {
    setTurns((all) => (all.length ? [...all.slice(0, -1), fn(all[all.length - 1])] : all));
  }, []);

  const onFrame = useCallback((f: StreamFrame) => {
    if ("delta" in f) patchLast((t) => ({ ...t, text: t.text + String(f.delta), status: undefined }));
    else if ("thinking" in f) patchLast((t) => ({ ...t, status: t.text ? t.status : "Thinking…" }));
    else if ("agent_start" in f) {
      const name = String((f as { agent_start: { name?: string } }).agent_start.name ?? "").replace(/ orchestrator$/i, "");
      if (name) patchLast((t) => ({ ...t, status: t.text ? t.status : `Checking ${name.toLowerCase()}…` }));
    } else if ("tool_start" in f) patchLast((t) => ({ ...t, status: `${toolLabel((f as { tool_start: { name: string } }).tool_start.name)}…` }));
    else if ("sources" in f) {
      const labels = ((f as { sources: { label?: string }[] }).sources ?? []).map((s) => s.label).filter(Boolean) as string[];
      patchLast((t) => ({ ...t, sources: labels }));
    } else if ("interrupt" in f) patchLast((t) => ({ ...t, proposal: proposalOf((f as { interrupt: unknown }).interrupt), status: undefined }));
    else if ("error" in f) patchLast((t) => ({ ...t, error: String((f as { error: unknown }).error), status: undefined }));
    else if ("done" in f) patchLast((t) => ({ ...t, id: (f as { message_id?: string }).message_id ?? t.id, streaming: false, status: undefined }));
  }, [patchLast]);

  const run = async (work: (signal: AbortSignal) => Promise<void>) => {
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;
    setBusy(true);
    try {
      await work(ctrl.signal);
    } catch (e) {
      if (!ctrl.signal.aborted) {
        const message = e instanceof ApiError ? e.message : "Couldn't reach the assistant. Check your connection and try again.";
        patchLast((t) => ({ ...t, error: message, streaming: false, status: undefined }));
      }
    } finally {
      patchLast((t) => ({ ...t, streaming: false, status: undefined }));
      setBusy(false);
    }
  };

  const ask = async (text: string) => {
    const content = text.trim();
    if (!content || busy) return;
    setDraft("");
    setTurns((all) => [
      ...all,
      { key: nextKey(), role: "user", text: content },
      { key: nextKey(), role: "assistant", text: "", status: "Thinking…", streaming: true },
    ]);
    await run(async (signal) => {
      if (conversationId) {
        await streamReply(conversationId, content, onFrame, signal);
      } else {
        // First message opens the thread; the stream then answers it.
        const convo = await assistantApi.create(content);
        setConversationId(convo.id);
        await streamReply(convo.id, undefined, onFrame, signal);
      }
    });
  };

  const decide = async (approved: boolean) => {
    if (!conversationId || busy) return;
    patchLast((t) => ({ ...t, proposal: null, text: t.text, status: approved ? "Applying…" : undefined }));
    setTurns((all) => [...all, { key: nextKey(), role: "assistant", text: "", status: approved ? "Applying…" : "Okay, cancelled…", streaming: true }]);
    await run((signal) => streamResume(conversationId, approved, onFrame, signal));
  };

  const briefing = async () => {
    if (busy) return;
    setTurns((all) => [...all, { key: nextKey(), role: "user", text: "Give me this week's briefing" }, { key: nextKey(), role: "assistant", text: "", status: "Putting your week together…", streaming: true }]);
    await run(async () => {
      const r = await assistantApi.briefing();
      patchLast((t) => ({ ...t, text: r.briefing, status: undefined }));
    });
  };

  const rate = async (turn: Turn, value: "up" | "down") => {
    if (!turn.id) return;
    const next = turn.feedback === value ? null : value;
    setTurns((all) => all.map((t) => (t.key === turn.key ? { ...t, feedback: next } : t)));
    assistantApi.feedback(turn.id, next).catch(() => undefined);
  };

  const openHistory = async () => {
    setHistoryOpen(true);
    try {
      setHistory(await assistantApi.list());
    } catch {
      setHistory([]);
    }
  };

  const openConversation = async (c: Conversation) => {
    setHistoryOpen(false);
    abortRef.current?.abort();
    const detail = await assistantApi.get(c.id);
    setConversationId(detail.id);
    setTurns(detail.messages.map(fromServer));
  };

  const newChat = () => {
    abortRef.current?.abort();
    setConversationId(null);
    setTurns([]);
    setDraft("");
  };

  const first = (fullName ?? "").trim().split(/\s+/)[0];
  const canSend = draft.trim().length > 0 && !busy;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === "ios" ? "padding" : "height"} className="flex-1 bg-background">
      {/* Header: back, title, history, new chat */}
      <View className="flex-row items-center gap-2" style={{ paddingTop: Math.max(insets.top, 16) + 6, paddingHorizontal: space.gutter, paddingBottom: 10 }}>
        <RoundButton label="Go back" onPress={() => router.back()}><Icon name="chevron.left" android="arrow_back" size={18} weight="semibold" className="text-foreground" /></RoundButton>
        <View className="min-w-0 flex-1 px-1">
          <Text accessibilityRole="header" numberOfLines={1} style={{ fontFamily: fonts.bold, fontSize: 18 }} className="text-foreground">Ask Acron</Text>
          <Text type="body-xs" numberOfLines={1} className="text-muted">AI over {orgName ?? "your gym"}’s data</Text>
        </View>
        <RoundButton label="Past conversations" onPress={openHistory}><Ionicons name="time-outline" size={20} color={p.foreground} /></RoundButton>
        <RoundButton label="New conversation" onPress={newChat}><Ionicons name="create-outline" size={20} color={p.foreground} /></RoundButton>
      </View>

      <ScrollView
        ref={scrollRef}
        className="flex-1"
        contentContainerStyle={{ paddingHorizontal: space.gutter, paddingTop: 8, paddingBottom: 16, flexGrow: 1 }}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        onContentSizeChange={() => scrollRef.current?.scrollToEnd({ animated: true })}
        showsVerticalScrollIndicator={false}
      >
        {turns.length === 0 ? (
          <View className="flex-1 justify-end pb-2">
            <View className="mb-6 overflow-hidden rounded-[30px] p-6" style={{ backgroundColor: summaryPalette.background }}>
              <HeroArt />
              <View className="mb-5 h-11 w-11 items-center justify-center rounded-full" style={{ backgroundColor: summaryPalette.accent }}>
                <Ionicons name="sparkles" size={20} color="#0f1412" />
              </View>
              <Text style={{ fontFamily: fonts.bold, fontSize: 22, lineHeight: 28, letterSpacing: -0.4, color: summaryPalette.foreground }}>
                {first ? `Hi ${first},` : "Hi,"}{"\n"}what do you want to know?
              </Text>
              <Text type="body-sm" className="mt-2" style={{ color: summaryPalette.muted }}>
                Ask about revenue, members, classes, receipts or staff. I’ll ask before changing anything.
              </Text>
              <Pressable onPress={briefing} accessibilityRole="button" className="mt-5 min-h-11 flex-row items-center gap-2 self-start rounded-full bg-white pl-4 pr-1.5 active:opacity-80">
                <Text type="body-sm" weight="semibold" style={{ color: "#0f1412" }}>Weekly briefing</Text>
                <View className="h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: "#0f1412" }}>
                  <Ionicons name="arrow-forward" size={15} color="#ffffff" />
                </View>
              </Pressable>
            </View>
            <Text type="body-sm" weight="semibold" className="mb-2.5 text-muted">Try asking</Text>
            <View className="gap-2.5">
              {SUGGESTIONS.map((s) => (
                <Pressable
                  key={s.text}
                  onPress={() => ask(s.text)}
                  accessibilityRole="button"
                  className="min-h-[50px] flex-row items-center gap-3 rounded-2xl bg-surface px-3.5 py-2.5 active:opacity-80"
                  style={elevation.card}
                >
                  <View className="h-9 w-9 items-center justify-center rounded-full bg-surface-secondary">
                    <Ionicons name={s.icon} size={18} color={p.foreground} />
                  </View>
                  <Text type="body-sm" weight="medium" className="flex-1 text-foreground">{s.text}</Text>
                  <Ionicons name="arrow-up" size={16} color={p.muted} style={{ transform: [{ rotate: "45deg" }] }} />
                </Pressable>
              ))}
            </View>
          </View>
        ) : (
          <View className="gap-4">
            {turns.map((t, i) => (
              <TurnView
                key={t.key}
                turn={t}
                isLast={i === turns.length - 1}
                busy={busy}
                onDecide={decide}
                onRate={(v) => rate(t, v)}
              />
            ))}
          </View>
        )}
      </ScrollView>

      {/* Composer */}
      <View className="flex-row items-end gap-2 bg-background" style={{ paddingHorizontal: space.gutter, paddingTop: 8, paddingBottom: Math.max(insets.bottom, 12) }}>
        <View className="min-h-[46px] flex-1 justify-center rounded-[23px] bg-surface px-4" style={[{ borderWidth: 1, borderColor: p.border }, elevation.card]}>
          <TextInput
            maxFontSizeMultiplier={1.25}
            value={draft}
            onChangeText={setDraft}
            placeholder="Ask about your gym…"
            placeholderTextColor={p.placeholder}
            multiline
            maxLength={4000}
            accessibilityLabel="Message"
            style={{ fontFamily: fonts.regular, fontSize: 16, color: p.foreground, maxHeight: 120, paddingTop: 11, paddingBottom: 11 }}
            onSubmitEditing={() => ask(draft)}
            blurOnSubmit={false}
          />
        </View>
        <Pressable
          onPress={() => (busy ? abortRef.current?.abort() : ask(draft))}
          disabled={!busy && !canSend}
          accessibilityRole="button"
          accessibilityLabel={busy ? "Stop answer" : "Send"}
          className="h-[46px] w-[46px] items-center justify-center rounded-full"
          style={{ backgroundColor: busy || canSend ? p.ink : p.surfaceTertiary }}
        >
          <Ionicons name={busy ? "stop" : "arrow-up"} size={busy ? 18 : 22} color={busy || canSend ? p.inkForeground : p.muted} />
        </Pressable>
      </View>

      <Sheet isOpen={historyOpen} onOpenChange={setHistoryOpen}>
        <SheetTitle>Past conversations</SheetTitle>
        {history === null ? (
          <Text type="body-sm" className="text-muted">Loading…</Text>
        ) : history.length === 0 ? (
          <Text type="body-sm" className="text-muted">No conversations yet — ask your first question.</Text>
        ) : (
          <View>
            {history.slice(0, 20).map((c, i) => (
              <Pressable key={c.id} onPress={() => openConversation(c)} accessibilityRole="button" className={`min-h-[56px] flex-row items-center gap-3 py-3 active:opacity-70 ${i > 0 ? "border-t border-border" : ""}`}>
                <Ionicons name="chatbubble-ellipses-outline" size={18} color={p.muted} />
                <Text type="body-sm" weight="medium" numberOfLines={1} className="flex-1 text-foreground">{c.title}</Text>
                <Text type="body-xs" className="text-muted">{timeAgo(c.last_message_at)}</Text>
              </Pressable>
            ))}
          </View>
        )}
      </Sheet>
    </KeyboardAvoidingView>
  );
}

function RoundButton({ label, onPress, children }: { label: string; onPress: () => void; children: React.ReactNode }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={4} className="h-10 w-10 items-center justify-center rounded-full bg-surface active:opacity-60" style={elevation.card}>
      {children}
    </Pressable>
  );
}

function TurnView({ turn, isLast, busy, onDecide, onRate }: {
  turn: Turn; isLast: boolean; busy: boolean; onDecide: (approved: boolean) => void; onRate: (v: "up" | "down") => void;
}) {
  const p = usePalette();

  if (turn.role === "user") {
    return (
      <View className="max-w-[85%] self-end rounded-[22px] rounded-br-md px-4 py-3" style={{ backgroundColor: p.ink }}>
        <Text type="body" selectable style={{ color: p.inkForeground }}>{turn.text}</Text>
      </View>
    );
  }

  return (
    <View className="flex-row gap-3" accessibilityLiveRegion={turn.streaming ? "polite" : "none"}>
      <View className="mt-0.5 h-8 w-8 items-center justify-center rounded-full" style={{ backgroundColor: summaryPalette.background }}>
        <Ionicons name="sparkles" size={14} color={summaryPalette.accent} />
      </View>
      <View className="min-w-0 flex-1 gap-2">
        {turn.status ? (
          <View className="flex-row items-center gap-2 self-start rounded-full bg-surface px-3 py-1.5" style={elevation.card}>
            <View className="h-1.5 w-1.5 rounded-full bg-accent" />
            <Text type="body-xs" weight="medium" className="text-muted">{turn.status}</Text>
          </View>
        ) : null}
        {turn.text ? <MarkdownText>{turn.text}</MarkdownText> : null}

        {turn.proposal ? (
          <View className="gap-3 rounded-2xl bg-surface p-4" style={[{ borderWidth: 1, borderColor: p.border }, elevation.card]}>
            <View className="flex-row items-center gap-2">
              <Ionicons name="shield-checkmark-outline" size={18} color={p.accent} />
              <Text type="body-sm" weight="semibold" className="text-foreground">Needs your approval</Text>
            </View>
            <Text type="body-sm" className="text-foreground">{turn.proposal.summary}</Text>
            <View className="flex-row gap-2">
              <Pressable disabled={busy} onPress={() => onDecide(true)} accessibilityRole="button" className="min-h-11 flex-1 items-center justify-center rounded-full active:opacity-80" style={{ backgroundColor: p.ink }}>
                <Text type="body-sm" weight="semibold" style={{ color: p.inkForeground }}>Approve</Text>
              </Pressable>
              <Pressable disabled={busy} onPress={() => onDecide(false)} accessibilityRole="button" className="min-h-11 flex-1 items-center justify-center rounded-full bg-surface-secondary active:opacity-80">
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
          <View className="flex-row gap-1">
            {(["up", "down"] as const).map((v) => (
              <Pressable key={v} onPress={() => onRate(v)} hitSlop={6} accessibilityRole="button" accessibilityLabel={v === "up" ? "Good answer" : "Bad answer"} accessibilityState={{ selected: turn.feedback === v }} className="h-8 w-8 items-center justify-center rounded-full active:opacity-60">
                <Ionicons name={turn.feedback === v ? (v === "up" ? "thumbs-up" : "thumbs-down") : (v === "up" ? "thumbs-up-outline" : "thumbs-down-outline")} size={15} color={turn.feedback === v ? p.foreground : p.muted} />
              </Pressable>
            ))}
          </View>
        ) : null}
      </View>
    </View>
  );
}
