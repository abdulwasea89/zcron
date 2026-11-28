"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { AssistantWindow } from "./AssistantWindow";
import type { Reference } from "./ReferencePicker";
import type { PlanOut } from "@/lib/types";

/* ── AssistantDock ────────────────────────────────────────────────────────
   Puts the floating prompt bar on every dashboard page and hands what you
   type to the assistant's own page.

   The dock owns no chat surface. Sending a prompt records it here and
   navigates to /app/assistant, where the thread is a real page — full width,
   with the recents column beside it. Nothing is rendered at the bottom of
   whatever page you happened to be on.

   The handoff rides on state rather than a query parameter, which works
   because this component lives in the dashboard *layout*: the layout is not
   remounted when you move between /app routes, so the same instance is still
   holding the prompt on the other side of the navigation. The assistant page
   takes it once and clears it, so arriving there later starts a blank thread
   rather than replaying the last thing you asked from somewhere else. */

/** A record the user opened the assistant *about* — e.g. "Ask AI" on a plan.
 *
 *  Frontend-only: it rides the same layout-state handoff as `prompt`, so the
 *  assistant page can render a record panel beside the thread and ground the
 *  opening question in the record that was on screen. */
export interface AssistantRecord {
  kind: "plan";
  plan: PlanOut;
}

interface AssistantDockValue {
  /** A prompt typed in the bar, waiting for the assistant page to take it. */
  prompt: string | null;
  /** Record a prompt and go to the assistant page. */
  ask: (prompt: string) => void;
  /** The page has taken the prompt — drop it so a later visit starts blank. */
  clearPrompt: () => void;
  /** What the current page is about, for the panel's prompt hint. */
  hint: string | null;
  setHint: (hint: string | null) => void;
  /** The record the pending prompt is about, if the assistant was opened from one. */
  record: AssistantRecord | null;
  /** Record a prompt *about a record* and go to the assistant page. */
  askAboutRecord: (prompt: string, record: AssistantRecord) => void;
  /** Dismiss the record panel without touching the thread. */
  clearRecord: () => void;
  pageReference: Reference | null;
  setPageReference: (reference: Reference | null) => void;
  /** Answer a prompt in the floating assistant window, over the current page. */
  askInWindow: (prompt: string, record?: Reference) => void;
}

const AssistantDockContext = createContext<AssistantDockValue | null>(null);

/** Lets any descendant hand a prompt to the assistant. */
export function useAssistantDock(): AssistantDockValue | null {
  return useContext(AssistantDockContext);
}

/** Lets a page describe itself to the assistant panel, so the field prompts
 *  the question that page can actually answer.
 *
 *  The hint is cleared on unmount, and that is load-bearing: the dock lives in
 *  the dashboard *layout*, so it survives navigation between /app routes. A
 *  hint set here would otherwise outlive its page and label the members list
 *  with whatever the plans page said. Clear-on-unmount means the next page
 *  either sets its own or falls back to the generic prompt. */
export function useAssistantHint(hint: string) {
  const setHint = useContext(AssistantDockContext)?.setHint;
  useEffect(() => {
    if (!setHint) return;
    setHint(hint);
    return () => setHint(null);
  }, [setHint, hint]);
}

/** The assistant's own page — where the chat actually lives. */
const ASSISTANT_PATH = "/app/assistant";

export function AssistantDock({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [prompt, setPrompt] = useState<string | null>(null);
  const [hint, setHintState] = useState<string | null>(null);
  const [record, setRecord] = useState<AssistantRecord | null>(null);
  const [pageReference, setPageReference] = useState<Reference | null>(null);
  const [win, setWin] = useState<{ open: boolean; prompt: string | null; key: number; record?: Reference }>({ open: false, prompt: null, key: 0 });
  const askInWindow = useCallback((text: string, rec?: Reference) => setWin((w) => ({ open: true, prompt: text, key: w.key + 1, record: rec })), []);

  const go = useCallback(() => router.push(ASSISTANT_PATH), [router]);

  // The plain bar prompt is record-less: asking from the dock is a fresh,
  // unscoped question. Off the assistant page it opens in the floating window
  // so you keep your place; on it, the page's own thread takes it.
  const ask = useCallback(
    (text: string) => {
      setRecord(null);
      if (pathname !== ASSISTANT_PATH) { askInWindow(text); return; }
      setPrompt(text);
      go();
    },
    [go, pathname, askInWindow],
  );

  // "Ask AI" on a record answers in the floating window, so you stay on the
  // record; the window's full-page layout shows the record beside the chat.
  const askAboutRecord = useCallback(
    (text: string, next: AssistantRecord) => {
      if (pathname !== ASSISTANT_PATH) { askInWindow(text, { kind: "plan", label: next.plan.name }); return; }
      setRecord(next);
      setPrompt(text);
      go();
    },
    [go, pathname, askInWindow],
  );


  const clearPrompt = useCallback(() => setPrompt(null), []);
  const clearRecord = useCallback(() => setRecord(null), []);
  const setHint = useCallback((next: string | null) => setHintState(next), []);

  const value = useMemo(
    () => ({ prompt, ask, clearPrompt, hint, setHint, record, askAboutRecord, clearRecord, askInWindow, pageReference, setPageReference }),
    [prompt, ask, clearPrompt, hint, setHint, record, askAboutRecord, clearRecord, askInWindow, pageReference],
  );

  const onAssistantPage = pathname === ASSISTANT_PATH;

  return (
    <AssistantDockContext.Provider value={value}>
      {/* The padding clears the collapsed assistant button so it never sits on
          the last row of a dense table. The assistant page has no button AND
          manages its own full height, so padding it would push the page 80px
          past the viewport — which is what made the whole page scroll and drag
          its toolbar and composer off-screen. */}
      <div className={onAssistantPage || pathname === "/app/inbox" ? undefined : "pb-20"}>{children}</div>

      {/* On the assistant page the button is withheld: that page already has
          the composer for the thread you are looking at, and a second input
          onto the same conversation would only be ambiguous. */}
      {!onAssistantPage && <AssistantShortcut onOpen={() => setWin((w) => ({ open: true, prompt: null, key: w.open ? w.key : w.key + 1 }))} />}
      {!onAssistantPage && (
        <AssistantWindow open={win.open} prompt={win.prompt} promptKey={win.key} record={win.record ?? null} onOpenPage={setPageReference} onClose={() => setWin((w) => ({ ...w, open: false }))} />
      )}
    </AssistantDockContext.Provider>
  );
}

/** "/" anywhere outside a text field opens the assistant window. */
function AssistantShortcut({ onOpen }: { onOpen: () => void }) {
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key !== "/" || e.metaKey || e.ctrlKey || e.altKey) return;
      const t = e.target as HTMLElement | null;
      if (t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(t.tagName))) return;
      e.preventDefault();
      onOpen();
    }
    function onEvent() { onOpen(); }
    window.addEventListener("keydown", onKey);
    window.addEventListener("assistant:open", onEvent);
    return () => { window.removeEventListener("keydown", onKey); window.removeEventListener("assistant:open", onEvent); };
  }, [onOpen]);
  return null;
}
