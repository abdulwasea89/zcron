import { create } from "zustand";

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
import { useAuthStore } from "@/stores/auth-store";
import { useOrgStore } from "@/stores/org-store";

/** Something in the gym the owner points the assistant at (from the "+" sheet). */
export interface AssistantRef {
  kind: "member" | "plan" | "class" | "receipt" | "task";
  id: string;
  label: string;
}

const REF_NOUN: Record<AssistantRef["kind"], string> = { member: "Member", plan: "Plan", class: "Class", receipt: "Receipt", task: "Task" };
const REF_LINE = "Referenced:";

/** Message text sent to the assistant: the question plus a line naming each referenced record. */
function withRefs(text: string, refs: AssistantRef[]): string {
  if (!refs.length) return text;
  return `${text}\n\n${REF_LINE} ${refs.map((r) => `${REF_NOUN[r.kind]} "${r.label}" (id ${r.id})`).join("; ")}`;
}

/** Chat titles come from the first message; keep only its first line (drops the references). */
const cleanTitle = (t: string | null | undefined) => (t ?? "").split("\n")[0].trim() || null;

/** Split a stored message back into its text and references (for history). */
export function splitRefs(content: string): { text: string; refs: AssistantRef[] } {
  const at = content.lastIndexOf(`\n\n${REF_LINE} `);
  if (at < 0) return { text: content, refs: [] };
  const nouns = Object.fromEntries(Object.entries(REF_NOUN).map(([k, v]) => [v, k])) as Record<string, AssistantRef["kind"]>;
  const refs: AssistantRef[] = [];
  for (const m of content.slice(at).matchAll(/(\w+) "([^"]*)" \(id ([^)]+)\)/g)) {
    if (nouns[m[1]]) refs.push({ kind: nouns[m[1]], label: m[2], id: m[3] });
  }
  return { text: content.slice(0, at), refs };
}

/** One turn on screen. Assistant turns fill in while streaming. */
export interface Turn {
  key: string;
  role: "user" | "assistant";
  text: string;
  /** Records attached to a user message. */
  refs?: AssistantRef[];
  id?: string;               // server message id, once known
  status?: string;           // "Checking revenue…" while working
  sources?: string[];
  proposal?: Proposal | null; // a write waiting for approval
  error?: string | null;
  streaming?: boolean;
  feedback?: "up" | "down" | null;
}

/** Where the overlay is: hidden, the compact input bar over the dock, or the full chat sheet. */
export type AssistantStage = "closed" | "bar" | "sheet";

/** Screen rect of the button that opened the bar, so the bar can grow out of it. */
export interface Origin { x: number; y: number; size: number }

interface AssistantState {
  stage: AssistantStage;
  view: "chat" | "history";
  origin: Origin | null;
  conversationId: string | null;
  title: string | null;
  turns: Turn[];
  busy: boolean;
  /** Opening a past conversation. */
  loading: boolean;
  history: Conversation[] | null;
  /** References waiting to go with the next message. */
  refs: AssistantRef[];
  addRef: (ref: AssistantRef) => void;
  removeRef: (id: string) => void;

  openBar: (origin?: Origin | null) => void;
  openSheet: (view?: "chat" | "history") => void;
  close: () => void;
  /** Collapse the chat sheet into the compact bar, keeping the conversation. */
  minimize: () => void;
  setView: (view: "chat" | "history") => void;

  ask: (text: string) => Promise<void>;
  decide: (approved: boolean) => Promise<void>;
  briefing: () => Promise<void>;
  rate: (turn: Turn, value: "up" | "down") => void;
  stop: () => void;
  newChat: () => void;
  loadHistory: () => Promise<void>;
  openConversation: (c: Conversation) => Promise<void>;
  removeConversation: (id: string) => Promise<void>;
}

let seq = 0;
const nextKey = () => `t${++seq}`;
let controller: AbortController | null = null;

function fromServer(m: AssistantMessage): Turn {
  const user = m.role === "user";
  const { text, refs } = user ? splitRefs(m.content) : { text: m.content, refs: [] };
  return { key: m.id, id: m.id, role: user ? "user" : "assistant", text, refs, error: m.error, feedback: m.feedback ?? null };
}

/**
 * Ask Acron — chat state shared by the dock's input bar and the chat sheet,
 * so a conversation survives closing the overlay and moving between screens.
 *
 * Answers stream in as they're written, lookups show as "Checking …", and any
 * change the assistant proposes waits for an explicit Approve / Decline.
 */
export const useAssistantStore = create<AssistantState>()((set, get) => {
  const patchLast = (fn: (t: Turn) => Turn) =>
    set((s) => (s.turns.length ? { turns: [...s.turns.slice(0, -1), fn(s.turns[s.turns.length - 1])] } : s));

  const onFrame = (f: StreamFrame) => {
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
    else if ("done" in f) {
      const done = f as { message_id?: string; title?: string };
      if (done.title && !get().title) set({ title: cleanTitle(done.title) });
      patchLast((t) => ({ ...t, id: done.message_id ?? t.id, streaming: false, status: undefined }));
    }
  };

  const run = async (work: (signal: AbortSignal) => Promise<void>) => {
    controller?.abort();
    const ctrl = new AbortController();
    controller = ctrl;
    set({ busy: true });
    try {
      await work(ctrl.signal);
    } catch (e) {
      if (!ctrl.signal.aborted) {
        const message = e instanceof ApiError ? e.message : "Couldn't reach the assistant. Check your connection and try again.";
        patchLast((t) => ({ ...t, error: message, streaming: false, status: undefined }));
      }
    } finally {
      if (controller === ctrl) {
        patchLast((t) => ({ ...t, streaming: false, status: undefined }));
        set({ busy: false });
      }
    }
  };

  return {
    stage: "closed",
    view: "chat",
    origin: null,
    conversationId: null,
    title: null,
    turns: [],
    busy: false,
    loading: false,
    history: null,
    refs: [],
    addRef: (ref) => set((s) => (s.refs.some((r) => r.id === ref.id) ? s : { refs: [...s.refs, ref].slice(-5) })),
    removeRef: (id) => set((s) => ({ refs: s.refs.filter((r) => r.id !== id) })),

    openBar: (origin) => set({ stage: "bar", origin: origin ?? null }),
    openSheet: (view = "chat") => {
      set({ stage: "sheet", view });
      if (view === "history") get().loadHistory();
    },
    close: () => set({ stage: "closed", view: "chat" }),
    minimize: () => set({ stage: "bar", view: "chat" }),
    setView: (view) => {
      set({ view });
      if (view === "history") get().loadHistory();
    },

    ask: async (text) => {
      const typed = text.trim();
      const refs = get().refs;
      if ((!typed && !refs.length) || get().busy) return;
      const question = typed || "Tell me about this.";
      const content = withRefs(question, refs);
      set((s) => ({
        stage: "sheet",
        view: "chat",
        refs: [],
        turns: [
          ...s.turns,
          { key: nextKey(), role: "user", text: question, refs },
          { key: nextKey(), role: "assistant", text: "", status: "Thinking…", streaming: true },
        ],
      }));
      await run(async (signal) => {
        const id = get().conversationId;
        if (id) {
          await streamReply(id, content, onFrame, signal);
        } else {
          // First message opens the thread; the stream then answers it.
          const convo = await assistantApi.create(content);
          set({ conversationId: convo.id, title: cleanTitle(convo.title) });
          await streamReply(convo.id, undefined, onFrame, signal);
        }
      });
    },

    decide: async (approved) => {
      const id = get().conversationId;
      if (!id || get().busy) return;
      patchLast((t) => ({ ...t, proposal: null }));
      set((s) => ({ turns: [...s.turns, { key: nextKey(), role: "assistant", text: "", status: approved ? "Applying…" : "Okay, cancelled…", streaming: true }] }));
      await run((signal) => streamResume(id, approved, onFrame, signal));
    },

    briefing: async () => {
      if (get().busy) return;
      set((s) => ({
        stage: "sheet",
        view: "chat",
        turns: [...s.turns, { key: nextKey(), role: "user", text: "Give me this week's briefing" }, { key: nextKey(), role: "assistant", text: "", status: "Putting your week together…", streaming: true }],
      }));
      await run(async () => {
        const r = await assistantApi.briefing();
        patchLast((t) => ({ ...t, text: r.briefing, status: undefined }));
      });
    },

    rate: (turn, value) => {
      if (!turn.id) return;
      const next = turn.feedback === value ? null : value;
      set((s) => ({ turns: s.turns.map((t) => (t.key === turn.key ? { ...t, feedback: next } : t)) }));
      assistantApi.feedback(turn.id, next).catch(() => undefined);
    },

    stop: () => controller?.abort(),

    newChat: () => {
      controller?.abort();
      set({ conversationId: null, title: null, turns: [], busy: false, loading: false, view: "chat" });
    },

    loadHistory: async () => {
      try {
        set({ history: (await assistantApi.list()).map((c) => ({ ...c, title: cleanTitle(c.title) ?? "" })) });
      } catch {
        if (get().history === null) set({ history: [] });
      }
    },

    openConversation: async (c) => {
      controller?.abort();
      set({ view: "chat", conversationId: c.id, title: cleanTitle(c.title), turns: [], busy: false, loading: true });
      try {
        const detail = await assistantApi.get(c.id);
        if (get().conversationId === c.id) set({ turns: detail.messages.map(fromServer) });
      } catch (e) {
        set({ turns: [{ key: nextKey(), role: "assistant", text: "", error: e instanceof ApiError ? e.message : "Couldn't open that conversation." }] });
      } finally {
        if (get().conversationId === c.id) set({ loading: false });
      }
    },

    removeConversation: async (id) => {
      const before = get().history;
      set((s) => ({ history: (s.history ?? []).filter((c) => c.id !== id) }));
      if (get().conversationId === id) get().newChat();
      try {
        await assistantApi.remove(id);
      } catch {
        set({ history: before });
      }
    },
  };
});

// A signed-out user's conversation must not survive into the next session.
useAuthStore.subscribe((state, prev) => {
  if (prev.accessToken && !state.accessToken) {
    controller?.abort();
    useAssistantStore.setState({ stage: "closed", conversationId: null, title: null, turns: [], busy: false, history: null, refs: [] });
  }
});

// Conversations belong to one gym: switching gyms starts fresh.
useOrgStore.subscribe((state, prev) => {
  if (prev.activeOrg?.id && state.activeOrg?.id !== prev.activeOrg.id) {
    controller?.abort();
    useAssistantStore.setState({ stage: "closed", conversationId: null, title: null, turns: [], busy: false, history: null, refs: [] });
  }
});
