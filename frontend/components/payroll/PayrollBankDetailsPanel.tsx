"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { Button, EmptyState, Input, Spinner } from "@/components/ui";
import {
  Sheet, SheetBody, SheetClose, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle,
} from "@/components/ui/sheet";
import { api, ApiError } from "@/lib/api";
import { fmtDate, titleCase } from "@/lib/format";
import type { StaffBankAccount } from "@/lib/types";

export type PayrollStaff = { member_id: string; name: string; role: string };

/**
 * Where each staff member's bank-transfer pay goes. Account numbers are
 * write-only here: the API stores them encrypted and only ever returns the
 * last four digits. They appear in full only in the audited bank file.
 */
export function PayrollBankDetailsPanel({
  staff,
  accounts,
  onChanged,
}: {
  staff: PayrollStaff[] | null;
  accounts: StaffBankAccount[] | null;
  onChanged: () => Promise<void> | void;
}) {
  const [editing, setEditing] = useState<PayrollStaff | null>(null);
  if (staff === null || accounts === null) return <Spinner label="Loading bank details…" />;
  if (staff.length === 0) {
    return <EmptyState title="No staff yet" hint="Invite trainers, front desk, or managers from Staff, then add where to pay them." />;
  }
  const byMember = new Map(accounts.map((a) => [a.staff_member_id, a]));
  const missing = staff.filter((s) => !byMember.has(s.member_id)).length;

  async function remove(person: PayrollStaff) {
    if (!window.confirm(`Remove ${person.name}'s bank details? Bank-transfer payouts will be flagged until new details are added.`)) return;
    try {
      await api.del(`/payroll/bank-accounts/${person.member_id}`);
      toast.success("Bank details removed.");
      await onChanged();
    } catch (e) {
      toast.error((e as ApiError).message || "Could not remove the bank details.");
    }
  }

  return (
    <>
      <p className="mb-4 max-w-3xl text-xs leading-5 text-muted-foreground">
        Used to build the bank-transfer file for finalized payroll. Account numbers are encrypted and never shown again
        after saving; only the last four digits appear here. Every change and every bank file download is recorded in
        the audit log.{missing > 0 && <strong className="font-medium text-foreground"> {missing} staff member{missing === 1 ? " has" : "s have"} no bank details yet.</strong>}
      </p>
      <div className="overflow-x-auto">
        <table className={TABLE}>
          <thead>
            <tr className={THEAD_ROW}>
              <th className={`${TH} ${CELL_FIRST}`}>Staff</th>
              <th className={`${TH} ${CELL}`}>Role</th>
              <th className={`${TH} ${CELL}`}>Pays to</th>
              <th className={`${TH} ${CELL}`}>Updated</th>
              <th className={`${TH} ${CELL_LAST} text-right`} />
            </tr>
          </thead>
          <tbody>
            {staff.map((person) => {
              const account = byMember.get(person.member_id);
              return (
                <tr key={person.member_id} className={TR}>
                  <td className={`${TD} ${CELL_FIRST} py-2.5 font-medium text-foreground`}>{person.name}</td>
                  <td className={`${TD} ${CELL} py-2.5 text-muted-foreground`}>{titleCase(person.role.replaceAll("_", " "))}</td>
                  <td className={`${TD} ${CELL} py-2.5`}>
                    {account ? (
                      <span>{account.bank_name} <span className="tabular-nums text-muted-foreground">•••• {account.account_last4}</span>
                        <span className="block text-xs text-muted-foreground">{account.account_holder}</span></span>
                    ) : <span className="text-xs text-warning">Not added</span>}
                  </td>
                  <td className={`${TD} ${CELL} py-2.5 text-muted-foreground`}>{account ? fmtDate(account.updated_at) : "—"}</td>
                  <td className={`${TD} ${CELL_LAST} py-2.5 text-right`}>
                    <div className="flex justify-end gap-2">
                      <Button type="button" variant="secondary" onClick={() => setEditing(person)}>{account ? "Replace" : "Add"}</Button>
                      {account && <Button type="button" variant="ghost" onClick={() => void remove(person)}>Remove</Button>}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <Sheet open={!!editing} onOpenChange={(open) => { if (!open) setEditing(null); }}>
        <SheetContent className="[--sheet-max-w:480px]">
          {editing && (
            <BankAccountForm
              key={editing.member_id}
              person={editing}
              current={byMember.get(editing.member_id) ?? null}
              onSaved={async () => { setEditing(null); await onChanged(); }}
            />
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

function BankAccountForm({ person, current, onSaved }: {
  person: PayrollStaff; current: StaffBankAccount | null; onSaved: () => Promise<void>;
}) {
  const [holder, setHolder] = useState(current?.account_holder ?? person.name);
  const [bank, setBank] = useState(current?.bank_name ?? "");
  const [account, setAccount] = useState("");
  const [routing, setRouting] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const accountClean = account.replace(/[\s-]/g, "");
  const valid = holder.trim() && bank.trim() && /^[A-Za-z0-9]{4,34}$/.test(accountClean)
    && (!routing.trim() || /^[A-Za-z0-9]{3,20}$/.test(routing.replace(/[\s-]/g, "")));

  async function submit(event: React.FormEvent) {
    event.preventDefault();
    if (!valid || saving) return;
    setSaving(true);
    setError("");
    try {
      await api.put(`/payroll/bank-accounts/${person.member_id}`, {
        account_holder: holder, bank_name: bank, account_number: account, routing_code: routing || null,
      });
      toast.success(`Bank details saved for ${person.name}.`);
      await onSaved();
    } catch (e) {
      setError((e as ApiError).message || "Could not save the bank details.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="flex min-h-0 flex-1 flex-col" onSubmit={submit} autoComplete="off">
      <SheetHeader>
        <SheetTitle>{current ? "Replace bank details" : "Add bank details"}</SheetTitle>
        <SheetDescription>
          {person.name}{current ? ` · currently ${current.bank_name} •••• ${current.account_last4}` : ""}
        </SheetDescription>
      </SheetHeader>
      <SheetBody className="space-y-4">
        {error && <p role="alert" className="text-sm text-danger">{error}</p>}
        <Input label="Account holder name" required maxLength={120} value={holder} onChange={(e) => setHolder(e.target.value)} />
        <Input label="Bank name" required maxLength={120} value={bank} onChange={(e) => setBank(e.target.value)} />
        <Input
          label="Account number or IBAN"
          required
          maxLength={40}
          inputMode="text"
          spellCheck={false}
          value={account}
          onChange={(e) => setAccount(e.target.value)}
          error={account && !/^[A-Za-z0-9]{4,34}$/.test(accountClean) ? "Use 4–34 letters and digits" : undefined}
        />
        <Input
          label="Routing, sort, IFSC, or SWIFT code (optional)"
          maxLength={20}
          spellCheck={false}
          value={routing}
          onChange={(e) => setRouting(e.target.value)}
        />
        <p className="text-xs leading-5 text-muted-foreground">
          {current ? "Saving replaces the details on file. " : ""}Check the details with the staff member before saving.
          A wrong account number sends their pay to someone else.
        </p>
      </SheetBody>
      <SheetFooter>
        <SheetClose asChild><Button type="button" variant="secondary">Cancel</Button></SheetClose>
        <Button type="submit" disabled={!valid} loading={saving}>Save bank details</Button>
      </SheetFooter>
    </form>
  );
}
