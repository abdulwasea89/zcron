"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ChevronRight, X, Users, Building2, Layers, Search } from "lucide-react";
import { api } from "@/lib/api";
import { titleCase } from "@/lib/format";
import type { CompanyListItem, MemberDirectoryItem, PlanOut } from "@/lib/types";

/* ── ReferencePicker ──────────────────────────────────────────────────────
   Pick an app record to reference in a prompt. The record is inserted as a
   plain `@kind:"label"` token, so the assistant page stays a single text
   protocol — no new message types — and the model can resolve the record with
   its existing lookup tools. */

export interface Reference {
  kind: "plan" | "member" | "company";
  label: string;
}

interface ReferenceItem extends Reference {
  sub: string;
}

const CATEGORIES = [
  { kind: "plan", label: "Plans", description: "Memberships, packs, and pricing", icon: Layers },
  { kind: "member", label: "Members", description: "People in your workspace", icon: Users },
  { kind: "company", label: "Companies", description: "Company accounts and organizations", icon: Building2 },
] as const;

export function ReferencePicker({
  onPick,
  onClose,
  placement = "above",
}: {
  onPick: (ref: Reference) => void;
  onClose: () => void;
  /** "below" on the welcome screen, where the heading sits above the composer. */
  placement?: "above" | "below";
}) {
  const [items, setItems] = useState<ReferenceItem[] | null>(null);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<Reference["kind"] | null>(null);
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") { event.preventDefault(); event.stopPropagation(); onClose(); }
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [onClose]);

  // Load once on open. Each source is best-effort: a failed list just drops
  // that kind from the picker rather than blocking the others.
  useEffect(() => {
    let cancelled = false;
    Promise.all([
      api.get<PlanOut[]>("/plans").catch(() => []),
      api.get<MemberDirectoryItem[]>("/members").catch(() => []),
      api.get<CompanyListItem[]>("/companies").catch(() => []),
    ]).then(([plans, members, companies]) => {
      if (cancelled) return;
      setItems([
        ...plans.map((p) => ({
          kind: "plan" as const,
          label: p.name,
          sub: titleCase(p.offer_kind ?? "membership"),
        })),
        ...members.map((m) => ({
          kind: "member" as const,
          label: m.display_name || m.full_name || m.email,
          sub: m.email,
        })),
        ...companies.map((c) => ({
          kind: "company" as const,
          label: c.name,
          sub: titleCase(c.status),
        })),
      ]);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const q = query.trim().toLowerCase();
  const matches = (items ?? []).filter(
    (it) => it.kind === category && (!q || it.label.toLowerCase().includes(q) || it.sub.toLowerCase().includes(q)),
  );


  return <>
    <button type="button" aria-label="Close reference picker" onClick={onClose} className="fixed inset-0 z-20 cursor-default" />
    <div role="region" aria-label="Reference a record" className={`glass absolute left-0 z-30 ${placement === "below" ? "top-full mt-3" : "bottom-full mb-3"} w-[min(360px,100%)] animate-pop-in overflow-hidden rounded-2xl border`}>
      <header className="flex h-12 items-center gap-2 border-b border-foreground/10 px-3">
        {category && <button type="button" aria-label="Back to categories" onClick={() => { setCategory(null); setQuery(""); }} className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground"><ArrowLeft className="size-4" /></button>}
        <h2 className="flex-1 px-1 text-sm font-medium">{CATEGORIES.find(item => item.kind === category)?.label ?? "Add a reference"}</h2>
        <button type="button" aria-label="Close references" onClick={onClose} className="rounded-full p-1.5 text-muted-foreground transition-colors hover:bg-foreground/[0.07] hover:text-foreground"><X className="size-4" /></button>
      </header>
      {category ? <>
        <div className="flex items-center gap-2 border-b border-foreground/10 px-4 py-2"><Search className="size-4 text-muted-foreground" aria-hidden="true" /><input key={category} autoFocus value={query} onChange={event => setQuery(event.target.value)} placeholder={`Search ${CATEGORIES.find(item => item.kind === category)?.label.toLowerCase()}…`} aria-label="Search records to reference" className="h-8 min-w-0 flex-1 bg-transparent text-sm text-foreground placeholder:text-muted-foreground focus:outline-none" /></div>
        <ul className="max-h-[min(280px,40dvh)] overflow-y-auto p-2">
          {items === null ? <li role="status" className="p-4 text-sm text-muted-foreground">Loading records…</li> : matches.length === 0 ? <li className="p-4 text-sm text-muted-foreground">No matching records.</li> : matches.slice(0, 30).map((item, index) => <li key={`${item.kind}:${item.label}:${index}`}>
            <button type="button" onClick={() => onPick({ kind: item.kind, label: item.label })} className="flex w-full flex-col gap-0.5 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07] focus-visible:outline-none"><span className="w-full truncate text-sm text-foreground">{item.label}</span><span className="w-full truncate text-xs text-muted-foreground">{item.sub}</span></button>
          </li>)}
        </ul>
      </> : <div className="flex flex-col gap-0.5 p-1.5">
        {CATEGORIES.map(({ kind, label, description, icon: Icon }) => <button key={kind} type="button" autoFocus={kind === "plan"} onClick={() => setCategory(kind)} className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-foreground/[0.07] focus-visible:bg-foreground/[0.07] focus-visible:outline-none">
          <Icon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
          <span className="min-w-0 flex-1"><span className="block text-sm font-medium text-foreground">{label}</span><span className="block text-xs text-muted-foreground">{description}</span></span>
          <ChevronRight className="size-4 text-muted-foreground" aria-hidden="true" />
        </button>)}
      </div>}
    </div>
  </>;
}
