"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { Avatar, Badge, Button, EmptyState, Spinner } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { fmtDate, money, statusTone, titleCase } from "@/lib/format";
import type { PayAdvance } from "@/lib/types";

/**
 * Owner review of staff pay-advance requests. Approval sets the repayment
 * schedule; payroll drafts then deduct it automatically until the advance is
 * repaid. The money itself is paid outside Acron.
 */
export function PayrollAdvancesPanel({
  advances,
  currency,
  onChanged,
}: {
  advances: PayAdvance[] | null;
  currency: string;
  onChanged: () => Promise<void> | void;
}) {
  if (advances === null) return <Spinner label="Loading advances…" />;
  if (advances.length === 0) {
    return (
      <EmptyState
        title="No advance requests"
        hint="Staff request advances from My pay. Approved advances are repaid automatically from later payroll runs."
      />
    );
  }
  const pending = advances.filter((a) => a.status === "requested");
  const others = advances.filter((a) => a.status !== "requested");
  const outstanding = others.filter((a) => a.status === "approved").reduce((sum, a) => sum + a.remaining, 0);
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-3 overflow-hidden rounded-lg border border-border bg-card">
        {[
          { label: "Waiting for review", value: String(pending.length), tone: pending.length ? "text-warning" : "text-foreground" },
          { label: "Requested, pending", value: money(pending.reduce((sum, a) => sum + a.amount, 0), currency), tone: "text-foreground" },
          { label: "Still to be repaid", value: money(outstanding, currency), tone: "text-foreground" },
        ].map((tile, i) => (
          <div key={tile.label} className={`px-4 py-3.5 ${i ? "border-l border-border" : ""}`}>
            <p className="text-xs text-muted-foreground">{tile.label}</p>
            <p className={`mt-1 text-xl font-semibold tabular-nums ${tile.tone}`}>{tile.value}</p>
          </div>
        ))}
      </div>

      <section aria-labelledby="advances-pending">
        <div className="mb-3 flex items-center gap-2">
          <h2 id="advances-pending" className="text-sm font-semibold">Waiting for review</h2>
          <span className={`rounded-full px-2 py-px text-[11px] font-medium ${pending.length ? "bg-warning-bg text-warning" : "bg-foreground/[0.06] text-muted-foreground"}`}>{pending.length}</span>
        </div>
        <p className="-mt-1 mb-3 text-xs text-muted-foreground">Approving sets the repayment per payroll run. Pay the advance outside Acron; later payroll drafts deduct it automatically.</p>
        {pending.length === 0 ? (
          <p className="rounded-lg border border-dashed border-border px-4 py-5 text-center text-sm text-muted-foreground">No requests are waiting.</p>
        ) : (
          <div className="space-y-3">
            {pending.map((a) => <ReviewCard key={a.id} advance={a} currency={currency} onChanged={onChanged} />)}
          </div>
        )}
      </section>

      {others.length > 0 && (
        <section aria-labelledby="advances-history">
          <h2 id="advances-history" className="mb-3 text-sm font-semibold">Approved and past advances</h2>
          <div className="overflow-x-auto">
            <table className={`${TABLE} min-w-[680px]`}>
              <thead>
                <tr className={THEAD_ROW}>
                  <th className={`${TH} ${CELL_FIRST}`}>Staff</th>
                  <th className={`${TH} ${CELL}`}>Requested</th>
                  <th className={`${TH} ${CELL}`}>Reason</th>
                  <th className={`${TH} ${CELL} text-right`}>Amount</th>
                  <th className={`${TH} ${CELL} text-right`}>Repay / run</th>
                  <th className={`${TH} ${CELL}`}>Repaid</th>
                  <th className={`${TH} ${CELL_LAST} text-right`}>Status</th>
                </tr>
              </thead>
              <tbody>
                {others.map((a) => (
                  <tr key={a.id} className={TR}>
                    <td className={`${TD} ${CELL_FIRST} py-2.5 text-[13px] font-medium text-foreground`}>{a.staff_name || "Staff member"}</td>
                    <td className={`${TD} ${CELL} py-2.5 text-[12px] text-muted-foreground`}>{fmtDate(a.requested_at)}</td>
                    <td className={`${TD} ${CELL} max-w-[220px] truncate py-2.5 text-[12px] text-muted-foreground`}>{a.reason || "—"}</td>
                    <td className={`${TD} ${CELL} py-2.5 text-right tabular-nums`}>{money(a.amount, currency)}</td>
                    <td className={`${TD} ${CELL} py-2.5 text-right tabular-nums`}>{money(a.repayment_per_period, currency)}</td>
                    <td className={`${TD} ${CELL} py-2.5`}>
                      <div className="flex min-w-[140px] items-center gap-2">
                        <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-foreground/[0.08]" role="progressbar" aria-label="Amount repaid" aria-valuemin={0} aria-valuemax={100} aria-valuenow={a.amount ? Math.round(((a.amount - a.remaining) / a.amount) * 100) : 0}>
                          <div className="h-full rounded-full bg-violet" style={{ width: `${a.amount ? Math.min(100, ((a.amount - a.remaining) / a.amount) * 100) : 0}%` }} />
                        </div>
                        <span className="w-20 text-right text-[12px] tabular-nums text-muted-foreground">{money(a.remaining, currency)} left</span>
                      </div>
                    </td>
                    <td className={`${TD} ${CELL_LAST} py-2.5 text-right`}><Badge tone={statusTone(a.status)} size="sm">{titleCase(a.status)}</Badge></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}

/* One pending request: the facts on top, the decision on a single line
   underneath, so the row never balloons into a tall stacked form. */
function ReviewCard({ advance, currency, onChanged }: {
  advance: PayAdvance; currency: string; onChanged: () => Promise<void> | void;
}) {
  const [repayment, setRepayment] = useState(String(advance.repayment_per_period));
  const [busy, setBusy] = useState<"approve" | "reject" | null>(null);
  const name = advance.staff_name || "Staff member";
  const repaymentValue = Number(repayment);
  const repaymentValid = repaymentValue > 0 && repaymentValue <= advance.amount;
  const runs = repaymentValid ? Math.ceil(advance.amount / repaymentValue) : null;

  async function decide(approve: boolean) {
    if (!approve && !window.confirm(`Reject ${name}'s advance request for ${money(advance.amount, currency)}?`)) return;
    setBusy(approve ? "approve" : "reject");
    try {
      await api.post(`/payroll/advances/${advance.id}/decide`, approve
        ? { approve: true, repayment_per_period: repaymentValue }
        : { approve: false });
      toast.success(approve ? `Advance approved for ${name}.` : "Advance request rejected.");
      await onChanged();
    } catch (e) {
      toast.error((e as ApiError).message || "Could not save the decision.");
    } finally {
      setBusy(null);
    }
  }

  return (
    <article className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-start justify-between gap-4 px-4 py-3.5">
        <div className="flex min-w-0 items-start gap-3">
          <Avatar name={name} size="sm" />
          <div className="min-w-0">
            <p className="text-[13px] font-semibold text-foreground">{name}</p>
            <p className="mt-0.5 text-xs text-muted-foreground">Requested {fmtDate(advance.requested_at)}</p>
            <p className={`mt-2 text-[13px] ${advance.reason ? "text-foreground/85" : "italic text-muted-foreground"}`}>{advance.reason ? `“${advance.reason}”` : "No reason given"}</p>
          </div>
        </div>
        <div className="text-right">
          <p className="text-xl font-semibold tabular-nums text-foreground">{money(advance.amount, currency)}</p>
          <p className="text-xs text-muted-foreground">Requested amount</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-3 border-t border-border px-4 py-3">
        <label className="flex items-center gap-2 text-xs text-muted-foreground">
          Repay per run
          <input
            type="number"
            step="0.01"
            min="0.01"
            max={advance.amount}
            value={repayment}
            onChange={(e) => setRepayment(e.target.value)}
            aria-invalid={!!repayment && !repaymentValid}
            className={`h-8 w-28 rounded-md border bg-transparent px-2.5 text-[13px] tabular-nums text-foreground outline-none transition-colors focus:ring-2 ${repayment && !repaymentValid ? "border-danger focus:ring-danger/20" : "border-foreground/20 hover:border-foreground/35 focus:border-brand focus:ring-brand/20"}`}
          />
        </label>
        <span className={`text-xs ${repayment && !repaymentValid ? "text-danger" : "text-muted-foreground"}`}>
          {repayment && !repaymentValid
            ? `Enter 0.01 – ${money(advance.amount, currency)}`
            : runs ? `Repaid over ${runs} payroll run${runs === 1 ? "" : "s"}` : ""}
        </span>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="secondary" disabled={!!busy} loading={busy === "reject"} onClick={() => void decide(false)}>Reject</Button>
          <Button type="button" disabled={!repaymentValid || !!busy} loading={busy === "approve"} onClick={() => void decide(true)}>Approve</Button>
        </div>
      </div>
    </article>
  );
}
