"use client";

import { useCallback, useEffect, useState } from "react";
import { QRCodeSVG } from "qrcode.react";
import { CalendarDays, CreditCard, Layers, Phone, QrCode, Repeat, Tag, Ticket, UserCog, Users, Wallet, CircleDot, Mail, X } from "lucide-react";
import {
  Alert,
  Badge,
  Button,
  Card,
  CardHeader,
  EmptyState,
  Spinner,
} from "@/components/ui";
import { Dialog } from "@/components/Dialog";
import { FieldSelect, NONE } from "@/components/FieldSelect";
import { SelectItem } from "@/components/ui/select";
import {
  Sheet,
  SheetBody,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { api, ApiError } from "@/lib/api";
import { MemberProfileCard } from "@/components/members/MemberProfileCard";
import { MemberTagsCard } from "@/components/members/MemberTagsCard";
import { FamilyPlanCard } from "@/components/members/FamilyPlanCard";
import { MemberActivityTimeline, activityDate, type MemberActivityItem, type MemberActivityPage } from "@/components/members/MemberActivityTimeline";
import { money, statusTone, titleCase } from "@/lib/format";
import { useCurrentUser } from "@/hooks/useCurrentUser";
import type { AttendanceOut, MemberDetailOut, MemberDirectoryItem, PendingPaymentItem } from "@/lib/types";

type MemberCreditAccount = {
  currency: string;
  available_credit: number;
  transactions: { id: string; amount: number; description: string; created_at: string }[];
};

function roleBadge(role: string) {
  switch (role) {
    case "owner":
      return <Badge tone="warning">Owner</Badge>;
    case "manager":
      return <Badge tone="success">Manager</Badge>;
    case "trainer":
      return <Badge tone="info">Trainer</Badge>;
    case "front_desk":
      return <Badge tone="neutral">Front desk</Badge>;
    default:
      return null;
  }
}

function pendingTone(kind: string) {
  return kind === "failed_attempt" ? ("danger" as const) : ("warning" as const);
}

function PendingList({ items }: { items: PendingPaymentItem[] }) {
  if (items.length === 0) {
    return (
      <EmptyState
        title="No pending payments"
        hint="Nothing is owed and no payment is waiting to settle."
        icon={
          <svg className="h-7 w-7" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path strokeLinecap="round" strokeLinejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        }
      />
    );
  }
  return (
    <ul className="divide-y divide-[var(--border)]">
      {items.map((p) => (
        <li key={`${p.kind}-${p.payment_id ?? p.due_at ?? p.label}`} className="flex items-center gap-3 px-5 py-4">
          <Badge tone={pendingTone(p.kind)}>{titleCase(p.kind)}</Badge>
          <div className="min-w-0 flex-1">
            <p className="text-sm text-[var(--foreground)]">{p.label}</p>
            <p className="text-xs text-[var(--muted)]">
              {p.due_at ? `Due ${new Date(p.due_at).toLocaleDateString()}` : "No due date set"}
            </p>
          </div>
          {p.amount != null && (
            <div className="text-right">
              <div className="text-sm font-semibold tabular-nums text-[var(--foreground)]">{money(p.amount, p.currency ?? "USD")}</div>
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}



const METHOD_PATHS: Record<string, string> = {
  card:
    "M2.25 8.25h19.5M2.25 9h19.5m-16.5 5.25h6m-6 2.25h3m-3.75 3h15a2.25 2.25 0 002.25-2.25V6.75A2.25 2.25 0 0019.5 4.5h-15a2.25 2.25 0 00-2.25 2.25v10.5A2.25 2.25 0 004.5 19.5z",
  cash:
    "M12 6v12m-3-2.818l.879.659c1.171.879 3.07.879 4.242 0 1.172-.879 1.172-2.303 0-3.182C13.536 12.219 12.768 12 12 12c-.725 0-1.45-.22-2.003-.659-1.106-.879-1.106-2.303 0-3.182s2.9-.879 4.006 0l.415.33M21 12a9 9 0 11-18 0 9 9 0 0118 0z",
  bank_transfer:
    "M3 10h18M7 15h1m4 0h1m-7 4h12a3 3 0 003-3V8a3 3 0 00-3-3H6a3 3 0 00-3 3v8a3 3 0 003 3z",
  mobile_wallet:
    "M7 3h10a1 1 0 011 1v16a1 1 0 01-1 1H7a1 1 0 01-1-1V4a1 1 0 011-1zm5 14h.01M9 6h6",
};

function MethodCell({ method }: { method: string }) {
  return (
    <span className="inline-flex items-center gap-1.5 text-[var(--foreground-muted)]">
      <svg className="h-3.5 w-3.5 shrink-0 text-[var(--muted)]" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={METHOD_PATHS[method] ?? METHOD_PATHS.mobile_wallet} />
      </svg>
      {titleCase(method)}
    </span>
  );
}

/** Compact relative time: "just now", "3h ago", "12d ago", then a short date. */
function ago(iso: string): string {
  const s = Math.max(0, Math.floor((Date.now() - activityDate(iso).getTime()) / 1000));
  if (s < 60) return "just now";
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 30) return `${d}d ago`;
  return activityDate(iso).toLocaleDateString([], { month: "short", day: "numeric" });
}


/**
 * MemberDetailSheet — a member's full profile as an edge sheet.
 *
 * Opened from the members directory (keeps the table in view) or by deep link.
 * `memberId` drives it: null = closed. Loads the same `/members/{id}` payload the
 * old standalone page did, plus visits. The assign-trainer flow nests as its own
 * sheet; the QR dialog rides on top.
 */
export function MemberDetailSheet({
  memberId,
  onClose,
}: {
  memberId: string | null;
  onClose: () => void;
}) {
  const currentUser = useCurrentUser();
  const [data, setData] = useState<MemberDetailOut | null>(null);
  const [error, setError] = useState("");
  const [visits, setVisits] = useState<AttendanceOut[] | null>(null);
  const [activity, setActivity] = useState<MemberActivityItem[] | null>(null);
  const [qrOpen, setQrOpen] = useState(false);
  const [tab, setTab] = useState<"overview" | "visits" | "payments" | "pending" | "activity">("overview");
  const [detailSheet, setDetailSheet] = useState<"profile" | "visits" | "pending" | "payments" | "credits" | "activity" | null>(null);
  const [credits, setCredits] = useState<MemberCreditAccount[] | null>(null);
  const [creditsError, setCreditsError] = useState("");

  // Assign trainer sheet
  const [assignOpen, setAssignOpen] = useState(false);
  const [trainerOptions, setTrainerOptions] = useState<MemberDirectoryItem[]>([]);
  const [trainerChoice, setTrainerChoice] = useState("");
  const [assignError, setAssignError] = useState("");
  const [assignLoading, setAssignLoading] = useState(false);

  const isOwner = currentUser?.role === "owner";
  const canManage = isOwner || currentUser?.role === "manager";

  const loadActivity = useCallback(async (id: string) => {
    try {
      setActivity((await api.get<MemberActivityPage>(`/members/${id}/activity?limit=6`)).items);
    } catch {
      setActivity([]);
    }
  }, []);

  const load = useCallback(async (id: string) => {
    setError("");
    setData(null);
    try {
      setData(await api.get<MemberDetailOut>(`/members/${id}`));
    } catch (e) {
      setError((e as ApiError).message);
    }
    // Profile edits are audited, so refresh the activity summary with them.
    void loadActivity(id);
  }, [loadActivity]);

  useEffect(() => {
    if (!memberId) return;
    let active = true;
    queueMicrotask(() => {
      if (!active) return;
      setVisits(null);
      setActivity(null);
      setDetailSheet(null);
      setTab("overview");
      setQrOpen(false);
      setAssignOpen(false);
    });
    queueMicrotask(() => void load(memberId));
    queueMicrotask(() => {
      api
        .get<AttendanceOut[]>(`/attendance/members/${memberId}/visits`)
        .then(setVisits)
        .catch(() => setVisits([]));
    });
    return () => { active = false; };
  }, [memberId, load]);

  async function openAssign() {
    setAssignOpen(true);
    setTrainerChoice("");
    setAssignError("");
    try {
      setTrainerOptions(await api.get<MemberDirectoryItem[]>("/members?role=trainer"));
    } catch (e) {
      setAssignError((e as ApiError).message);
      setTrainerOptions([]);
    }
  }

  async function openCredits(id: string) {
    setDetailSheet("credits");
    setCredits(null);
    setCreditsError("");
    try {
      setCredits(await api.get<MemberCreditAccount[]>(`/members/${id}/credits`));
    } catch (e) {
      setCreditsError((e as ApiError).message);
    }
  }

  async function assignTrainer() {
    if (!trainerChoice || !memberId) return;
    setAssignError("");
    setAssignLoading(true);
    try {
      await api.post(`/members/${memberId}/trainers`, { trainer_member_id: trainerChoice });
      setAssignOpen(false);
      await load(memberId);
    } catch (e) {
      setAssignError((e as ApiError).message);
    } finally {
      setAssignLoading(false);
    }
  }

  async function unassignTrainer(trainerMemberId: string) {
    if (!memberId) return;
    setError("");
    try {
      await api.del(`/members/${memberId}/trainers/${trainerMemberId}`);
      await load(memberId);
    } catch (e) {
      setError((e as ApiError).message);
    }
  }

  const m = data?.member;
  const name = m ? m.display_name || m.full_name || m.email : "";
  const sub = data?.subscription;

  // Header summary numbers (lifetime collected excludes failed/pending attempts).
  const visitCount = visits?.length ?? 0;
  const collected = (data?.payments ?? [])
    .filter((p) => p.status === "succeeded" || p.status === "partially_refunded")
    .reduce((sum, p) => sum + (p.amount - p.refunded_amount), 0);
  const successfulPaymentCount = (data?.payments ?? []).filter(
    (payment) => payment.status === "succeeded" || payment.status === "partially_refunded",
  ).length;
  const unsettledPaymentCount = (data?.payments ?? []).filter(
    (payment) => payment.status === "pending" || payment.status === "failed",
  ).length;
  const currency = sub?.currency ?? data?.payments?.[0]?.currency ?? "USD";
  const recentActivity = (activity ?? []).slice(0, 6);
  const fmtDay = (iso: string) => new Date(iso).toLocaleDateString([], { month: "short", day: "numeric", year: "numeric" });

  const visitsTable = visits === null ? <div className="p-6"><Spinner label="Loading visits…" /></div> : visits.length === 0 ? <EmptyState title="No visits yet" hint="Member check-ins will appear here." /> : (
    <div className="overflow-x-auto">
      <table className={TABLE}>
        <thead><tr className={THEAD_ROW}>
          <th className={TH + " " + CELL_FIRST}>Date</th>
          <th className={TH + " " + CELL}>Time</th>
          <th className={TH + " " + CELL}>Method</th>
          <th className={TH + " " + CELL_LAST + " text-right"}>Ago</th>
        </tr></thead>
        <tbody>{visits.map((visit) => <tr key={visit.id} className={TR}>
          <td className={TD + " " + CELL_FIRST + " py-2.5 whitespace-nowrap"}>{new Date(visit.checked_in_at + "Z").toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}</td>
          <td className={TD + " " + CELL + " py-2.5 whitespace-nowrap"}>{new Date(visit.checked_in_at + "Z").toLocaleTimeString([], { hour: "numeric", minute: "2-digit" })}</td>
          <td className={TD + " " + CELL + " py-2.5"}><Badge tone="neutral" size="sm">{titleCase(visit.method)}</Badge></td>
          <td className={TD + " " + CELL_LAST + " py-2.5 text-right text-xs text-muted-foreground"}>{ago(visit.checked_in_at)}</td>
        </tr>)}</tbody>
      </table>
    </div>
  );

  const paymentsTable = !data ? <div className="p-6"><Spinner label="Loading payments…" /></div> : data.payments.length === 0 ? <EmptyState title="No payments yet" hint="Payments will appear here once they are recorded." /> : (
    <div className="overflow-x-auto">
      <table className={TABLE}>
        <thead><tr className={THEAD_ROW}>
          <th className={TH + " " + CELL_FIRST}>Date</th>
          <th className={TH + " " + CELL}>Method</th>
          <th className={TH + " " + CELL + " text-right"}>Amount</th>
          <th className={TH + " " + CELL + " text-right"}>Refunded</th>
          <th className={TH + " " + CELL_LAST}>Status</th>
        </tr></thead>
        <tbody>{data.payments.map((payment) => <tr key={payment.id} className={TR}>
          <td className={TD + " " + CELL_FIRST + " py-2.5 whitespace-nowrap"}>{fmtDay(payment.paid_at || payment.created_at)}</td>
          <td className={TD + " " + CELL + " py-2.5"}><MethodCell method={payment.method} /></td>
          <td className={TD + " " + CELL + " py-2.5 text-right tabular-nums"}>{money(payment.amount, payment.currency)}</td>
          <td className={TD + " " + CELL + " py-2.5 text-right tabular-nums"}>{payment.refunded_amount > 0 ? money(payment.refunded_amount, payment.currency) : "—"}</td>
          <td className={TD + " " + CELL_LAST + " py-2.5"}><Badge tone={statusTone(payment.status)} size="sm">{titleCase(payment.status)}</Badge></td>
        </tr>)}</tbody>
      </table>
    </div>
  );

  return (
    <>
      <Sheet
        open={!!memberId}
        onOpenChange={(open) => {
          if (!open) {
            setQrOpen(false);
            setAssignOpen(false);
            setDetailSheet(null);
            onClose();
          }
        }}
      >
        <SheetContent className="record-sheet" style={{ "--sheet-max-w": "1080px" } as React.CSSProperties}>
          {/* Record header: close, breadcrumb, quick actions. */}
          <div className="flex h-12 shrink-0 items-center gap-2 border-b border-[var(--border)] px-3">
            <SheetClose asChild>
              <button type="button" aria-label="Close" className="flex size-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground">
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </SheetClose>
            <SheetTitle className="flex min-w-0 items-center gap-1.5 text-[13px] font-normal">
              <Users className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
              <span className="text-muted-foreground">Members</span>
              <span className="text-muted-foreground/60">/</span>
              <span className="truncate font-medium text-foreground">{name || "Member"}</span>
            </SheetTitle>
            <SheetDescription className="sr-only">Member record</SheetDescription>
          </div>

          {error && <div className="p-4"><Alert>{error}</Alert></div>}
          {!data && !error && <div className="p-6"><Spinner label="Loading member…" /></div>}

          {data && m && (
            <div className="grid min-h-0 flex-1 md:grid-cols-[340px_minmax(0,1fr)]">
              {/* Left: who they are. */}
              <aside className="min-h-0 overflow-y-auto overscroll-contain border-[var(--border)] md:border-r">
                <div className="px-6 pb-5 pt-6">
                  <div className="flex size-14 items-center justify-center rounded-xl border border-[var(--border)] bg-[var(--secondary)] text-lg font-medium text-foreground" aria-hidden="true">
                    {(name || "?").split(/\s+/).map((w) => w[0]).slice(0, 2).join("").toUpperCase()}
                  </div>
                  <h2 className="mt-4 truncate text-[18px] font-medium text-foreground">{name}</h2>
                  <p className="mt-0.5 truncate text-[13px] text-muted-foreground">{m.email}</p>
                  <div className="mt-2 flex flex-wrap gap-1.5">{roleBadge(m.role)}<Badge tone={statusTone(m.member_status)} size="sm">{titleCase(m.member_status)}</Badge></div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    <Button variant="secondary" onClick={() => setDetailSheet("profile")}><UserCog className="h-4 w-4" aria-hidden="true" />Profile</Button>
                    <a href={`mailto:${m.email}`} className="inline-flex h-8 items-center gap-1.5 rounded-md border border-foreground/15 bg-card px-3 text-sm font-medium text-foreground transition-colors hover:bg-foreground/[0.04]"><Mail className="h-4 w-4" aria-hidden="true" />Email</a>
                    {m.role === "member" && <Button variant="secondary" onClick={() => setQrOpen(true)}><QrCode className="h-4 w-4" aria-hidden="true" />QR</Button>}
                    {canManage && <Button variant="secondary" onClick={() => void openCredits(m.member_id)}><Wallet className="h-4 w-4" aria-hidden="true" />Credits</Button>}
                  </div>
                </div>
                <div className="border-t border-[var(--border)] px-6 py-4">
                  <p className="mb-2 text-[13px] font-medium text-foreground">Details</p>
                  <dl className="record-props">
                    <div><dt><CalendarDays aria-hidden="true" />Joined</dt><dd>{fmtDay(m.created_at)}</dd></div>
                    {m.phone && <div><dt><Phone aria-hidden="true" />Phone</dt><dd>{m.phone}</dd></div>}
                    {sub ? <>
                      <div><dt><Layers aria-hidden="true" />Plan</dt><dd>{sub.plan_name}</dd></div>
                      <div><dt><Tag aria-hidden="true" />Price</dt><dd>{money(sub.price_snapshot, sub.currency)} <span className="text-muted-foreground">/ {sub.billing_type === "one_time_pack" ? "pack" : "cycle"}</span></dd></div>
                      <div><dt><CircleDot aria-hidden="true" />Plan status</dt><dd><Badge tone={statusTone(sub.status)} size="sm">{titleCase(sub.status)}</Badge></dd></div>
                      <div><dt><CalendarDays aria-hidden="true" />Started</dt><dd>{fmtDay(sub.started_at)}</dd></div>
                      {sub.current_period_end && <div><dt><Repeat aria-hidden="true" />Renews</dt><dd>{fmtDay(sub.current_period_end)}</dd></div>}
                      {sub.classes_remaining != null && <div><dt><Ticket aria-hidden="true" />Credits</dt><dd>{sub.classes_remaining}{sub.credits_allowance ? ` of ${sub.credits_allowance}` : " left"}</dd></div>}
                      {data.family_owner && <div><dt><Users aria-hidden="true" />{data.family_owner.billing_mode === "independent" ? "Household" : "Paid by"}</dt><dd>{data.family_owner.name}</dd></div>}
                    </> : <div><dt><Layers aria-hidden="true" />Plan</dt><dd className="text-muted-foreground">No current plan</dd></div>}
                    <div><dt><CreditCard aria-hidden="true" />Collected</dt><dd>{money(collected, currency)}</dd></div>
                  </dl>
                </div>
              </aside>

              {/* Right: what happened, in tabs. */}
              <section className="flex min-h-0 flex-col">
                <div role="tablist" aria-label="Member record" className="record-tabs flex h-12 shrink-0 items-end gap-1 overflow-x-auto border-b border-[var(--border)] px-4">
                  {([
                    ["overview", "Overview", null],
                    ["visits", "Visits", visits?.length ?? null],
                    ["payments", "Payments", data.payments.length],
                    ["pending", "Pending", data.pending_payments.length],
                    ["activity", "Activity", null],
                  ] as const).map(([key, label, count]) => (
                    <button key={key} type="button" role="tab" aria-selected={tab === key} onClick={() => setTab(key)}>
                      {label}{count !== null && <span className="ml-1.5 text-muted-foreground">{count}</span>}
                    </button>
                  ))}
                </div>
                <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5">
                  {tab === "overview" && (
                    <div className="space-y-4">
                      <div className="grid gap-3 sm:grid-cols-2">
                        <div className="record-card"><p>Collected to date</p><strong>{money(collected, currency)}</strong><span>{successfulPaymentCount} successful {successfulPaymentCount === 1 ? "payment" : "payments"}</span></div>
                        <div className="record-card"><p>Visits</p><strong>{visits === null ? "…" : visitCount}</strong><span>{visitCount === 1 ? "Check-in recorded" : "Check-ins recorded"}</span></div>
                        <div className="record-card"><p>Pending payments</p><strong className={data.pending_payments.length ? "text-warning" : ""}>{data.pending_payments.length}</strong><span>{unsettledPaymentCount ? `${unsettledPaymentCount} pending or failed attempts` : "Nothing waiting"}</span></div>
                        <div className="record-card"><p>Plan</p><strong className="truncate">{sub ? sub.plan_name : "None"}</strong><span>{sub?.current_period_end ? `Renews ${fmtDay(sub.current_period_end)}` : sub ? titleCase(sub.status) : "No current plan"}</span></div>
                      </div>
                      <div className="record-card">
                        <div className="mb-1 flex items-center justify-between"><p>Recent activity</p><button type="button" onClick={() => setTab("activity")} className="text-[12px] text-muted-foreground hover:text-foreground">View all →</button></div>
                        {activity === null ? <span>Loading activity…</span> : recentActivity.length === 0 ? <span>No member activity recorded yet.</span> : (
                          <ul className="divide-y divide-[var(--border)]">
                            {recentActivity.map((item) => (
                              <li key={item.id} className="flex items-center justify-between gap-3 py-2.5 text-[13px]">
                                <span className="min-w-0"><span className="block text-foreground">{item.title}</span><span className="line-clamp-1 block text-[12px] text-muted-foreground">{item.detail}{item.actor_name ? ` · ${item.actor_name}` : ""}</span></span>
                                <time className="shrink-0 text-[12px] text-muted-foreground" dateTime={item.at}>{activityDate(item.at).toLocaleDateString([], { month: "short", day: "numeric" })}</time>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>
                  )}
                  {tab === "visits" && visitsTable}
                  {tab === "payments" && paymentsTable}
                  {tab === "pending" && <PendingList items={data.pending_payments} />}
                  {tab === "activity" && memberId && (
                    <MemberActivityTimeline
                      memberId={memberId}
                      canWriteNotes={canManage}
                      onOpenSection={(section) => { if (section === "visits" || section === "payments") setTab(section); }}
                      onChanged={() => void loadActivity(memberId)}
                    />
                  )}
                </div>
              </section>
            </div>
          )}
        </SheetContent>
      </Sheet>

      <Sheet open={detailSheet === "profile"} onOpenChange={(open) => { if (!open) setDetailSheet(null); }}>
        <SheetContent style={{ "--sheet-max-w": "560px" } as React.CSSProperties}>
          <SheetHeader>
            <SheetTitle>Member profile</SheetTitle>
            <SheetDescription>{name} · contact, goals and family membership</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-4">
            {data && m && <>
              <MemberProfileCard key={m.member_id} memberId={m.member_id} profile={data.profile} canManage={canManage} onSaved={() => load(m.member_id)} />
              <MemberTagsCard key={`tags:${m.member_id}`} memberId={m.member_id} tags={m.tags ?? []} canManage={canManage} onSaved={() => load(m.member_id)} />
              <FamilyPlanCard key={`family:${m.member_id}`} detail={data} canManage={canManage} onSaved={() => load(m.member_id)} />
              {m.role === "member" && <Card>
                <CardHeader title="Trainers" subtitle="Staff assigned to this member" action={canManage ? <Button variant="secondary" onClick={() => void openAssign()}>Assign trainer</Button> : undefined} />
                {data.trainer_assignments.length === 0 ? <p className="px-5 pb-5 text-sm text-muted-foreground">No trainer assigned.</p> : <ul className="divide-y divide-foreground/[0.08]">{data.trainer_assignments.map((trainer) => <li key={trainer.trainer_member_id} className="flex items-center justify-between gap-3 px-5 py-3 text-sm"><span>{trainer.trainer_name}</span>{canManage && <button type="button" onClick={() => void unassignTrainer(trainer.trainer_member_id)} className="text-xs text-muted-foreground hover:text-danger">Remove</button>}</li>)}</ul>}
              </Card>}
            </>}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet open={detailSheet === "visits"} onOpenChange={(open) => { if (!open) setDetailSheet(null); }}>
        <SheetContent style={{ "--sheet-max-w": "560px" } as React.CSSProperties}>
          <SheetHeader>
            <SheetTitle>Visit history</SheetTitle>
            <SheetDescription>{visits === null ? "Loading member visits…" : visits.length + " recorded check-ins"}</SheetDescription>
          </SheetHeader>
          <SheetBody className="p-0">
            {m?.role === "member" && <div className="flex justify-end px-6 pt-4"><Button variant="secondary" onClick={() => setQrOpen(true)}>Show member QR</Button></div>}
            <div className="px-5 py-4">{visitsTable}</div>
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet open={detailSheet === "pending"} onOpenChange={(open) => { if (!open) setDetailSheet(null); }}>
        <SheetContent style={{ "--sheet-max-w": "560px" } as React.CSSProperties}>
          <SheetHeader>
            <SheetTitle>Pending payments</SheetTitle>
            <SheetDescription>{data ? data.pending_payments.length + " items needing attention" : "Loading payment status…"}</SheetDescription>
          </SheetHeader>
          <SheetBody className="p-0">
            {data && <PendingList items={data.pending_payments} />}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet open={detailSheet === "payments"} onOpenChange={(open) => { if (!open) setDetailSheet(null); }}>
        <SheetContent style={{ "--sheet-max-w": "720px" } as React.CSSProperties}>
          <SheetHeader>
            <SheetTitle>Payment history</SheetTitle>
            <SheetDescription>{data ? data.payments.length + " recorded payments · " + money(collected, currency) + " net collected" : "Loading payments…"}</SheetDescription>
          </SheetHeader>
          <SheetBody className="p-0">
            {paymentsTable}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet open={detailSheet === "credits"} onOpenChange={(open) => { if (!open) setDetailSheet(null); }}>
        <SheetContent style={{ "--sheet-max-w": "720px" } as React.CSSProperties}>
          <SheetHeader>
            <SheetTitle>Member credits</SheetTitle>
            <SheetDescription>{name} · account balances and recent ledger entries</SheetDescription>
          </SheetHeader>
          <SheetBody className="space-y-5">
            {creditsError && <Alert>{creditsError}</Alert>}
            {!credits && !creditsError && <Spinner label="Loading credit balances…" />}
            {credits && credits.length === 0 && <EmptyState title="No credit balance" hint="This member has no credit accounts yet." />}
            {credits?.map((account) => <section key={account.currency} className="border border-foreground/[0.1]">
              <div className="flex items-center justify-between gap-3 border-b border-foreground/[0.08] px-4 py-3">
                <span className="text-[12px] text-muted-foreground">Available {account.currency} credit</span>
                <strong className="text-[15px] tabular-nums">{money(account.available_credit / 100, account.currency)}</strong>
              </div>
              {account.transactions.length === 0 ? <p className="px-4 py-4 text-[12px] text-muted-foreground">No credit entries recorded.</p> : <div className="overflow-x-auto">
                <table className={TABLE}>
                  <thead><tr className={THEAD_ROW}>
                    <th className={TH + " " + CELL_FIRST}>Date</th>
                    <th className={TH + " " + CELL}>Description</th>
                    <th className={TH + " " + CELL_LAST + " text-right"}>Change</th>
                  </tr></thead>
                  <tbody>{account.transactions.map((entry) => <tr key={entry.id} className={TR}>
                    <td className={TD + " " + CELL_FIRST + " py-2.5 whitespace-nowrap"}>{new Date(entry.created_at).toLocaleDateString([], { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className={TD + " " + CELL + " py-2.5"}>{entry.description}</td>
                    <td className={TD + " " + CELL_LAST + " py-2.5 text-right tabular-nums"}>{money(entry.amount / 100, account.currency)}</td>
                  </tr>)}</tbody>
                </table>
                <p className="px-4 py-2 text-[11px] text-muted-foreground">Showing the 50 most recent entries.</p>
              </div>}
            </section>)}
          </SheetBody>
        </SheetContent>
      </Sheet>

      <Sheet open={detailSheet === "activity"} onOpenChange={(open) => { if (!open) setDetailSheet(null); }}>
        <SheetContent style={{ "--sheet-max-w": "560px" } as React.CSSProperties}>
          <SheetHeader>
            <SheetTitle>Member activity</SheetTitle>
            <SheetDescription>{name} · visits, bookings, billing, requests, forms, messages, tasks, and notes</SheetDescription>
          </SheetHeader>
          <SheetBody className="p-0">
            {memberId && detailSheet === "activity" && (
              <MemberActivityTimeline
                memberId={memberId}
                canWriteNotes={canManage}
                onOpenSection={(section) => {
                  if (section === "visits" || section === "payments") setDetailSheet(section);
                }}
                onChanged={() => void loadActivity(memberId)}
              />
            )}
          </SheetBody>
        </SheetContent>
      </Sheet>

      {/* Assign trainer: nested sheet over the member sheet. The trainer list is a
          Radix Select because the in-house one portals its listbox to <body>,
          which a Radix dialog makes inert. */}
      <Sheet open={assignOpen} onOpenChange={setAssignOpen}>
        <SheetContent>
          <SheetHeader className="flex items-start justify-between gap-4">
            <div className="min-w-0">
              <SheetTitle>Assign a trainer</SheetTitle>
              <SheetDescription>{`Choose a trainer for ${name}`}</SheetDescription>
            </div>
          </SheetHeader>
          <div className="flex min-h-0 flex-1 flex-col">
            <SheetBody className="space-y-4">
              {assignError && <Alert>{assignError}</Alert>}
              <FieldSelect
                label="Trainer"
                value={trainerChoice || NONE}
                onChange={(v) => setTrainerChoice(v === NONE ? "" : v)}
                disabled={trainerOptions.length === 0}
              >
                <SelectItem value={NONE}>
                  {trainerOptions.length === 0 ? "No trainers available" : "Select a trainer..."}
                </SelectItem>
                {trainerOptions.map((t) => (
                  <SelectItem key={t.member_id} value={t.member_id}>
                    {t.display_name || t.full_name || t.email}
                  </SelectItem>
                ))}
              </FieldSelect>
              <p className="flex items-center gap-1.5 text-xs text-[var(--foreground-muted)]">
                <svg className="h-3.5 w-3.5 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <circle cx="12" cy="12" r="10" />
                  <path d="M12 16v-4M12 8h.01" />
                </svg>
                A member can have several trainers. Invite staff with the Trainer role to unlock this list.
              </p>
            </SheetBody>
            <SheetFooter>
              <SheetClose asChild>
                <Button variant="secondary">Cancel</Button>
              </SheetClose>
              <Button onClick={assignTrainer} loading={assignLoading} disabled={!trainerChoice}>Assign</Button>
            </SheetFooter>
          </div>
        </SheetContent>
      </Sheet>

      <Dialog
        open={qrOpen}
        onClose={() => setQrOpen(false)}
        title="Member QR"
        subtitle={name}
      >
        <div className="flex flex-col items-center gap-3 px-6 pb-6">
          {m && (
            <>
              <div className="rounded-xl bg-white p-3">
                <QRCodeSVG value={`acron:member:${m.member_id}`} size={180} />
              </div>
              <p className="text-center text-xs text-[var(--muted)]">
                Scan this at the front desk to check in.
              </p>
              <p className="font-mono text-[10px] text-[var(--muted)]">{m.member_id}</p>
            </>
          )}
        </div>
      </Dialog>
    </>
  );
}
