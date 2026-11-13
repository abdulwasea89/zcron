"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { Badge, Button, EmptyState, Input, Spinner } from "@/components/ui";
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
  return (
    <div className="space-y-8">
      <p className="max-w-3xl text-xs leading-5 text-muted-foreground">
        Approving an advance records the repayment schedule. Pay the advance to the staff member outside Acron;
        each payroll draft then deducts the repayment until the balance reaches zero.
      </p>
      <section aria-labelledby="advances-pending">
        <h2 id="advances-pending" className="mb-2 text-sm font-semibold">Waiting for review · {pending.length}</h2>
        {pending.length === 0 ? (
          <p className="text-sm text-muted-foreground">No requests are waiting.</p>
        ) : (
          <AdvanceTable advances={pending} currency={currency} onChanged={onChanged} reviewable />
        )}
      </section>
      {others.length > 0 && (
        <section aria-labelledby="advances-history">
          <h2 id="advances-history" className="mb-2 text-sm font-semibold">Approved and past advances</h2>
          <AdvanceTable advances={others} currency={currency} onChanged={onChanged} />
        </section>
      )}
    </div>
  );
}

function AdvanceTable({ advances, currency, onChanged, reviewable = false }: {
  advances: PayAdvance[]; currency: string; onChanged: () => Promise<void> | void; reviewable?: boolean;
}) {
  return (
    <div className="overflow-x-auto">
      <table className={TABLE}>
        <thead>
          <tr className={THEAD_ROW}>
            <th className={`${TH} ${CELL_FIRST}`}>Staff</th>
            <th className={`${TH} ${CELL}`}>Requested</th>
            <th className={`${TH} ${CELL} text-right`}>Amount</th>
            <th className={`${TH} ${CELL} text-right`}>Repay per run</th>
            <th className={`${TH} ${CELL} text-right`}>Remaining</th>
            <th className={`${TH} ${CELL}`}>Status</th>
            <th className={`${TH} ${CELL_LAST}`}>{reviewable ? "Decision" : "Reason"}</th>
          </tr>
        </thead>
        <tbody>
          {advances.map((a) => <AdvanceRow key={a.id} advance={a} currency={currency} onChanged={onChanged} reviewable={reviewable} />)}
        </tbody>
      </table>
    </div>
  );
}

function AdvanceRow({ advance, currency, onChanged, reviewable }: {
  advance: PayAdvance; currency: string; onChanged: () => Promise<void> | void; reviewable: boolean;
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
    <tr className={TR}>
      <td className={`${TD} ${CELL_FIRST} py-2.5 align-top font-medium text-foreground`}>{name}</td>
      <td className={`${TD} ${CELL} py-2.5 align-top text-muted-foreground`}>{fmtDate(advance.requested_at)}</td>
      <td className={`${TD} ${CELL} py-2.5 text-right align-top tabular-nums`}>{money(advance.amount, currency)}</td>
      <td className={`${TD} ${CELL} py-2.5 text-right align-top tabular-nums`}>{money(advance.repayment_per_period, currency)}</td>
      <td className={`${TD} ${CELL} py-2.5 text-right align-top tabular-nums`}>{money(advance.remaining, currency)}</td>
      <td className={`${TD} ${CELL} py-2.5 align-top`}><Badge tone={statusTone(advance.status)}>{titleCase(advance.status)}</Badge></td>
      <td className={`${TD} ${CELL_LAST} py-2.5 align-top`}>
        {reviewable ? (
          <div className="flex min-w-[260px] flex-col gap-2">
            {advance.reason && <p className="text-xs text-muted-foreground">“{advance.reason}”</p>}
            <div className="flex items-end gap-2">
              <Input
                label="Repay per payroll run"
                type="number"
                step="0.01"
                min="0.01"
                max={advance.amount}
                value={repayment}
                onChange={(e) => setRepayment(e.target.value)}
                error={repayment && !repaymentValid ? `Between 0.01 and ${advance.amount}` : undefined}
              />
            </div>
            {runs && <p className="text-[11px] text-muted-foreground">Repaid over {runs} payroll run{runs === 1 ? "" : "s"}.</p>}
            <div className="flex gap-2">
              <Button type="button" disabled={!repaymentValid || !!busy} loading={busy === "approve"} onClick={() => void decide(true)}>Approve</Button>
              <Button type="button" variant="secondary" disabled={!!busy} loading={busy === "reject"} onClick={() => void decide(false)}>Reject</Button>
            </div>
          </div>
        ) : (
          <span className="text-xs text-muted-foreground">{advance.reason || "—"}</span>
        )}
      </td>
    </tr>
  );
}
