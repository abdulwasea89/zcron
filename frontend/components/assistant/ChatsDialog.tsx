"use client";

import { useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import { Dialog } from "@/components/Dialog";
import type { AssistantConversationOut } from "@/lib/types";
import { SessionList, chatAgeDays } from "./SessionList";

/* ── ChatsDialog ──────────────────────────────────────────────────────────
   The sidebar's "More": every chat this user has in this org, as a modal
   rather than a page, so opening it doesn't cost you the screen you were on —
   the same reasoning as the settings modal.

   Search matches chat titles; the range filter narrows by last activity. The
   list itself is the assistant page's own SessionList, so buckets and ages
   are the same component, not a lookalike that drifts. */

const RANGES = [
  { key: "all", label: "All", test: () => true },
  { key: "today", label: "Today", test: (d: number) => d < 1 },
  { key: "week", label: "Last 7 days", test: (d: number) => d < 7 },
  { key: "month", label: "Last 30 days", test: (d: number) => d < 30 },
  { key: "older", label: "Older", test: (d: number) => d >= 30 },
] as const;

type RangeKey = (typeof RANGES)[number]["key"];

export function ChatsDialog({
  open,
  onClose,
  conversations,
  activeId,
  onPick,
}: {
  open: boolean;
  onClose: () => void;
  conversations: AssistantConversationOut[];
  activeId: string | null;
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const [range, setRange] = useState<RangeKey>("all");

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    const test = RANGES.find((r) => r.key === range)!.test;
    return conversations.filter((c) => test(chatAgeDays(c.last_message_at)) && (!q || c.title.toLowerCase().includes(q)));
  }, [conversations, query, range]);

  const total = conversations.length;
  const narrowed = query.trim() !== "" || range !== "all";
  const subtitle = narrowed
    ? `${filtered.length} of ${total} ${total === 1 ? "conversation" : "conversations"}`
    : `${total} ${total === 1 ? "conversation" : "conversations"}`;

  return (
    <Dialog open={open} onClose={onClose} title="Chats" subtitle={subtitle} className="max-w-xl">
      <div className="flex flex-col gap-3">
        <label className="relative block">
          <span className="sr-only">Search chats</span>
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <input
            autoFocus
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search chats"
            className="h-10 w-full rounded-xl border border-foreground/10 bg-foreground/[0.04] pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground transition-colors focus:border-brand focus:outline-none focus:ring-2 focus:ring-brand/20 [&::-webkit-search-cancel-button]:hidden"
          />
          {query && (
            <button
              type="button"
              aria-label="Clear search"
              onClick={() => setQuery("")}
              className="absolute right-2 top-1/2 flex size-6 -translate-y-1/2 items-center justify-center rounded-full text-muted-foreground transition-colors hover:bg-foreground/[0.08] hover:text-foreground"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          )}
        </label>

        <div role="radiogroup" aria-label="Filter by last activity" className="flex flex-wrap gap-1.5">
          {RANGES.map((r) => {
            const on = r.key === range;
            return (
              <button
                key={r.key}
                type="button"
                role="radio"
                aria-checked={on}
                onClick={() => setRange(r.key)}
                className={`h-8 rounded-full border px-3 text-[13px] transition-colors ${
                  on
                    ? "border-foreground/20 bg-foreground/[0.08] font-medium text-foreground"
                    : "border-foreground/10 text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground"
                }`}
              >
                {r.label}
              </button>
            );
          })}
        </div>

        {/* SessionList carries its own padding and scroll cap; the negative
            margin lets its rows run to the panel's edges. */}
        <div className="-mx-2 border-t border-foreground/10 pt-1">
          {filtered.length ? (
            <SessionList conversations={filtered} activeId={activeId ?? ""} onPick={onPick} highlight={query} />
          ) : (
            <div className="px-3 py-10 text-center">
              <p className="text-sm text-foreground">{total ? "No chats match" : "No chats yet"}</p>
              <p className="mt-1 text-xs text-muted-foreground">
                {total ? "Try another word or a wider date range." : "Past chats will appear here."}
              </p>
              {narrowed && total > 0 && (
                <button
                  type="button"
                  onClick={() => { setQuery(""); setRange("all"); }}
                  className="mt-3 text-xs font-medium text-brand hover:underline"
                >
                  Clear search and filters
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    </Dialog>
  );
}
