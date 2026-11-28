"use client";

import { useEffect, useState } from "react";
import { Building2, CalendarDays, CircleDot, CreditCard, Layers, Mail, Phone, Repeat, Tag, Ticket, X } from "lucide-react";
import { api } from "@/lib/api";
import { money, statusTone, titleCase } from "@/lib/format";
import { planStatusLabel } from "@/lib/plans";
import { PlanFields } from "@/components/plans/PlanFields";
import { Badge, Spinner } from "@/components/ui";
import type { CompanyListItem, MemberDetailOut, MemberDirectoryItem, PlanOut } from "@/lib/types";
import type { Reference } from "./ReferencePicker";

/* ── RecordSidebar ────────────────────────────────────────────────────────
   The record a chat is about, beside the thread: opened by clicking a
   reference chip, by sending a message that references a record, or by
   naming one ("how is Sarah Chen doing?"). Anyone can ask for it with
   `openRecord({ kind, label })`. */

export const RECORD_EVENT = "record:open";

/** `auto` marks a record opened because a message mentioned it, not a click. */
export function openRecord(ref: Reference, auto = false) {
  window.dispatchEvent(new CustomEvent<Reference & { auto?: boolean }>(RECORD_EVENT, { detail: { ...ref, auto } }));
}

/** Listens for record-open requests; returns the current record and a closer. */
export function useOpenRecord(): [(Reference & { auto?: boolean }) | null, (r: Reference | null) => void] {
  const [ref, setRef] = useState<(Reference & { auto?: boolean }) | null>(null);
  useEffect(() => {
    const on = (e: Event) => setRef((e as CustomEvent<Reference & { auto?: boolean }>).detail);
    window.addEventListener(RECORD_EVENT, on);
    return () => window.removeEventListener(RECORD_EVENT, on);
  }, []);
  return [ref, setRef];
}

const plans = () => api.get<PlanOut[]>("/plans").catch(() => []);
const members = () => api.get<MemberDirectoryItem[]>("/members").catch(() => []);
const companies = () => api.get<CompanyListItem[]>("/companies").catch(() => []);

const memberName = (m: MemberDirectoryItem) => m.display_name || m.full_name || m.email;

/** The first record whose name appears in the text, for "open it when I name it". */
export async function findMentionedRecord(text: string): Promise<Reference | null> {
  const t = text.toLowerCase();
  if (t.trim().length < 3) return null;
  const [planList, memberList, companyList] = await Promise.all([plans(), members(), companies()]);
  const hit = <T,>(list: T[], name: (x: T) => string) =>
    list.map(name).filter((n) => n && n.length >= 4).sort((a, b) => b.length - a.length).find((n) => t.includes(n.toLowerCase()));
  const m = hit(memberList, memberName);
  if (m) return { kind: "member", label: m };
  const p = hit(planList, (x) => x.name);
  if (p) return { kind: "plan", label: p };
  const c = hit(companyList, (x) => x.name);
  if (c) return { kind: "company", label: c };
  return null;
}

type Loaded =
  | { kind: "plan"; plan: PlanOut }
  | { kind: "member"; detail: MemberDetailOut }
  | { kind: "company"; company: CompanyListItem }
  | { kind: "missing" };

const fmtDay = (iso: string) => new Date(iso).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

export function RecordSidebar({ reference, onClose }: { reference: Reference; onClose: () => void }) {
  const [loaded, setLoaded] = useState<{ key: string; value: Loaded } | null>(null);
  const key = `${reference.kind}:${reference.label}`;

  useEffect(() => {
    let live = true;
    void (async () => {
      const want = reference.label.toLowerCase();
      let value: Loaded = { kind: "missing" };
      if (reference.kind === "plan") {
        const plan = (await plans()).find((p) => p.name.toLowerCase() === want);
        if (plan) value = { kind: "plan", plan };
      } else if (reference.kind === "member") {
        const m = (await members()).find((x) => memberName(x).toLowerCase() === want || x.email.toLowerCase() === want);
        if (m) {
          try { value = { kind: "member", detail: await api.get<MemberDetailOut>(`/members/${m.member_id}`) }; } catch { /* stays missing */ }
        }
      } else {
        const company = (await companies()).find((c) => c.name.toLowerCase() === want);
        if (company) value = { kind: "company", company };
      }
      if (live) setLoaded({ key, value });
    })();
    return () => { live = false; };
  }, [key, reference.kind, reference.label]);

  const value = loaded?.key === key ? loaded.value : null;
  const title = reference.label;
  const sub =
    value?.kind === "plan" ? `${titleCase(value.plan.offer_kind ?? "membership")} · ${planStatusLabel(value.plan.status)}`
    : value?.kind === "member" ? value.detail.member.email
    : value?.kind === "company" ? titleCase(value.company.status)
    : titleCase(reference.kind);

  return (
    <aside aria-label={`${titleCase(reference.kind)}: ${title}`} className="record-side fixed inset-y-0 right-0 z-50 flex min-h-0 w-full max-w-[360px] shrink-0 flex-col border-l border-[var(--border)] bg-[var(--card)] shadow-xl md:static md:z-auto md:w-[360px] md:shadow-none">
      <div className="flex h-12 shrink-0 items-center gap-3 border-b border-[var(--border)] pl-5 pr-2">
        <span className="min-w-0 flex-1 truncate text-[13px] text-muted-foreground">{titleCase(reference.kind)}s <span className="mx-1 text-foreground/30">/</span> <span className="text-foreground">{title}</span></span>
        <button type="button" onClick={onClose} aria-label="Close record" className="grid size-9 shrink-0 place-items-center rounded-lg text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand/60">
          <X className="size-4" aria-hidden="true" />
        </button>
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div className="px-6 py-6">
          <div className="sheet-modal-tile" aria-hidden="true">{title.slice(0, 1).toUpperCase()}</div>
          <h2 className="mt-4 break-words text-base font-semibold leading-6 text-foreground">{title}</h2>
          <p className="mt-1 break-words text-[13px] leading-5 text-muted-foreground">{sub}</p>
        </div>
        <div className="border-t border-[var(--border)] px-6 pb-6 pt-5">
          {value && value.kind !== "missing" && <h3 className="mb-2 text-xs font-medium uppercase tracking-wide text-muted-foreground">Details</h3>}
          {value === null && <Spinner label="Loading record…" />}
          {value?.kind === "missing" && <p className="py-2 text-sm text-muted-foreground">This {reference.kind} isn&apos;t in this workspace any more.</p>}
          {value?.kind === "plan" && <PlanFields plan={value.plan} />}
          {value?.kind === "member" && (() => {
            const { member: m, subscription: s, payments } = value.detail;
            const collected = payments.filter((p) => p.status === "succeeded" || p.status === "partially_refunded").reduce((n, p) => n + p.amount - p.refunded_amount, 0);
            return (
              <dl className="record-props">
                <div><dt><CircleDot aria-hidden="true" />Status</dt><dd><Badge tone={statusTone(m.member_status)} size="sm">{titleCase(m.member_status)}</Badge></dd></div>
                <div><dt><Mail aria-hidden="true" />Email</dt><dd>{m.email}</dd></div>
                {m.phone && <div><dt><Phone aria-hidden="true" />Phone</dt><dd>{m.phone}</dd></div>}
                <div><dt><CalendarDays aria-hidden="true" />Joined</dt><dd>{fmtDay(m.created_at)}</dd></div>
                {s ? <>
                  <div><dt><Layers aria-hidden="true" />Plan</dt><dd>{s.plan_name}</dd></div>
                  <div><dt><Tag aria-hidden="true" />Price</dt><dd>{money(s.price_snapshot, s.currency)}</dd></div>
                  {s.current_period_end && <div><dt><Repeat aria-hidden="true" />Renews</dt><dd>{fmtDay(s.current_period_end)}</dd></div>}
                  {s.classes_remaining != null && <div><dt><Ticket aria-hidden="true" />Credits</dt><dd>{s.classes_remaining} left</dd></div>}
                </> : <div><dt><Layers aria-hidden="true" />Plan</dt><dd className="text-muted-foreground">No current plan</dd></div>}
                <div><dt><CreditCard aria-hidden="true" />Collected</dt><dd>{money(collected, s?.currency ?? payments[0]?.currency ?? "USD")}</dd></div>
              </dl>
            );
          })()}
          {value?.kind === "company" && (
            <dl className="record-props">
              <div><dt><Building2 aria-hidden="true" />Status</dt><dd>{titleCase(value.company.status)}</dd></div>
              <div><dt><Layers aria-hidden="true" />Seats</dt><dd>{value.company.occupied_seats} of {value.company.seat_capacity}</dd></div>
              <div><dt><CreditCard aria-hidden="true" />Outstanding</dt><dd>{money(value.company.outstanding_total)}</dd></div>
            </dl>
          )}
        </div>
      </div>
    </aside>
  );
}
