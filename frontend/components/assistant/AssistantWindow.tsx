"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import Link from "next/link";
import { Check, Maximize2, Minimize2, PanelRight, PictureInPicture2, X } from "lucide-react";
import { ChatPanel } from "./ChatPanel";
import { RecordSidebar, useOpenRecord } from "./RecordSidebar";
import type { Reference } from "./ReferencePicker";

export type WindowLayout = "popup" | "drawer" | "full" | "min";

const LAYOUT_KEY = "acron.assistant.layout";
const LAYOUTS: { key: WindowLayout; label: string; icon: typeof PanelRight }[] = [
  { key: "drawer", label: "Side drawer", icon: PanelRight },
  { key: "full", label: "Full page", icon: Maximize2 },
  { key: "popup", label: "Pop up", icon: PictureInPicture2 },
  { key: "min", label: "Minimize", icon: Minimize2 },
];

/**
 * The assistant in a window over the page you're on: a draggable pop-up, a
 * side drawer or full page, or minimized to a pill. Each opening with a prompt
 * starts a fresh thread.
 */
export function AssistantWindow({
  prompt,
  promptKey,
  open,
  onClose,
  onOpenPage,
  record,
}: {
  prompt: string | null;
  promptKey: number;
  open: boolean;
  onClose: () => void;
  onOpenPage: (reference: Reference | null) => void;
  /** The record this chat was opened about, shown beside it in full page. */
  record: Reference | null;
}) {
  const [openRef, setOpenRef] = useOpenRecord();
  const [hideRecord, setHideRecord] = useState(false);
  const [layout, setLayoutState] = useState<WindowLayout>(() => {
    if (typeof window === "undefined") return "popup";
    const saved = window.localStorage.getItem(LAYOUT_KEY) as WindowLayout | null;
    return saved && saved !== "min" ? saved : "popup";
  });
  const [conversationId, setConversationId] = useState<string | null>(null);
  const [menu, setMenu] = useState(false);
  const [pos, setPos] = useState<{ x: number; y: number } | null>(null);
  const drag = useRef<{ dx: number; dy: number } | null>(null);
  const panelRef = useRef<HTMLDivElement>(null);
  const [seenKey, setSeenKey] = useState(promptKey);

  // A new prompt starts a new thread.
  if (promptKey !== seenKey) {
    setSeenKey(promptKey);
    setConversationId(null);
    setOpenRef(null);
    setHideRecord(false);
    if (layout === "min") setLayoutState("popup");
  }
  const shownRecord = hideRecord ? null : openRef ?? record;

  // Opening a record from a chip needs room: go full page.
  const [seenRef, setSeenRef] = useState<Reference | null>(null);
  if (openRef !== seenRef) {
    setSeenRef(openRef);
    if (openRef) { setHideRecord(false); if (!openRef.auto && layout !== "full") setLayoutState("full"); }
  }

  const setLayout = useCallback((next: WindowLayout) => {
    setLayoutState(next);
    setMenu(false);
    if (next !== "min") try { window.localStorage.setItem(LAYOUT_KEY, next); } catch { /* best effort */ }
  }, []);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") { if (menu) setMenu(false); else setLayout("min"); }
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open, menu, setLayout]);

  function startDrag(e: React.PointerEvent) {
    if (layout !== "popup" || (e.target as HTMLElement).closest("button, a")) return;
    const r = panelRef.current!.getBoundingClientRect();
    drag.current = { dx: e.clientX - r.left, dy: e.clientY - r.top };
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
  }
  function onDrag(e: React.PointerEvent) {
    if (!drag.current || !panelRef.current) return;
    const r = panelRef.current.getBoundingClientRect();
    const x = Math.min(Math.max(8, e.clientX - drag.current.dx), window.innerWidth - r.width - 8);
    const y = Math.min(Math.max(8, e.clientY - drag.current.dy), window.innerHeight - 56);
    setPos({ x, y });
  }
  function endDrag() { drag.current = null; }

  if (!open) return null;

  if (layout === "min") {
    return createPortal(
      <button type="button" onClick={() => setLayout("popup")} className="ai-pill fixed bottom-6 right-24 z-[90] flex h-11 items-center gap-2 rounded-full border border-[var(--border)] bg-[var(--popover)] pl-3 pr-4 text-[13px] text-foreground">
        <span className="ai-spark" aria-hidden="true" />Assistant
        <span className="text-muted-foreground">· open</span>
      </button>,
      document.body,
    );
  }

  const style = layout === "popup" && pos ? { left: pos.x, top: pos.y, right: "auto", bottom: "auto" } : undefined;

  return createPortal(
    <>
      {layout === "full" && <div className="fixed inset-0 z-[89] bg-black/30" onClick={() => setLayout("popup")} aria-hidden="true" />}
      <div
        ref={panelRef}
        role="dialog"
        aria-label="Assistant"
        data-layout={layout}
        style={style}
        className="ai-window fixed z-[90] flex flex-col overflow-hidden border border-[var(--border)] bg-[var(--popover)]"
      >
        <div
          className={`flex h-11 shrink-0 select-none items-center gap-2 border-b border-[var(--border)] pl-4 pr-2 ${layout === "popup" ? "cursor-grab active:cursor-grabbing" : ""}`}
          onPointerDown={startDrag}
          onPointerMove={onDrag}
          onPointerUp={endDrag}
        >
          <span className="ai-spark" aria-hidden="true" />
          <p className="min-w-0 flex-1 truncate text-[13px]">
            <span className="text-muted-foreground">Assistant / </span>
            <span className="text-foreground">{conversationId ? "Chat" : "New chat"}</span>
          </p>
          <Link href={conversationId ? `/app/assistant?c=${conversationId}` : "/app/assistant"} onClick={() => { onOpenPage(shownRecord); onClose(); }} className="rounded-md px-2 py-1 text-[12px] text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground">Open page</Link>
          <div className="relative">
            <button type="button" aria-label="Switch layout" aria-expanded={menu} onClick={() => setMenu((m) => !m)} className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground">
              <PanelRight className="h-4 w-4" aria-hidden="true" />
            </button>
            {menu && (
              <div role="menu" className="glass menu-motion absolute right-0 top-9 z-10 w-48 origin-top-right rounded-xl border p-1" data-state="open">
                <p className="px-2.5 pb-1 pt-1.5 text-xs font-medium text-muted-foreground">Switch layout</p>
                {LAYOUTS.map(({ key, label, icon: Icon }) => (
                  <button key={key} type="button" role="menuitemradio" aria-checked={layout === key} onClick={() => setLayout(key)} className="flex h-8 w-full items-center gap-2 rounded-md px-2.5 text-left text-[13px] text-foreground hover:bg-foreground/[0.06]">
                    <Icon className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                    <span className="flex-1">{label}</span>
                    {layout === key && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
          <button type="button" aria-label="Close assistant" onClick={onClose} className="flex size-7 items-center justify-center rounded-md text-muted-foreground hover:bg-foreground/[0.06] hover:text-foreground">
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
        <div className="flex min-h-0 flex-1">
          <div className="ai-window-body flex min-h-0 min-w-0 flex-1 flex-col">
            <ChatPanel
              key={promptKey}
              conversationId={conversationId}
              initialPrompt={conversationId ? null : prompt}
              onCreated={setConversationId}
              onRailRefresh={() => {}}
            />
          </div>
          {layout === "full" && shownRecord && (
            <RecordSidebar reference={shownRecord} onClose={() => { setOpenRef(null); setHideRecord(true); }} />
          )}
        </div>
      </div>
    </>,
    document.body,
  );
}
