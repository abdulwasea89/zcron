"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { Alert, Badge, EmptyState, Spinner } from "@/components/ui";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { api, ApiError } from "@/lib/api";
import { fmtDate, money, statusTone, titleCase } from "@/lib/format";
import type { PeriodMemberDetails, PeriodPaymentDetails } from "@/lib/types";

export type Drill =
  | { kind: "money"; title: string; from: string; to: string; currency: string; method?: string; bucket?: string }
  | { kind: "members"; title: string; from: string; to: string; members: "new" | "ended" };

function when(iso: string) {
  return new Date(/[zZ]|[+-]\d\d:\d\d$/.test(iso) ? iso : `${iso}Z`).toLocaleString([], {
    month: "short", day: "numeric", year: "numeric", hour: "numeric", minute: "2-digit",
  });
}

/** Lists the payments, refunds, or members behind a number on the page. */
export function AnalyticsDrilldownSheet({ drill, onClose }: { drill: Drill | null; onClose: () => void }) {
  const [money_, setMoney] = useState<PeriodPaymentDetails | null>(null);
  const [members, setMembers] = useState<PeriodMemberDetails | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!drill) return;
    let active = true;
    queueMicrotask(() => { setMoney(null); setMembers(null); setError(""); });
    const params = new URLSearchParams({ date_from: drill.from, date_to: drill.to });
    const request = drill.kind === "money"
      ? (() => {
          params.set("currency", drill.currency);
          if (drill.method) params.set("method", drill.method);
          if (drill.bucket) params.set("bucket", drill.bucket);
          return api.get<PeriodPaymentDetails>(`/analytics/period/payments?${params}`).then((d) => { if (active) setMoney(d); });
        })()
      : (() => {
          params.set("kind", drill.members);
          return api.get<PeriodMemberDetails>(`/analytics/period/members?${params}`).then((d) => { if (active) setMembers(d); });
        })();
    request.catch((e) => { if (active) setError((e as ApiError).message || "Could not load the details."); });
    return () => { active = false; };
  }, [drill]);

  const loading = !error && ((drill?.kind === "money" && !money_) || (drill?.kind === "members" && !members));
  const exportQuery = drill ? `date_from=${money_?.date_from ?? drill.from}&date_to=${money_?.date_to ?? drill.to}` : "";

  return (
    <Sheet open={!!drill} onOpenChange={(open) => { if (!open) onClose(); }}>
      <SheetContent style={{ "--sheet-max-w": "720px" } as React.CSSProperties}>
        <SheetHeader>
          <SheetTitle>{drill?.title}</SheetTitle>
          <SheetDescription>
            {drill && `${fmtDate(drill.kind === "money" && money_ ? money_.date_from : drill.from)} – ${fmtDate(drill.kind === "money" && money_ ? money_.date_to : drill.to)}`}
            {drill?.kind === "money" && drill.method ? ` · ${titleCase(drill.method.replaceAll("_", " "))}` : ""}
          </SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-6">
          {error && <Alert>{error}</Alert>}
          {loading && <Spinner label="Loading details…" />}

          {drill?.kind === "money" && money_ && (
            <>
              <dl className="grid grid-cols-3 gap-4 text-sm">
                <div><dt className="text-muted-foreground">Collected</dt><dd className="mt-1 font-semibold tabular-nums">{money(Number(money_.gross), money_.currency)}</dd></div>
                <div><dt className="text-muted-foreground">Refunded</dt><dd className="mt-1 font-semibold tabular-nums">{money(Number(money_.refunds), money_.currency)}</dd></div>
                <div><dt className="text-muted-foreground">Net</dt><dd className="mt-1 font-semibold tabular-nums">{money(Number(money_.gross) - Number(money_.refunds), money_.currency)}</dd></div>
              </dl>
              <section aria-labelledby="drill-payments">
                <h3 id="drill-payments" className="mb-2 text-sm font-semibold">Payments · {money_.payment_count}</h3>
                {money_.payments.length === 0 ? <p className="text-sm text-muted-foreground">No payments collected.</p> : (
                  <div className="overflow-x-auto">
                    <table className={TABLE}>
                      <thead><tr className={THEAD_ROW}>
                        <th className={`${TH} ${CELL_FIRST}`}>When</th><th className={`${TH} ${CELL}`}>Member</th>
                        <th className={`${TH} ${CELL}`}>Plan</th><th className={`${TH} ${CELL}`}>Method</th>
                        <th className={`${TH} ${CELL_LAST} text-right`}>Amount</th>
                      </tr></thead>
                      <tbody>{money_.payments.map((p) => (
                        <tr key={p.payment_id} className={TR}>
                          <td className={`${TD} ${CELL_FIRST} py-2 text-muted-foreground`}>{when(p.at)}</td>
                          <td className={`${TD} ${CELL} py-2`}>
                            {p.member_id ? <Link href={`/app/members?member=${p.member_id}`} className="hover:underline">{p.member_name}</Link> : p.member_name}
                            {p.status !== "succeeded" && <span className="ml-2"><Badge tone={statusTone(p.status)}>{titleCase(p.status.replaceAll("_", " "))}</Badge></span>}
                          </td>
                          <td className={`${TD} ${CELL} py-2 text-muted-foreground`}>{p.plan_name ?? "—"}</td>
                          <td className={`${TD} ${CELL} py-2 text-muted-foreground`}>{titleCase(p.method.replaceAll("_", " "))}</td>
                          <td className={`${TD} ${CELL_LAST} py-2 text-right tabular-nums`}>{money(Number(p.amount), money_.currency)}</td>
                        </tr>
                      ))}</tbody>
                    </table>
                  </div>
                )}
              </section>
              <section aria-labelledby="drill-refunds">
                <h3 id="drill-refunds" className="mb-2 text-sm font-semibold">Refunds · {money_.refund_count}</h3>
                {money_.refunds_list.length === 0 ? <p className="text-sm text-muted-foreground">No refunds.</p> : (
                  <ul className="divide-y divide-border text-sm">{money_.refunds_list.map((r) => (
                    <li key={r.refund_id} className="flex items-center justify-between gap-3 py-2">
                      <span><span className="text-muted-foreground">{when(r.at)}</span> · {r.member_name}</span>
                      <span className="tabular-nums">-{money(Number(r.amount), money_.currency)}</span>
                    </li>
                  ))}</ul>
                )}
              </section>
              {money_.truncated && <p className="text-xs text-muted-foreground">Showing the 200 most recent of each. Export for the full list.</p>}
              <div className="flex flex-wrap gap-4 border-t border-border pt-4 text-sm">
                <a className="font-medium text-brand hover:underline" href={`/api/download/finance/payments.csv?${exportQuery}`}>Export payments (CSV)</a>
                <a className="font-medium text-brand hover:underline" href={`/api/download/finance/refunds.csv?${exportQuery}`}>Export refunds (CSV)</a>
              </div>
            </>
          )}

          {drill?.kind === "members" && members && (
            members.members.length === 0 ? (
              <EmptyState title="No members" hint={members.kind === "new" ? "No memberships started in this period." : "No memberships ended in this period."} />
            ) : (
              <div className="overflow-x-auto">
                <table className={TABLE}>
                  <thead><tr className={THEAD_ROW}>
                    <th className={`${TH} ${CELL_FIRST}`}>Member</th>
                    <th className={`${TH} ${CELL}`}>{members.kind === "new" ? "Joined" : "Ended"}</th>
                    {members.kind === "ended" && <th className={`${TH} ${CELL_LAST}`}>Plan</th>}
                  </tr></thead>
                  <tbody>{members.members.map((m) => (
                    <tr key={m.member_id} className={TR}>
                      <td className={`${TD} ${CELL_FIRST} py-2`}>
                        <Link href={`/app/members?member=${m.member_id}`} className="font-medium hover:underline">{m.name}</Link>
                        <span className="block text-xs text-muted-foreground">{m.email}</span>
                      </td>
                      <td className={`${TD} ${CELL} py-2 text-muted-foreground`}>
                        {fmtDate(m.at)}{m.status ? ` · ${titleCase(m.status)}` : ""}
                      </td>
                      {members.kind === "ended" && <td className={`${TD} ${CELL_LAST} py-2 text-muted-foreground`}>{m.plan_name ?? "—"}</td>}
                    </tr>
                  ))}</tbody>
                </table>
                {members.truncated && <p className="mt-2 text-xs text-muted-foreground">Showing the 200 most recent of {members.count}.</p>}
              </div>
            )
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  );
}
