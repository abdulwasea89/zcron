"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { ArrowUpRight, CreditCard, Layers, Search, Users } from "lucide-react";
import { api } from "@/lib/api";
import { money, titleCase } from "@/lib/format";
import { navForRole } from "@/components/Sidebar";
import type { MemberDirectoryItem, PlanOut } from "@/lib/types";

/* ── CommandPalette ───────────────────────────────────────────────────────
   ⌘K / Ctrl+K from anywhere in the workspace: jump to a page, a member or a
   plan. Records load once, on first open, and are filtered locally so typing
   never waits on the network. Arrow keys move, Enter opens, 1–9 open by
   number, Escape closes. */

type Kind = "page" | "member" | "plan";
type Result = { id: string; kind: Kind; title: string; meta: string; href: string; dot?: "success" | "warning" | "danger" };

const FILTERS: { kind: Kind | "all"; label: string }[] = [
  { kind: "all", label: "All" },
  { kind: "page", label: "Pages" },
  { kind: "member", label: "Members" },
  { kind: "plan", label: "Plans" },
];

const KIND_LABEL: Record<Kind, string> = { page: "Page", member: "Members", plan: "Plans" };

function statusDot(status: string): Result["dot"] {
  if (status === "active") return "success";
  if (["grace", "frozen", "pending_payment", "pending_approval", "pending_activation"].includes(status)) return "warning";
  if (["expired", "banned", "cancelled"].includes(status)) return "danger";
  return undefined;
}

export function CommandPalette({ industry, role }: { industry?: string; role?: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<Kind | "all">("all");
  const [active, setActive] = useState(0);
  const [records, setRecords] = useState<Result[] | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const restoreFocus = useRef<HTMLElement | null>(null);

  const pages = useMemo<Result[]>(
    () =>
      navForRole(industry, role).map((item) => ({
        id: `page:${item.href}`,
        kind: "page",
        title: item.label,
        meta: item.href.replace("/app", "") || "/",
        href: item.href,
      })),
    [industry, role],
  );

  const close = useCallback(() => {
    setOpen(false);
    restoreFocus.current?.focus?.();
  }, []);

  // Global shortcut.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setOpen((o) => {
          if (!o) {
            restoreFocus.current = document.activeElement as HTMLElement;
            setQuery("");
            setActive(0);
          }
          return !o;
        });
      }
    }
    function onOpen() {
      restoreFocus.current = document.activeElement as HTMLElement;
      setQuery("");
      setActive(0);
      setOpen(true);
    }
    window.addEventListener("keydown", onKey);
    window.addEventListener("command-palette:open", onOpen);
    return () => {
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("command-palette:open", onOpen);
    };
  }, []);

  // Reset and load records on open.
  useEffect(() => {
    if (!open) return;
    requestAnimationFrame(() => inputRef.current?.focus());
    if (records !== null) return;
    let cancelled = false;
    Promise.all([
      api.get<MemberDirectoryItem[]>("/members").catch(() => []),
      api.get<PlanOut[]>("/plans").catch(() => []),
    ]).then(([members, plans]) => {
      if (cancelled) return;
      setRecords([
        ...members.map<Result>((m) => ({
          id: `member:${m.member_id}`,
          kind: "member",
          title: m.display_name || m.full_name || m.email,
          meta: [titleCase(m.member_status), m.email].filter(Boolean).join(" · "),
          href: `/app/members?member=${m.member_id}`,
          dot: statusDot(m.member_status),
        })),
        ...plans.map<Result>((p) => ({
          id: `plan:${p.id}`,
          kind: "plan",
          title: p.name,
          meta: `${money(Number(p.price))}${(p as PlanOut & { status?: string }).status ? ` · ${titleCase((p as PlanOut & { status?: string }).status!)}` : ""}`,
          href: "/app/plans",
        })),
      ]);
    });
    return () => {
      cancelled = true;
    };
  }, [open, records]);

  const results = useMemo(() => {
    const q = query.trim().toLowerCase();
    const all = [...pages, ...(records ?? [])].filter((r) => filter === "all" || r.kind === filter);
    if (!q) return filter === "all" ? pages.slice(0, 8) : all.slice(0, 30);
    const score = (r: Result) => {
      const t = r.title.toLowerCase();
      if (t.startsWith(q)) return 0;
      if (t.includes(q)) return 1;
      if (r.meta.toLowerCase().includes(q)) return 2;
      return 9;
    };
    return all
      .map((r) => [r, score(r)] as const)
      .filter(([, s]) => s < 9)
      .sort((a, b) => a[1] - b[1])
      .slice(0, 30)
      .map(([r]) => r);
  }, [query, filter, pages, records]);

  useEffect(() => {
    listRef.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView({ block: "nearest" });
  }, [active]);

  function go(r: Result | undefined) {
    if (!r) return;
    setOpen(false);
    router.push(r.href);
  }

  function onKeyDown(e: React.KeyboardEvent) {
    if (e.key === "ArrowDown") { e.preventDefault(); setActive((i) => Math.min(results.length - 1, i + 1)); }
    else if (e.key === "ArrowUp") { e.preventDefault(); setActive((i) => Math.max(0, i - 1)); }
    else if (e.key === "Enter") { e.preventDefault(); go(results[active]); }
    else if (e.key === "Escape") { e.preventDefault(); close(); }
    else if (e.key === "Tab") {
      e.preventDefault();
      const i = FILTERS.findIndex((f) => f.kind === filter);
      setFilter(FILTERS[(i + (e.shiftKey ? FILTERS.length - 1 : 1)) % FILTERS.length].kind);
      setActive(0);
    } else if (/^[1-9]$/.test(e.key) && (e.altKey || !query)) {
      const r = results[Number(e.key) - 1];
      if (r) { e.preventDefault(); go(r); }
    }
  }

  if (!open) return null;

  return createPortal(
    <div className="cmdk-root fixed inset-0 z-[300] flex items-start justify-center px-4 pt-[12vh]" onKeyDown={onKeyDown}>
      <button type="button" aria-label="Close search" className="cmdk-scrim absolute inset-0 cursor-default bg-black/30" onClick={close} />
      <div role="dialog" aria-modal="true" aria-label="Search" className="cmdk-panel glass relative flex max-h-[min(560px,76vh)] w-full max-w-[640px] flex-col overflow-hidden rounded-2xl border">
        <div className="flex items-center gap-3 border-b border-foreground/10 px-4">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <input
            ref={inputRef}
            value={query}
            onChange={(e) => { setQuery(e.target.value); setActive(0); }}
            placeholder="Search pages, members and plans"
            aria-label="Search"
            aria-controls="cmdk-list"
            aria-activedescendant={results[active] ? `cmdk-${results[active].id}` : undefined}
            className="h-14 min-w-0 flex-1 bg-transparent text-[15px] text-foreground placeholder:text-muted-foreground focus:outline-none"
          />
          <kbd className="cmdk-key">Esc</kbd>
        </div>

        <div role="radiogroup" aria-label="Filter results" className="flex gap-1.5 px-4 pt-3">
          {FILTERS.map((f) => (
            <button
              key={f.kind}
              type="button"
              role="radio"
              aria-checked={filter === f.kind}
              onClick={() => { setFilter(f.kind); setActive(0); inputRef.current?.focus(); }}
              className={`inline-flex h-7 items-center gap-1.5 rounded-lg border px-2.5 text-xs transition-colors ${
                filter === f.kind
                  ? "border-foreground/20 bg-foreground/[0.08] font-medium text-foreground"
                  : "border-foreground/10 text-muted-foreground hover:bg-foreground/[0.05] hover:text-foreground"
              }`}
            >
              {f.kind === "member" && <Users className="h-3.5 w-3.5" aria-hidden="true" />}
              {f.kind === "plan" && <Layers className="h-3.5 w-3.5" aria-hidden="true" />}
              {f.kind === "page" && <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />}
              {f.label}
            </button>
          ))}
        </div>

        <p className="px-4 pb-1 pt-3 text-xs text-muted-foreground">{query ? "Results" : filter === "all" ? "Jump to" : FILTERS.find((f) => f.kind === filter)?.label}</p>
        <ul id="cmdk-list" ref={listRef} role="listbox" className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-2 pb-2">
          {results.length === 0 && (
            <li className="px-3 py-10 text-center text-sm text-muted-foreground">
              {records === null && filter !== "page" ? "Loading…" : `No matches for “${query}”`}
            </li>
          )}
          {results.map((r, i) => {
            const on = i === active;
            const Icon = r.kind === "member" ? Users : r.kind === "plan" ? Layers : r.href.includes("payment") ? CreditCard : ArrowUpRight;
            return (
              <li
                key={r.id}
                id={`cmdk-${r.id}`}
                role="option"
                aria-selected={on}
                data-index={i}
                onMouseMove={() => setActive(i)}
                onClick={() => go(r)}
                className={`flex cursor-pointer items-center gap-3 rounded-xl px-2.5 py-2 ${on ? "bg-foreground/[0.07]" : ""}`}
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-foreground/10 bg-foreground/[0.03] text-muted-foreground">
                  <Icon className="h-4 w-4" aria-hidden="true" />
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm text-foreground">{r.title}</span>
                  <span className="flex items-center gap-1.5 truncate text-xs text-muted-foreground">
                    {KIND_LABEL[r.kind]}
                    <span aria-hidden="true">·</span>
                    {r.dot && <span className={`size-1.5 shrink-0 rounded-full cmdk-dot-${r.dot}`} aria-hidden="true" />}
                    <span className="truncate">{r.meta}</span>
                  </span>
                </span>
                {on && <span className="cmdk-open hidden sm:inline-flex">Open</span>}
                {i < 9 && <kbd className="cmdk-key">{i + 1}</kbd>}
              </li>
            );
          })}
        </ul>

        <div className="hidden items-center gap-4 border-t border-foreground/10 px-4 py-2.5 text-xs text-muted-foreground sm:flex">
          <span className="flex items-center gap-1.5"><kbd className="cmdk-key">↑</kbd><kbd className="cmdk-key">↓</kbd> Navigate</span>
          <span className="flex items-center gap-1.5"><kbd className="cmdk-key">Enter</kbd> Open</span>
          <span className="flex items-center gap-1.5"><kbd className="cmdk-key">Tab</kbd> Filter</span>
          <span className="ml-auto flex items-center gap-1.5"><kbd className="cmdk-key">Esc</kbd> Close</span>
        </div>
      </div>
    </div>,
    document.body,
  );
}
