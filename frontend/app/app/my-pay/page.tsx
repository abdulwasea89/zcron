"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { Alert, Badge, Button, EmptyState, Input, Spinner, Textarea } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { fmtDate, money, statusTone, titleCase } from "@/lib/format";
import type { MyPayStatement, OrganizationOut, PayAdvance } from "@/lib/types";

const LINES: { label: string; key: keyof MyPayStatement }[] = [
  { label: "Fixed pay", key: "fixed" },
  { label: "Hourly pay", key: "hourly_amount" },
  { label: "Class pay", key: "class_amount" },
  { label: "Commission", key: "commission_amount" },
  { label: "Bonus", key: "bonus" },
  { label: "Deductions", key: "deductions" },
  { label: "Advance repayment", key: "advance_repayment" },
];

const ADVANCE_STATUS: Record<PayAdvance["status"], string> = {
  requested: "Waiting for review",
  approved: "Approved · repaying",
  rejected: "Not approved",
  repaid: "Repaid",
};

export default function MyPayPage() {
  const [statements, setStatements] = useState<MyPayStatement[] | null>(null);
  const [advances, setAdvances] = useState<PayAdvance[] | null>(null);
  const [currency, setCurrency] = useState("USD");
  const [error, setError] = useState("");

  const loadAdvances = useCallback(async () => {
    try {
      setAdvances(await api.get<PayAdvance[]>("/payroll/advances/me"));
    } catch {
      setAdvances([]);
    }
  }, []);

  useEffect(() => {
    Promise.all([
      api.get<MyPayStatement[]>("/payroll/me"),
      api.get<OrganizationOut>("/organizations/me"),
    ]).then(([rows, org]) => {
      setStatements(rows);
      setCurrency(org.default_currency || "USD");
    }).catch((e) => {
      setError((e as ApiError).message);
      setStatements([]);
    });
    queueMicrotask(() => void loadAdvances());
  }, [loadAdvances]);

  return (
    <>
      <PageHeader title="My pay" subtitle="Your pay statements, pay stubs, and advances" />
      <p className="mb-5 border border-border bg-background px-4 py-3 text-xs leading-5 text-muted-foreground">
        Your gym records payouts here. Check the reference against your bank, wallet, or cash receipt.
      </p>
      {error && <div className="mb-4"><Alert>{error}</Alert></div>}

      <h2 className="mb-3 text-sm font-semibold">Pay statements</h2>
      {statements === null ? <Spinner label="Loading your pay statements…" /> : statements.length === 0 ? (
        <EmptyState title="No finalized pay statements" hint="Your statements will appear here after the gym finalizes payroll." />
      ) : <div className="divide-y divide-border border border-border bg-background">
        {statements.map((statement) => (
          <details key={statement.payroll_run_id} className="group px-4 py-4">
            <summary className="flex cursor-pointer list-none flex-wrap items-center gap-x-5 gap-y-2 [&::-webkit-details-marker]:hidden">
              <span className="min-w-40 flex-1 text-sm font-medium">{fmtDate(statement.period_start)} – {fmtDate(statement.period_end)}</span>
              <Badge tone={statement.entry_paid_at ? "success" : "warning"}>{statement.entry_paid_at ? "Payout recorded" : "Awaiting payout"}</Badge>
              <span className="min-w-28 text-right text-sm font-semibold tabular-nums">{money(statement.net, currency)}</span>
              <span className="text-xs text-muted-foreground group-open:rotate-180" aria-hidden="true">⌄</span>
            </summary>
            <div className="mt-4 border-t border-border pt-3">
              <div className="mb-3 flex flex-wrap items-center gap-x-6 gap-y-1 text-xs text-muted-foreground">
                <span>{statement.hours_worked} hours</span>
                <span>{statement.classes_taught} classes</span>
                <span>{titleCase(statement.payout_method.replaceAll("_", " "))}</span>
                {statement.entry_paid_at && <span>Recorded {fmtDate(statement.entry_paid_at)}</span>}
                {statement.payout_reference && <span>Reference: {statement.payout_reference}</span>}
                <a
                  href={`/api/download/payroll/me/${statement.payroll_run_id}/stub`}
                  className="ml-auto font-medium text-brand hover:underline"
                >
                  Download pay stub (PDF)
                </a>
              </div>
              <dl className="grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
                {LINES.map(({ label, key }) => <div key={key} className="flex justify-between gap-3">
                  <dt className="text-muted-foreground">{label}</dt>
                  <dd className="m-0 tabular-nums">{money(statement[key] as number, currency)}</dd>
                </div>)}
                <div className="flex justify-between gap-3 border-t border-border pt-2 font-semibold sm:col-span-2">
                  <dt>Net pay</dt><dd className="m-0 tabular-nums">{money(statement.net, currency)}</dd>
                </div>
              </dl>
            </div>
          </details>
        ))}
      </div>}

      <AdvancesSection advances={advances} currency={currency} onRequested={loadAdvances} />
    </>
  );
}

function AdvancesSection({ advances, currency, onRequested }: {
  advances: PayAdvance[] | null; currency: string; onRequested: () => Promise<void>;
}) {
  const [formOpen, setFormOpen] = useState(false);
  const [amount, setAmount] = useState("");
  const [repayment, setRepayment] = useState("");
  const [reason, setReason] = useState("");
  const [saving, setSaving] = useState(false);
  const requestKey = useRef("");
  const amountValue = Number(amount);
  const repaymentValue = Number(repayment);
  const valid = amountValue > 0 && repaymentValue > 0 && repaymentValue <= amountValue;
  const runs = valid ? Math.ceil(amountValue / repaymentValue) : null;
  const awaitingReview = (advances ?? []).some((a) => a.status === "requested");

  function edit(setter: (value: string) => void) {
    return (event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setter(event.target.value);
      requestKey.current = "";
    };
  }

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    requestKey.current ||= crypto.randomUUID();
    try {
      await api.post("/payroll/advances", {
        amount: amountValue, repayment_per_period: repaymentValue, reason: reason.trim() || null,
      }, { "Idempotency-Key": requestKey.current });
      toast.success("Advance requested. Your gym owner will review it.");
      setAmount(""); setRepayment(""); setReason(""); setFormOpen(false);
      requestKey.current = "";
      await onRequested();
    } catch (e) {
      toast.error((e as ApiError).message || "Could not send the request.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section aria-labelledby="advances-heading" className="mt-10">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <h2 id="advances-heading" className="text-sm font-semibold">Pay advances</h2>
        {!formOpen && (
          <Button type="button" variant="secondary" disabled={awaitingReview} onClick={() => setFormOpen(true)}>
            Request an advance
          </Button>
        )}
      </div>
      {awaitingReview && !formOpen && (
        <p className="mb-3 text-xs text-muted-foreground">You can request another advance after the gym reviews your current request.</p>
      )}

      {formOpen && (
        <form onSubmit={submit} className="mb-5 space-y-4 border border-border bg-background p-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input label="Amount" type="number" step="0.01" min="0.01" required value={amount} onChange={edit(setAmount)} />
            <Input
              label="Repay per payroll run"
              type="number"
              step="0.01"
              min="0.01"
              required
              value={repayment}
              onChange={edit(setRepayment)}
              error={repayment && amount && repaymentValue > amountValue ? "Cannot be more than the advance" : undefined}
            />
          </div>
          <Textarea label="Reason (optional)" rows={2} maxLength={500} value={reason} onChange={edit(setReason)} />
          <p className="text-xs leading-5 text-muted-foreground">
            {runs ? `If approved, ${money(repaymentValue, currency)} is deducted from each pay run for about ${runs} run${runs === 1 ? "" : "s"}. ` : ""}
            Your gym owner can change the repayment amount when approving.
          </p>
          <div className="flex gap-2">
            <Button type="submit" disabled={!valid} loading={saving}>Send request</Button>
            <Button type="button" variant="secondary" onClick={() => setFormOpen(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {advances === null ? <Spinner label="Loading advances…" /> : advances.length === 0 ? (
        <p className="text-sm text-muted-foreground">You have not requested an advance.</p>
      ) : (
        <ul className="divide-y divide-border border border-border bg-background">
          {advances.map((a) => (
            <li key={a.id} className="flex flex-wrap items-center gap-x-5 gap-y-1 px-4 py-3 text-sm">
              <span className="min-w-32 flex-1">
                <span className="font-medium tabular-nums">{money(a.amount, currency)}</span>
                <span className="block text-xs text-muted-foreground">Requested {fmtDate(a.requested_at)}{a.reason ? ` · ${a.reason}` : ""}</span>
              </span>
              <span className="text-xs tabular-nums text-muted-foreground">
                {money(a.repayment_per_period, currency)} per run · {money(a.remaining, currency)} left
              </span>
              <Badge tone={statusTone(a.status)}>{ADVANCE_STATUS[a.status] ?? titleCase(a.status)}</Badge>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
