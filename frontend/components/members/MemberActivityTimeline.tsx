"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { Button, CategoryTabs, EmptyState, Spinner, Textarea } from "@/components/ui";
import { api, ApiError } from "@/lib/api";

export type ActivityCategory = "visits" | "classes" | "billing" | "membership" | "messages" | "notes" | "staff";

export type MemberActivityItem = {
  id: string;
  category: ActivityCategory;
  at: string;
  title: string;
  detail: string;
  actor_name: string | null;
  /** A web route, or `sheet:<section>` for a section of the member sheet. */
  link: string | null;
};

export type MemberActivityPage = {
  items: MemberActivityItem[];
  next_cursor: string | null;
  categories: ActivityCategory[];
};

type Filter = "all" | ActivityCategory;

const FILTERS: { value: Filter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "billing", label: "Billing" },
  { value: "visits", label: "Visits" },
  { value: "classes", label: "Classes" },
  { value: "membership", label: "Membership" },
  { value: "messages", label: "Messages" },
  { value: "notes", label: "Notes" },
  { value: "staff", label: "Staff" },
];

const CATEGORY_LABEL: Record<ActivityCategory, string> = {
  visits: "Visit", classes: "Class", billing: "Billing", membership: "Membership",
  messages: "Message", notes: "Note", staff: "Staff",
};

export function activityDate(iso: string) {
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`);
}

function dayKey(iso: string) {
  return activityDate(iso).toLocaleDateString([], { year: "numeric", month: "long", day: "numeric" });
}

/**
 * Full member history: every record type in one newest-first list, filterable
 * by category, paged with the API's cursor, with an append-only notes composer
 * for owners and managers.
 */
export function MemberActivityTimeline({
  memberId,
  canWriteNotes,
  onOpenSection,
  onChanged,
}: {
  memberId: string;
  canWriteNotes: boolean;
  /** Opens a section of the surrounding member sheet (e.g. "payments"). */
  onOpenSection: (section: string) => void;
  /** Called after a note is added so summaries elsewhere can refresh. */
  onChanged?: () => void;
}) {
  const [filter, setFilter] = useState<Filter>("all");
  const [items, setItems] = useState<MemberActivityItem[] | null>(null);
  const [cursor, setCursor] = useState<string | null>(null);
  // Categories this viewer may see, learned from the unfiltered page.
  const [allowed, setAllowed] = useState<ActivityCategory[] | null>(null);
  const [error, setError] = useState("");
  const [loadingMore, setLoadingMore] = useState(false);
  const [note, setNote] = useState("");
  const [saving, setSaving] = useState(false);
  const noteKey = useRef("");
  const request = useRef(0);

  const fetchPage = useCallback(async (next: string | null, append: boolean) => {
    const id = ++request.current;
    const params = new URLSearchParams({ limit: "50" });
    if (filter !== "all") params.set("types", filter);
    if (next) params.set("cursor", next);
    try {
      const page = await api.get<MemberActivityPage>(`/members/${memberId}/activity?${params}`);
      if (id !== request.current) return;
      setItems((prev) => (append && prev ? [...prev, ...page.items] : page.items));
      setCursor(page.next_cursor);
      if (filter === "all") setAllowed(page.categories);
      setError("");
    } catch (e) {
      if (id !== request.current) return;
      setError((e as ApiError).message || "Could not load activity.");
      if (!append) setItems([]);
    }
  }, [memberId, filter]);

  useEffect(() => {
    queueMicrotask(() => {
      setItems(null);
      setCursor(null);
      void fetchPage(null, false);
    });
  }, [fetchPage]);

  async function loadMore() {
    if (!cursor || loadingMore) return;
    setLoadingMore(true);
    await fetchPage(cursor, true);
    setLoadingMore(false);
  }

  async function addNote() {
    const body = note.trim();
    if (!body || saving) return;
    setSaving(true);
    noteKey.current ||= crypto.randomUUID();
    try {
      await api.post(`/members/${memberId}/notes`, { body }, { "Idempotency-Key": noteKey.current });
      setNote("");
      noteKey.current = "";
      toast.success("Note added.");
      onChanged?.();
      if (filter === "all" || filter === "notes") await fetchPage(null, false);
    } catch (e) {
      toast.error((e as ApiError).message || "Could not add the note.");
    } finally {
      setSaving(false);
    }
  }

  // Hides filters for categories the API withholds from this role (e.g. messages).
  const tabs = FILTERS.filter((f) => f.value === "all" || !allowed || allowed.includes(f.value));

  return (
    <div className="flex min-h-0 flex-col">
      {canWriteNotes && (
        <form
          className="space-y-2 border-b border-foreground/[0.08] px-5 py-4"
          onSubmit={(event) => { event.preventDefault(); void addNote(); }}
        >
          <Textarea
            label="Add a staff note"
            labelVariant="sentence"
            rows={2}
            maxLength={2000}
            value={note}
            disabled={saving}
            onChange={(event) => { setNote(event.target.value); noteKey.current = ""; }}
            placeholder="Visible to owners and managers. Notes can't be edited or deleted."
          />
          <div className="flex items-center justify-between gap-3">
            <span className="text-[11px] tabular-nums text-muted-foreground">{note.length}/2000</span>
            <Button type="submit" disabled={!note.trim()} loading={saving}>Add note</Button>
          </div>
        </form>
      )}

      <div className="px-5 pt-3">
        <CategoryTabs tabs={tabs} value={filter} onChange={setFilter} className="flex-wrap" />
      </div>

      {error && <p role="alert" className="px-5 pt-3 text-[13px] text-danger">{error}</p>}

      {items === null ? (
        <div className="p-6"><Spinner label="Loading activity…" /></div>
      ) : items.length === 0 ? (
        <EmptyState
          title={filter === "all" ? "No activity yet" : "Nothing in this category"}
          hint="Visits, bookings, payments, requests, forms, messages, tasks, and notes appear here."
        />
      ) : (
        <ol className="px-5 pb-4" aria-label="Member activity">
          {items.map((item, index) => {
            const day = dayKey(item.at);
            const header = index === 0 || day !== dayKey(items[index - 1].at);
            return (
              <li key={item.id}>
                {header && (
                  <h3 className="sticky top-0 z-[1] -mx-5 mt-2 bg-[var(--surface)] px-5 py-2 text-[11px] font-medium text-muted-foreground">
                    {day}
                  </h3>
                )}
                <TimelineRow item={item} onOpenSection={onOpenSection} />
              </li>
            );
          })}
        </ol>
      )}

      {items && cursor && (
        <div className="px-5 pb-5">
          <Button type="button" variant="secondary" className="w-full" loading={loadingMore} onClick={() => void loadMore()}>
            Load older activity
          </Button>
        </div>
      )}
    </div>
  );
}

function TimelineRow({ item, onOpenSection }: { item: MemberActivityItem; onOpenSection: (section: string) => void }) {
  const time = activityDate(item.at).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
  const isNote = item.category === "notes";
  const open = item.link?.startsWith("sheet:") ? (
    <button type="button" onClick={() => onOpenSection(item.link!.slice(6))} className="text-[11px] font-medium text-brand hover:underline">
      Open
    </button>
  ) : item.link ? (
    <Link href={item.link} className="text-[11px] font-medium text-brand hover:underline">Open</Link>
  ) : null;

  return (
    <div className="flex items-start gap-3 border-b border-foreground/[0.07] py-3 text-[13px] last:border-b-0">
      <span className="mt-0.5 w-[74px] shrink-0 text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
        {CATEGORY_LABEL[item.category]}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-foreground">{item.title}</span>
        <span className={isNote ? "mt-1 block whitespace-pre-wrap break-words text-foreground/90" : "mt-0.5 block text-muted-foreground"}>
          {item.detail}
        </span>
        {item.actor_name && <span className="mt-0.5 block text-[11px] text-muted-foreground">by {item.actor_name}</span>}
      </span>
      <span className="flex shrink-0 flex-col items-end gap-1">
        <time className="text-xs text-muted-foreground" dateTime={item.at}>{time}</time>
        {open}
      </span>
    </div>
  );
}
