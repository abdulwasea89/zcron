"use client";

import { FormEvent, type ReactNode, useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as DialogPrimitive from "@radix-ui/react-dialog";
import { AlertCircle, Maximize2, Minimize2, Send, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import {
  Alert,
  Avatar,
  Badge,
  Button,
  CategoryTabs,
  EmptyState,
  Input,
  Spinner,
} from "@/components/ui";
import { Glyph } from "@/components/Glyph";
import { LiveIndicator, useRealtimeEvent } from "@/components/Realtime";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Select as RadixSelect, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useModuleGate } from "@/hooks/useModuleGate";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import { api, ApiError } from "@/lib/api";
import { titleCase } from "@/lib/format";
import type { InboxConversation, InboxStats, InboxThread } from "@/lib/types";

/* ─── Shared team inbox (#19) ───
   One place for every member conversation across channels. Left: the queue with
   filters. Right: the thread + reply, with an AI draft, assignment, and
   delivery state across configured messaging providers. */

type Filter = "open" | "unassigned" | "mine" | "resolved";
type InboxStaff = { user_id: string; name: string; role: string };

const CHANNELS: Record<string, { label: string; d: string }> = {
  whatsapp: { label: "WhatsApp", d: "M8 10.5h8M8 14h5M21 12a9 9 0 11-4.2-7.6" },
  sms: { label: "SMS", d: "M8 10h8M8 14h5M4 4h16v12H8l-4 4V4z" },
  email: { label: "Email", d: "M3 6h18v12H3zM3 7l9 6 9-6" },
  instagram: { label: "Instagram", d: "M4 8a4 4 0 014-4h8a4 4 0 014 4v8a4 4 0 01-4 4H8a4 4 0 01-4-4zM12 8a4 4 0 100 8 4 4 0 000-8zM17 7h.01" },
  messenger: { label: "Messenger", d: "M12 3c5 0 9 3.6 9 8s-4 8-9 8c-1 0-2-.1-2.9-.4L5 20l1-3.3C4.8 15.3 4 13.7 4 11c0-4.4 4-8 8-8z" },
  line: { label: "LINE", d: "M4 4h16v12H8l-4 4z" },
  wechat: { label: "WeChat", d: "M9 4C5 4 2 6.7 2 10c0 1.9 1 3.6 2.5 4.7L4 18l3-1.5c.7.2 1.4.3 2 .3h.3M15 8c3.3 0 6 2.2 6 5s-2.7 5-6 5c-.6 0-1.2-.1-1.8-.3L11 19l.4-2.2" },
  telegram: { label: "Telegram", d: "M21 5L3 12l4 1.5L9 20l3-3.5 5 3L21 5z" },
  web_chat: { label: "Web chat", d: "M4 5h16v10H8l-4 4z" },
  phone: { label: "Phone", d: "M4 5c0 8 7 15 15 15l2-3-4-2-2 2c-3-1.5-5.5-4-7-7l2-2-2-4z" },
  walk_in: { label: "Walk-in", d: "M16 7a4 4 0 11-8 0 4 4 0 018 0zM4 21v-2a5 5 0 015-5h6a5 5 0 015 5v2" },
  other: { label: "Other", d: "M8 12h.01M12 12h.01M16 12h.01M4 4h16v14H8l-4 4z" },
};

const REPLY_CHANNELS = new Set(["web_chat", "email", "sms", "whatsapp", "telegram", "line", "instagram", "messenger", "wechat", "phone"]);

function channelOf(channel: string) {
  return CHANNELS[channel] ?? CHANNELS.other;
}

function relTime(iso: string): string {
  const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`);
  if (Number.isNaN(date.getTime())) return "—";
  const s = Math.max(0, Math.floor((Date.now() - date.getTime()) / 1000));
  if (s < 60) return "now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d`;
  return date.toLocaleDateString([], { month: "short", day: "numeric" });
}

function clockTime(iso: string): string {
  const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function messageDate(iso: string): string {
  const date = new Date(/(?:Z|[+-]\d{2}:\d{2})$/.test(iso) ? iso : `${iso}Z`);
  return Number.isNaN(date.getTime()) ? "Unknown date" : date.toLocaleDateString([], { month: "long", day: "numeric", year: "numeric" });
}

function ChannelIcon({ channel, className }: { channel: string; className?: string }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={channelOf(channel).d} />
    </svg>
  );
}

function ConversationWorkspace({ expanded, onExpandedChange, onFocusToggle, children }: {
  expanded: boolean;
  onExpandedChange: (expanded: boolean) => void;
  onFocusToggle: () => void;
  children: ReactNode;
}) {
  if (!expanded) return children;

  return (
    <DialogPrimitive.Root open onOpenChange={onExpandedChange}>
      <DialogPrimitive.Portal>
        <DialogPrimitive.Content
          aria-describedby={undefined}
          onOpenAutoFocus={(event) => { event.preventDefault(); onFocusToggle(); }}
          onCloseAutoFocus={(event) => event.preventDefault()}
          className="fixed inset-0 z-[45] flex h-dvh w-screen min-w-0 flex-col overflow-hidden bg-background text-foreground outline-none"
        >
          <DialogPrimitive.Title className="sr-only">Expanded conversation</DialogPrimitive.Title>
          {children}
        </DialogPrimitive.Content>
      </DialogPrimitive.Portal>
    </DialogPrimitive.Root>
  );
}

export default function InboxPage() {
  const { ready } = useModuleGate("inbox");
  const me = useCurrentUser();

  const [filter, setFilter] = useState<Filter>("open");
  const [query, setQuery] = useState("");
  const [conversations, setConversations] = useState<InboxConversation[] | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listFailed, setListFailed] = useState(false);
  const [stats, setStats] = useState<InboxStats | null>(null);
  const [team, setTeam] = useState<InboxStaff[]>([]);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [thread, setThread] = useState<InboxThread | null>(null);
  const [threadLoading, setThreadLoading] = useState(false);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [logOpen, setLogOpen] = useState(false);
  const [logChannel, setLogChannel] = useState<"phone" | "walk_in">("phone");
  const [logName, setLogName] = useState("");
  const [logHandle, setLogHandle] = useState("");
  const [logBody, setLogBody] = useState("");
  const [logBusy, setLogBusy] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const scrollRef = useRef<HTMLDivElement>(null);
  const expandButtonRef = useRef<HTMLButtonElement>(null);
  const modeScrollRef = useRef(0);
  const wasExpandedRef = useRef(false);
  const threadTitleRef = useRef<HTMLHeadingElement>(null);
  const queueTitleRef = useRef<HTMLHeadingElement>(null);
  const pinnedToBottomRef = useRef(true);
  const scrolledThreadRef = useRef<string | null>(null);
  const listRequestRef = useRef(0);
  const threadRequestRef = useRef(0);
  const myId = me?.user_id ?? null;
  const reply = activeId ? drafts[activeId] ?? "" : "";
  const threadId = thread?.id;
  const messageCount = thread?.messages.length;

  function changeExpanded(next: boolean) {
    modeScrollRef.current = scrollRef.current?.scrollTop ?? 0;
    setExpanded(next);
  }

  useLayoutEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollTop = modeScrollRef.current;
  }, [expanded]);

  useEffect(() => {
    if (wasExpandedRef.current && !expanded) requestAnimationFrame(() => expandButtonRef.current?.focus());
    wasExpandedRef.current = expanded;
  }, [expanded]);

  const loadList = useCallback(async () => {
    const requestId = ++listRequestRef.current;
    setListLoading(true);
    setListFailed(false);
    if (filter === "mine" && !myId) {
      setConversations([]);
      setListLoading(false);
      return;
    }
    const params = new URLSearchParams();
    if (filter === "unassigned") params.set("unassigned", "true");
    else if (filter === "mine") params.set("assigned_to", myId!);
    else if (filter === "resolved") params.set("status", "resolved");
    if (query.trim()) params.set("q", query.trim());
    try {
      const rows = await api.get<InboxConversation[]>(`/inbox/conversations?${params}`);
      if (requestId === listRequestRef.current) setConversations(rows);
    } catch (e) {
      if (requestId === listRequestRef.current) {
        setError((e as ApiError).message);
        setListFailed(true);
      }
    } finally {
      if (requestId === listRequestRef.current) setListLoading(false);
    }
  }, [filter, query, myId]);

  const loadStats = useCallback(async () => {
    try {
      setStats(await api.get<InboxStats>("/inbox/stats"));
    } catch {
      /* stats are secondary */
    }
  }, []);

  useEffect(() => {
    queueMicrotask(() => void loadStats());
  }, [loadStats]);

  useEffect(() => {
    if (!me) return;
    api.get<InboxStaff[]>("/staff/directory").then(setTeam).catch(() => {});
  }, [me]);

  // Refetch when the filter or search changes; debounce typing (immediate for an
  // empty query / filter switch).
  useEffect(() => {
    const id = setTimeout(() => void loadList(), query.trim() ? 250 : 0);
    return () => {
      clearTimeout(id);
      listRequestRef.current += 1;
    };
  }, [loadList, query]);

  const openThread = useCallback(async (id: string, preserve = false) => {
    const requestId = ++threadRequestRef.current;
    if (!preserve) {
      setActiveId(id);
      setThread(null);
      setThreadLoading(true);
    }
    setError("");
    try {
      const updated = await api.get<InboxThread>(`/inbox/conversations/${id}`);
      if (requestId !== threadRequestRef.current) return;
      setThread(updated);
      void loadList();
      void loadStats();
    } catch (e) {
      if (requestId === threadRequestRef.current) setError((e as ApiError).message);
    } finally {
      if (requestId === threadRequestRef.current) setThreadLoading(false);
    }
  }, [loadList, loadStats]);

  useRealtimeEvent(["inbox.changed"], () => {
    void loadList();
    void loadStats();
    if (activeId) void openThread(activeId, true);
  });

  useEffect(() => {
    const timeline = scrollRef.current;
    if (!timeline || !threadId) return;
    if (scrolledThreadRef.current !== threadId || pinnedToBottomRef.current) {
      timeline.scrollTop = timeline.scrollHeight;
    }
    scrolledThreadRef.current = threadId;
  }, [threadId, messageCount]);

  useEffect(() => {
    if (threadId && window.matchMedia("(max-width: 1279px)").matches) threadTitleRef.current?.focus();
  }, [threadId]);

  const act = useCallback(
    async (id: string, path: string, body?: unknown): Promise<InboxThread | null> => {
      setBusy(id);
      setError("");
      try {
        const headers = path === "reply" ? { "Idempotency-Key": crypto.randomUUID() } : undefined;
        const updated = await api.post<InboxThread>(`/inbox/conversations/${id}/${path}`, body, headers);
        setThread((current) => current?.id === id ? updated : current);
        void loadList();
        void loadStats();
        return updated;
      } catch (e) {
        setError((e as ApiError).message);
        return null;
      } finally {
        setBusy(null);
      }
    },
    [loadList, loadStats],
  );

  async function sendReply() {
    if (!thread || !reply.trim() || busy) return;
    const id = thread.id;
    const body = reply.trim();
    if (await act(id, "reply", { body })) {
      setDrafts((current) => ({ ...current, [id]: "" }));
    }
  }

  async function draft() {
    if (!thread || busy) return;
    const id = thread.id;
    setBusy(id);
    setError("");
    try {
      const res = await api.post<{ body: string }>(`/inbox/conversations/${id}/draft`);
      setDrafts((current) => ({ ...current, [id]: res.body }));
    } catch (e) {
      setError((e as ApiError).message);
    } finally {
      setBusy(null);
    }
  }

  async function createInteractionLog(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const parsed = z.object({
      channel: z.enum(["phone", "walk_in"]),
      name: z.string().trim().min(1, "Contact name is required.").max(120),
      handle: z.string().max(254),
      body: z.string().trim().min(1, "Summary is required.").max(4000),
    }).refine((value) => value.channel !== "phone" || value.handle.trim().length > 0, {
      path: ["handle"], message: "Phone number is required for a phone call.",
    }).safeParse({ channel: logChannel, name: logName, handle: logHandle, body: logBody });
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Check the interaction details.");
      return;
    }
    setLogBusy(true); setError("");
    try {
      const created = await api.post<InboxThread>("/inbox/conversations/ingest", {
        channel: parsed.data.channel,
        handle: parsed.data.handle.trim() || `walk-in-${crypto.randomUUID()}`,
        contact_name: parsed.data.name,
        body: parsed.data.body,
      });
      setLogOpen(false); setLogName(""); setLogHandle(""); setLogBody("");
      setFilter("open"); setQuery("");
      await openThread(created.id);
      void loadList(); void loadStats();
      toast.success("Interaction saved to the inbox.");
    } catch (cause) {
      toast.error((cause as ApiError).message || "Could not save the interaction.");
    } finally { setLogBusy(false); }
  }

  const tabs = useMemo(
    () => [
      { value: "open" as Filter, label: "Open", count: stats?.open },
      { value: "unassigned" as Filter, label: "Unassigned", count: stats?.unassigned },
      { value: "mine" as Filter, label: "Mine", count: stats?.mine },
      { value: "resolved" as Filter, label: "Resolved", count: stats?.resolved },
    ],
    [stats],
  );

  useEffect(() => {
    if (ready) window.scrollTo(0, 0);
  }, [ready]);

  if (!ready) return <Spinner label="Loading inbox…" />;

  const who = (c: InboxConversation) => c.member_name || c.contact_name || c.contact_handle || "Unknown contact";

  // Belt-and-suspenders: narrow the fetched page client-side too, so typing
  // always filters immediately regardless of the server round-trip.
  const q = query.trim().toLowerCase();
  const visible = (conversations ?? []).filter((c) => {
    if (!q) return true;
    return (
      (c.member_name ?? "").toLowerCase().includes(q) ||
      (c.contact_name ?? "").toLowerCase().includes(q) ||
      c.contact_handle.toLowerCase().includes(q)
    );
  });
  const initialLoading = conversations === null && listLoading;
  const empty = !listLoading && !listFailed && conversations !== null && visible.length === 0 && !activeId;
  const emptyTitle = query.trim() ? "No matching conversations" : {
    open: "All caught up",
    unassigned: "Nothing needs assigning",
    mine: "Nothing assigned to you",
    resolved: "No resolved conversations",
  }[filter];
  const emptyHint = query.trim()
    ? "Try another name or contact detail, or clear the search."
    : {
      open: "New messages will appear here as they arrive.",
      unassigned: "Every active conversation has an owner.",
      mine: "Conversations assigned to you will appear here.",
      resolved: "Resolved conversations will stay here for reference.",
    }[filter];

  function changeFilter(next: Filter) {
    if (next === filter) return;
    listRequestRef.current += 1;
    threadRequestRef.current += 1;
    setFilter(next);
    setConversations(null);
    setThread(null);
    setActiveId(null);
    setExpanded(false);
    setError("");
  }

  function changeQuery(next: string) {
    listRequestRef.current += 1;
    setQuery(next);
  }

  function backToQueue() {
    threadRequestRef.current += 1;
    setActiveId(null);
    setThread(null);
    setExpanded(false);
    requestAnimationFrame(() => queueTitleRef.current?.focus());
  }

  return (
    <div className="inbox-workspace flex h-[calc(100dvh-2rem)] min-h-0 flex-col lg:h-[calc(100dvh-2.5rem)]">
      <header className="flex flex-wrap items-start justify-between gap-x-5 gap-y-3 pb-4">
        <div className="min-w-0">
          <h1 className="text-[22px] font-semibold leading-tight tracking-tight text-foreground sm:text-[28px]">Inbox</h1>
          <p className="mt-1 text-sm text-muted-foreground">Every member conversation, one shared queue</p>
        </div>
        <div className="flex min-h-9 items-center gap-3">
          {Boolean(stats?.unread) && <span className="text-xs font-medium text-foreground">{stats?.unread} unread</span>}
          <LiveIndicator className="text-xs" />
          <Button variant="secondary" className="h-9" onClick={() => setLogOpen(true)}>Log interaction</Button>
        </div>
      </header>

      <Sheet open={logOpen} onOpenChange={setLogOpen}><SheetContent><SheetHeader><SheetTitle>Log an interaction</SheetTitle><SheetDescription>Record a phone call or an in-person visit in the shared inbox.</SheetDescription></SheetHeader><SheetBody>
        <form onSubmit={(event) => void createInteractionLog(event)}>
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            <label className="text-xs text-muted-foreground">Interaction type<RadixSelect value={logChannel} onValueChange={(value) => setLogChannel(value as "phone" | "walk_in")}><SelectTrigger className="mt-1.5 h-10"><SelectValue /></SelectTrigger><SelectContent><SelectItem value="phone">Phone call</SelectItem><SelectItem value="walk_in">Walk-in visit</SelectItem></SelectContent></RadixSelect></label>
            <label className="text-xs text-muted-foreground">Contact name<input required maxLength={120} value={logName} onChange={(event) => setLogName(event.target.value)} className="mt-1.5 h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground" /></label>
            <label className="text-xs text-muted-foreground sm:col-span-2">{logChannel === "phone" ? "Phone number" : "Email or phone (optional)"}<input required={logChannel === "phone"} maxLength={254} value={logHandle} onChange={(event) => setLogHandle(event.target.value)} placeholder={logChannel === "walk_in" ? "Leave blank to label as walk-in" : "+1 555 0100"} className="mt-1.5 h-10 w-full rounded-md border border-border bg-background px-3 text-sm text-foreground" /></label>
            <label className="text-xs text-muted-foreground sm:col-span-2">Summary<textarea required maxLength={4000} rows={4} value={logBody} onChange={(event) => setLogBody(event.target.value)} placeholder="What did you discuss or resolve?" className="mt-1.5 w-full rounded-md border border-border bg-background px-3 py-2 text-sm text-foreground" /></label>
          </div>
          <div className="mt-5 flex justify-end gap-2"><Button type="button" variant="secondary" disabled={logBusy} onClick={() => setLogOpen(false)}>Cancel</Button><Button type="submit" disabled={logBusy} loading={logBusy}>Save to inbox</Button></div>
        </form>
      </SheetBody></SheetContent></Sheet>

      {error && (
        <div className="mb-3">
          <Alert onDismiss={() => setError("")}>{error}</Alert>
        </div>
      )}

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 border-b border-border pb-2">
        <CategoryTabs variant="underline" tabs={tabs} value={filter} onChange={changeFilter} />
        <div className="w-full sm:w-auto">
          <Input
            aria-label="Search conversations"
            placeholder="Search conversations…"
            value={query}
            onChange={(event) => changeQuery(event.target.value)}
            prefix={<Glyph className="h-3.5 w-3.5"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></Glyph>}
            className="w-full bg-background sm:w-64"
          />
        </div>
      </div>

      {(initialLoading || empty || (listFailed && conversations === null)) ? (
        <section className="mt-5 flex min-h-0 flex-1 flex-col items-center justify-center border-t border-border px-6 py-8 text-center" aria-live="polite">
          {initialLoading ? <Spinner label="Loading conversations…" /> : <>
            <div className="mb-4 text-foreground" aria-hidden="true">
              <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
                {listFailed ? (
                  <><circle cx="12" cy="12" r="9" /><path d="M12 7.5v6M12 16.5h.01" /></>
                ) : query.trim() ? (
                  <><circle cx="10.75" cy="10.75" r="6.75" /><path d="m16 16 4.25 4.25" /></>
                ) : (
                  <><path d="M4.5 5.25h15v10.5h-10L4.5 19.5V5.25Z" /><path d="m8.5 10.5 2.25 2.25 4.75-4.75" /></>
                )}
              </svg>
            </div>
            <h2 className="text-lg font-semibold tracking-tight text-foreground">{listFailed ? "Couldn’t load conversations" : emptyTitle}</h2>
            <p className="mt-2 max-w-sm text-sm leading-6 text-foreground">
              {listFailed ? "Check your connection and try again." : emptyHint}
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-2">
              {query.trim() && <Button variant="secondary" onClick={() => changeQuery("")}>Clear search</Button>}
              {filter !== "open" && <Button variant="secondary" onClick={() => changeFilter("open")}>View open</Button>}
              {(filter === "open" || listFailed) && <Button variant="secondary" onClick={() => void loadList()}>Refresh inbox</Button>}
            </div>
          </>}
        </section>
      ) : <div className="-mx-5 mt-2 grid min-h-0 flex-1 grid-rows-[minmax(0,1fr)] overflow-hidden border-y border-border bg-background sm:-mx-8 xl:grid-cols-[minmax(280px,320px)_minmax(0,1fr)]">
        {/* Queue */}
        <section aria-label="Conversation queue" className={`${activeId ? "hidden xl:flex" : "flex"} min-h-0 min-w-0 flex-col overflow-hidden bg-foreground/[0.015] xl:border-r xl:border-border`}>
          <div className="flex h-14 shrink-0 items-center justify-between border-b border-border px-4">
            <h2 ref={queueTitleRef} tabIndex={-1} className="text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-brand">Conversations</h2>
            <span className="text-xs tabular-nums text-muted-foreground">{listLoading ? "Updating…" : `${visible.length} shown`}</span>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {conversations === null ? (
              <div className="p-5"><Spinner label="Loading conversations…" /></div>
            ) : visible.length === 0 ? (
              <p className="px-4 py-8 text-center text-sm text-muted-foreground">{listLoading ? "Searching…" : "No conversations in this view."}</p>
            ) : (
              <ul className="space-y-1 p-2">
                {visible.map((c) => (
                  <li key={c.id}>
                    <button
                      type="button"
                      onClick={() => void openThread(c.id)}
                      aria-current={c.id === activeId ? "true" : undefined}
                      className={`flex min-h-[80px] w-full cursor-pointer items-start gap-3 rounded-lg border px-3 py-3 text-left transition-colors hover:bg-foreground/[0.04] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-brand ${
                        c.id === activeId ? "border-border bg-foreground/[0.07]" : "border-transparent"
                      }`}
                    >
                      <Avatar name={who(c)} size="sm" className="mt-0.5 shrink-0" />
                      <div className="min-w-0 flex-1">
                        <div className="flex min-w-0 items-baseline gap-2 leading-5">
                          <span className={`truncate text-sm text-foreground ${c.unread_count ? "font-semibold" : "font-medium"}`} title={who(c)}>{who(c)}</span>
                          <time dateTime={c.last_message_at} className="ml-auto shrink-0 text-[11px] tabular-nums text-muted-foreground">
                            {relTime(c.last_message_at)}
                          </time>
                        </div>
                        <div className="truncate text-xs leading-4 text-muted-foreground">
                            {c.preview_direction === "outbound" ? "You: " : ""}
                            {c.preview ?? "—"}
                        </div>
                        <div className="mt-1 flex min-w-0 items-center gap-1.5 text-[11px] leading-4 text-muted-foreground">
                          <ChannelIcon channel={c.channel} className="h-3.5 w-3.5 shrink-0" />
                          <span className="shrink-0">{channelOf(c.channel).label}</span>
                          {c.unread_count > 0 && <Badge tone="info" size="sm">{c.unread_count} new</Badge>}
                          {c.assigned_name ? (
                            <span className="min-w-0 truncate">· {c.assigned_name}</span>
                          ) : (
                            <Badge tone="warning" size="sm">Unassigned</Badge>
                          )}
                        </div>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>

        {/* Thread */}
        <ConversationWorkspace expanded={expanded} onExpandedChange={changeExpanded} onFocusToggle={() => expandButtonRef.current?.focus()}>
        <section aria-label="Conversation" className={`${activeId ? "flex" : "hidden xl:flex"} min-h-0 min-w-0 flex-col overflow-hidden ${expanded ? "h-full w-full" : ""}`}>
          {!thread ? (
            <div className="flex min-h-0 flex-1 flex-col">
              {activeId && <div className="border-b border-border px-4 py-2 xl:hidden"><button type="button" className="inline-flex h-8 items-center text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand" onClick={backToQueue}>← Back to conversations</button></div>}
              <div className="flex min-h-0 flex-1 flex-col items-center justify-center px-6 text-center">
                {threadLoading ? <Spinner label="Loading conversation…" /> : activeId ? (
                <>
                  <p className="text-sm text-muted-foreground">This conversation couldn’t be opened.</p>
                  <div className="mt-4 flex gap-2">
                    <Button variant="secondary" onClick={backToQueue}>Back to inbox</Button>
                    <Button onClick={() => void openThread(activeId)}>Retry</Button>
                  </div>
                </>
              ) : (
                <EmptyState
                  title="Choose a conversation"
                  hint="Select a conversation from the queue to view its history."
                />
                )}
              </div>
            </div>
          ) : (
            <>
              <div className="shrink-0 border-b border-border px-4 py-2.5 sm:px-5">
                {!expanded && <button type="button" className="mb-1 inline-flex h-8 items-center text-xs font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-brand xl:hidden" onClick={backToQueue}>← Back to conversations</button>}
                <div className="mx-auto flex w-full max-w-[1600px] flex-wrap items-center justify-between gap-x-3 gap-y-2">
                  <div className="flex min-w-0 flex-1 items-center gap-3">
                    <Avatar name={who(thread)} size="sm" className="shrink-0" />
                    <div className="min-w-0">
                      <h2 ref={threadTitleRef} tabIndex={-1} className="truncate text-sm font-semibold text-foreground focus-visible:outline-2 focus-visible:outline-brand" title={who(thread)}>{who(thread)}</h2>
                      <div className="mt-0.5 flex min-w-0 items-center gap-2 text-xs text-muted-foreground">
                        <ChannelIcon channel={thread.channel} className="h-3.5 w-3.5 shrink-0" />
                        <span className="shrink-0">{channelOf(thread.channel).label}</span>
                        {thread.contact_handle && <span className="truncate" title={thread.contact_handle}>· {thread.contact_handle}</span>}
                      </div>
                    </div>
                  </div>
                  <div className="grid w-full min-w-0 grid-cols-[minmax(0,1fr)_7rem_2.25rem] items-center gap-2 sm:w-[20.25rem] sm:shrink-0">
                    <RadixSelect value={thread.assigned_to ?? "__unassigned__"} disabled={busy === thread.id} onValueChange={(value) => void act(thread.id, "assign", { user_id: value === "__unassigned__" ? null : value })}><SelectTrigger aria-label="Assign conversation to staff" className="h-9 min-w-0 rounded-lg bg-foreground/[0.04] text-xs [&>span]:truncate"><SelectValue /></SelectTrigger><SelectContent align="end" side="bottom" collisionPadding={12}><SelectItem value="__unassigned__">Unassigned</SelectItem>{thread.assigned_to && !team.some((member) => member.user_id === thread.assigned_to) && <SelectItem value={thread.assigned_to}>{thread.assigned_name ?? "Current assignee"}</SelectItem>}{team.map((member) => <SelectItem key={member.user_id} value={member.user_id}>{member.name}{member.user_id === myId ? " (me)" : ` · ${titleCase(member.role)}`}</SelectItem>)}</SelectContent></RadixSelect>
                    <RadixSelect value={thread.status} disabled={busy === thread.id} onValueChange={(value) => void act(thread.id, "status", { status: value })}><SelectTrigger aria-label="Conversation status" className="h-9 min-w-0 rounded-lg bg-foreground/[0.04] text-xs"><SelectValue /></SelectTrigger><SelectContent align="end" side="bottom" collisionPadding={12}>{["open", "pending", "snoozed", "resolved"].map((s) => <SelectItem key={s} value={s}>{titleCase(s)}</SelectItem>)}</SelectContent></RadixSelect>
                    <Button ref={expandButtonRef} type="button" variant="ghost" className="h-9 w-9 shrink-0 rounded-lg border border-border px-0" aria-label={expanded ? "Collapse conversation" : "Expand conversation"} title={expanded ? "Collapse conversation" : "Expand conversation"} aria-pressed={expanded} onClick={() => changeExpanded(!expanded)}>{expanded ? <Minimize2 className="h-4 w-4" aria-hidden="true" /> : <Maximize2 className="h-4 w-4" aria-hidden="true" />}</Button>
                  </div>
                </div>
              </div>

              <div
                ref={scrollRef}
                onScroll={(event) => {
                  const timeline = event.currentTarget;
                  pinnedToBottomRef.current = timeline.scrollHeight - timeline.scrollTop - timeline.clientHeight < 80;
                }}
                className={`min-h-0 flex-1 overflow-y-auto bg-foreground/[0.01] px-4 py-5 sm:px-6 ${expanded ? "lg:px-10" : ""}`}
                role="region"
                aria-label="Message history"
              >
                <div className="mx-auto w-full max-w-4xl space-y-4">
                {thread.messages.length === 0 && <p className="py-10 text-center text-sm text-muted-foreground">No messages in this conversation yet.</p>}
                {thread.messages.map((m, index) => {
                  const out = m.direction === "outbound";
                  const date = messageDate(m.created_at);
                  const startsDay = index === 0 || messageDate(thread.messages[index - 1].created_at) !== date;
                  return (
                    <div key={m.id}>
                      {startsDay && <div className="py-3 text-center text-[11px] font-medium text-muted-foreground"><span className="rounded-full bg-foreground/[0.05] px-3 py-1">{date}</span></div>}
                      <div className={`flex ${out ? "justify-end" : "justify-start"}`}>
                        <div className={`flex max-w-[min(84%,38rem)] flex-col gap-1 ${out ? "items-end" : "items-start"}`}>
                          <div className={`max-w-full rounded-2xl px-4 py-2.5 text-sm leading-5 text-foreground ${out ? "rounded-br-sm bg-foreground/[0.08]" : "rounded-bl-sm border border-border bg-surface"} ${out && m.delivery_status === "failed" ? "border border-danger/40" : ""}`}>
                            <p className="whitespace-pre-wrap break-words">{m.body}</p>
                          </div>
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-muted-foreground">
                            {m.sender_kind === "ai" && <span>AI</span>}
                            <time dateTime={m.created_at}>{clockTime(m.created_at)}</time>
                            {out && <span className={m.delivery_status === "failed" ? "font-medium text-danger" : ""}>{m.delivery_status === "complained" ? "Complaint after delivery" : m.delivery_status === "delivered" ? "Delivered" : m.delivery_status === "sent" ? "Sent" : m.delivery_status === "sending" ? "Sending…" : m.delivery_status === "failed" ? "Not sent" : "Delivery unknown"}</span>}
                          </div>
                          {out && m.delivery_status === "failed" && (
                            <div className="flex max-w-full items-start gap-2 rounded-lg bg-danger/5 px-3 py-2 text-xs leading-4 text-danger" role="status">
                              <AlertCircle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                              <div className="min-w-0">
                                <span>{m.delivery_error || "Delivery failed. Check channel setup and try again."}</span>
                                {REPLY_CHANNELS.has(m.channel) && <button type="button" className="ml-2 font-semibold underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-brand disabled:opacity-40" disabled={busy === thread.id} onClick={() => void act(thread.id, `messages/${m.id}/retry`)}>Retry</button>}
                              </div>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
                </div>
              </div>

              <div className={`shrink-0 border-t border-border bg-background px-4 py-3 sm:px-5 ${expanded ? "lg:px-10" : "pr-20 sm:pr-20"}`}>
                <div className="mx-auto w-full max-w-4xl">
                {REPLY_CHANNELS.has(thread.channel) ? <>
                  <div className="mb-2.5 flex min-w-0 items-baseline gap-2">
                    <label htmlFor="inbox-reply" className="shrink-0 text-sm font-semibold text-foreground">{thread.channel === "phone" ? "Reply by SMS" : "Reply"}</label>
                    {thread.channel === "phone" && <span className="truncate text-xs text-muted-foreground" title={thread.contact_handle}>to {thread.contact_handle}</span>}
                  </div>
                  <div className="overflow-hidden rounded-xl border border-border bg-surface transition-colors focus-within:border-brand focus-within:ring-2 focus-within:ring-brand/20">
                    <textarea
                      id="inbox-reply"
                      value={reply}
                      onChange={(event) => setDrafts((current) => ({ ...current, [thread.id]: event.target.value }))}
                      aria-label="Draft reply"
                      disabled={busy === thread.id}
                      onKeyDown={(event) => {
                        if (event.key === "Enter" && !event.shiftKey && !event.nativeEvent.isComposing) {
                          event.preventDefault();
                          void sendReply();
                        }
                      }}
                      rows={2}
                      placeholder={thread.channel === "phone" ? "Write an SMS…" : "Write a reply…"}
                      className="block min-h-16 max-h-36 w-full resize-y bg-transparent px-4 pt-3 pb-2 text-sm leading-5 text-foreground placeholder:text-muted-foreground focus:outline-none disabled:cursor-not-allowed disabled:opacity-40"
                    />
                    <div className="flex items-center gap-3 border-t border-border px-3 py-2">
                      <Button variant="ghost" className="h-8 rounded-md px-2 text-xs" disabled={busy === thread.id} onClick={draft}><Sparkles className="h-3.5 w-3.5" aria-hidden="true" />AI draft</Button>
                      <span className="hidden text-xs text-muted-foreground lg:block">Enter to send · Shift+Enter for a new line</span>
                      <Button className="ml-auto h-9 shrink-0 rounded-lg px-4" disabled={!reply.trim() || busy === thread.id} onClick={sendReply} loading={busy === thread.id}>Send<Send className="h-3.5 w-3.5" aria-hidden="true" /></Button>
                    </div>
                  </div>
                  {thread.channel === "phone" && <p className="mt-2 text-xs leading-4 text-muted-foreground">Requires a connected SMS provider. Replies appear in a separate SMS conversation.</p>}
                </> : <div className="flex flex-wrap items-center justify-between gap-3 py-0.5">
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-foreground">Replies unavailable for {channelOf(thread.channel).label}</p>
                    <p className="mt-0.5 text-xs text-muted-foreground">{thread.channel === "phone" || thread.channel === "walk_in" ? "Record the next call or visit to continue this conversation." : "This channel does not support outbound messages."}</p>
                  </div>
                  {(thread.channel === "phone" || thread.channel === "walk_in") && <Button variant="secondary" className="h-9" onClick={() => { setLogChannel(thread.channel as "phone" | "walk_in"); setLogName(who(thread)); setLogHandle(thread.contact_handle ?? ""); setLogOpen(true); }}>Log interaction</Button>}
                </div>}
                </div>
              </div>
            </>
          )}
        </section>
        </ConversationWorkspace>
      </div>}
    </div>
  );
}
