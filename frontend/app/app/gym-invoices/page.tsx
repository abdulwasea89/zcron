"use client";

import { useEffect, useState } from "react";
import { toast } from "sonner";
import { PageHeader } from "@/components/PageHeader";
import { ListToolbar } from "@/components/ListToolbar";
import { ExportMenu } from "@/components/ExportMenu";
import { Dialog } from "@/components/Dialog";
import { FieldSelect } from "@/components/FieldSelect";
import { SelectItem } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { Alert, Badge, Button, EmptyState, Input, Select, Spinner, Textarea } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { money, statusTone, titleCase } from "@/lib/format";
import { downloadTablePdf } from "@/lib/pdf-table";
import { useModuleGate } from "@/hooks/useModuleGate";

type Member = { member_id: string; full_name: string; display_name: string | null; email: string; role: string };
type Invoice = {
  id: string; invoice_number: string; member_id: string; member_name: string | null; member_email: string | null;
  description: string; issue_date: string; due_date: string; status: string; subtotal: string; tax_amount: string;
  total: string; paid_amount: string; balance_due: string; currency: string; notes: string | null; email_accepted: boolean;
};
const dateAfterWeek = () => { const value = new Date(); value.setDate(value.getDate() + 7); return value.toISOString().slice(0, 10); };

const ROW_ACTION =
  "inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-50";

export default function GymInvoicesPage() {
  const { ready } = useModuleGate("gym_invoices");
  const [members, setMembers] = useState<Member[]>([]);
  const [invoices, setInvoices] = useState<Invoice[] | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState("");
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [creating, setCreating] = useState(false);
  const [memberId, setMemberId] = useState("");
  const [description, setDescription] = useState("");
  const [subtotal, setSubtotal] = useState("");
  const [tax, setTax] = useState("0.00");
  const [dueDate, setDueDate] = useState(dateAfterWeek);
  const [paying, setPaying] = useState<Invoice | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [voiding, setVoiding] = useState<Invoice | null>(null);
  const [voidReason, setVoidReason] = useState("");

  async function load() {
    setError("");
    try {
      const [rows, roster] = await Promise.all([api.get<Invoice[]>("/gym-invoices"), api.get<Member[]>("/members?role=member")]);
      setInvoices(rows);
      setMembers(roster.filter((member) => member.role === "member"));
    } catch (exception) { setError((exception as ApiError).message); setInvoices([]); }
  }
  useEffect(() => { queueMicrotask(() => void load()); }, []);

  async function create(event: React.FormEvent) {
    event.preventDefault(); setBusy("create");
    try {
      await api.post("/gym-invoices", { member_id: memberId, description, subtotal, tax_amount: tax || "0.00", due_date: dueDate });
      setDescription(""); setSubtotal(""); setTax("0.00"); setMemberId(""); setDueDate(dateAfterWeek());
      setCreating(false);
      toast.success("Invoice created as a draft.");
      await load();
    } catch (exception) { toast.error((exception as ApiError).message); }
    finally { setBusy(""); }
  }
  async function act(invoice: Invoice, action: "send" | "void", reason?: string): Promise<boolean> {
    setBusy(invoice.id);
    try {
      await api.post(`/gym-invoices/${invoice.id}/${action}`, action === "void" ? { reason } : undefined);
      toast.success(action === "send" ? `${invoice.invoice_number} sent.` : `${invoice.invoice_number} voided.`);
      await load();
      return true;
    }
    catch (exception) { toast.error((exception as ApiError).message); return false; }
    finally { setBusy(""); }
  }
  async function recordPayment(event: React.FormEvent) {
    event.preventDefault(); if (!paying) return; setBusy(paying.id);
    try {
      await api.post(`/gym-invoices/${paying.id}/payments`, { amount: paymentAmount || null, method: paymentMethod }, { "Idempotency-Key": crypto.randomUUID() });
      toast.success("Payment recorded.");
      setPaying(null); setPaymentAmount(""); await load();
    } catch (exception) { toast.error((exception as ApiError).message); }
    finally { setBusy(""); }
  }

  async function voidInvoice(event: React.FormEvent) {
    event.preventDefault();
    if (!voiding || !voidReason.trim()) return;
    if (await act(voiding, "void", voidReason.trim())) setVoiding(null);
  }

  if (!ready) return <Spinner label="Loading invoices…" />;

  const all = invoices ?? [];
  const statuses = Array.from(new Set(all.map((invoice) => invoice.status)));
  const tabs = [
    { value: "all", label: "All", count: all.length },
    ...statuses.map((status) => ({ value: status, label: titleCase(status), count: all.filter((i) => i.status === status).length })),
  ];
  const q = search.trim().toLowerCase();
  const filtered = all.filter((invoice) =>
    (tab === "all" || invoice.status === tab) &&
    (!q || `${invoice.invoice_number} ${invoice.member_name ?? ""} ${invoice.member_email ?? ""} ${invoice.description}`.toLowerCase().includes(q)),
  );
  const outstanding = new Map<string, number>();
  for (const invoice of all) {
    if (invoice.status === "void") continue;
    outstanding.set(invoice.currency, (outstanding.get(invoice.currency) ?? 0) + Number(invoice.balance_due));
  }

  const exportRows = filtered.map((invoice) => [
    invoice.invoice_number, invoice.member_name || invoice.member_email || "", invoice.description, invoice.issue_date,
    invoice.due_date, titleCase(invoice.status), money(Number(invoice.total), invoice.currency),
    money(Number(invoice.paid_amount), invoice.currency), money(Number(invoice.balance_due), invoice.currency),
  ]);
  const exportColumns = ["Invoice", "Member", "Description", "Issued", "Due", "Status", "Total", "Paid", "Balance"];

  function exportCsv() {
    const cell = (value: string) => `"${(/^[\s]*[=+@-]/.test(value) ? `'${value}` : value).replaceAll('"', '""')}"`;
    const csv = [exportColumns, ...exportRows].map((row) => row.map(cell).join(",")).join("\r\n");
    const url = URL.createObjectURL(new Blob(["﻿", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = `member-invoices-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportPdf() {
    downloadTablePdf({
      title: "Member invoices",
      subtitle: `${filtered.length} invoice${filtered.length === 1 ? "" : "s"}${tab !== "all" ? ` · ${titleCase(tab)}` : ""}`,
      columns: exportColumns.map((label, i) => ({ label, weight: i === 2 ? 2 : i === 1 ? 1.6 : 1, align: i >= 6 ? "right" as const : "left" as const })),
      rows: exportRows,
      footnotes: Array.from(outstanding, ([currency, amount]) => `Outstanding (${currency}): ${money(amount, currency)}`),
      filename: `member-invoices-${new Date().toISOString().slice(0, 10)}.pdf`,
    });
  }

  return <>
    <PageHeader
      title="Member invoices"
      subtitle="Create charges, send due dates, and track collected balances."
      action={<div className="flex items-center gap-2">
        <ExportMenu actions={[
          { label: "Invoices", hint: `${filtered.length} rows as a spreadsheet`, format: "csv", onSelect: exportCsv, disabled: filtered.length === 0 },
          { label: "Invoices", hint: "Printable list with balances", format: "pdf", onSelect: exportPdf, disabled: filtered.length === 0 },
        ]} />
        <Button onClick={() => setCreating(true)} disabled={!members.length}>+ New invoice</Button>
      </div>}
    />
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}

    {outstanding.size > 0 && <div className="mb-2 flex flex-wrap gap-3">
      {Array.from(outstanding, ([currency, amount]) => <div key={currency} className="rounded-lg border border-border px-4 py-3">
        <p className="text-xs text-muted-foreground">Outstanding · {currency}</p>
        <p className="mt-1 text-lg font-semibold tabular-nums">{money(amount, currency)}</p>
      </div>)}
    </div>}

    <ListToolbar tabs={tabs} value={tab} onChange={setTab} search={search} onSearch={setSearch} searchPlaceholder="Search invoices…" />

    <div className="mt-3 overflow-x-auto">
      {invoices === null ? <Spinner label="Loading invoices…" /> : filtered.length === 0 ? (
        <EmptyState
          title={all.length === 0 ? "No member invoices yet" : "No matching invoices"}
          hint={all.length === 0 ? "Create an invoice to track an amount a member owes." : "Try another status or search term."}
          action={all.length === 0 && members.length > 0 ? <Button onClick={() => setCreating(true)}>+ New invoice</Button> : undefined}
        />
      ) : (
        <table className={`${TABLE} min-w-[760px]`}>
          <thead><tr className={THEAD_ROW}>
            <th className={`${TH} ${CELL_FIRST}`}>Invoice</th>
            <th className={`${TH} ${CELL}`}>Member</th>
            <th className={`${TH} ${CELL}`}>Due</th>
            <th className={`${TH} ${CELL} text-right`}>Total</th>
            <th className={`${TH} ${CELL} text-right`}>Balance</th>
            <th className={`${TH} ${CELL}`}>Status</th>
            <th className={`${TH} ${CELL_LAST} text-right`}>Actions</th>
          </tr></thead>
          <tbody>{filtered.map((invoice) => <tr key={invoice.id} className={TR}>
            <td className={`${TD} ${CELL_FIRST} py-2.5`}>
              <div className="text-[13px] font-medium">{invoice.invoice_number}</div>
              <div className="max-w-[240px] truncate text-xs text-muted-foreground">{invoice.description}</div>
            </td>
            <td className={`${TD} ${CELL} py-2.5 text-[13px]`}>{invoice.member_name || invoice.member_email}</td>
            <td className={`${TD} ${CELL} py-2.5 text-[12px] tabular-nums text-muted-foreground`}>{invoice.due_date}</td>
            <td className={`${TD} ${CELL} py-2.5 text-right tabular-nums`}>{money(Number(invoice.total), invoice.currency)}</td>
            <td className={`${TD} ${CELL} py-2.5 text-right font-medium tabular-nums`}>{money(Number(invoice.balance_due), invoice.currency)}</td>
            <td className={`${TD} ${CELL} py-2.5`}><Badge tone={statusTone(invoice.status)} size="sm">{titleCase(invoice.status)}</Badge></td>
            <td className={`${TD} ${CELL_LAST} py-2`}>
              <div className="flex items-center justify-end gap-1 whitespace-nowrap">
                {invoice.status === "draft" && <button type="button" className={ROW_ACTION} disabled={busy !== ""} onClick={() => void act(invoice, "send")}>{busy === invoice.id ? "Sending…" : "Send"}</button>}
                {["sent", "partial", "overdue"].includes(invoice.status) && <button type="button" className={ROW_ACTION} disabled={busy !== ""} onClick={() => { setPaying(invoice); setPaymentAmount(""); }}>Record payment</button>}
                {["draft", "sent"].includes(invoice.status) && Number(invoice.paid_amount) === 0 && <button type="button" className={`${ROW_ACTION} hover:bg-danger-bg hover:text-danger`} disabled={busy !== ""} onClick={() => { setVoiding(invoice); setVoidReason(""); }}>Void</button>}
              </div>
            </td>
          </tr>)}</tbody>
        </table>
      )}
    </div>

    <Sheet open={creating} onOpenChange={setCreating}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>New member invoice</SheetTitle>
          <SheetDescription>Creates a draft. Send it when you are ready to notify the member.</SheetDescription>
        </SheetHeader>
        <form onSubmit={create} className="flex min-h-0 flex-1 flex-col" aria-label="Create member invoice">
          <SheetBody className="space-y-4">
            <FieldSelect label="Member" value={memberId} onChange={setMemberId} placeholder="Choose a member">
              {members.map((member) => <SelectItem key={member.member_id} value={member.member_id}>{`${member.display_name || member.full_name} · ${member.email}`}</SelectItem>)}
            </FieldSelect>
            <Input label="Description" labelVariant="sentence" value={description} onChange={(event) => setDescription(event.target.value)} required maxLength={240} placeholder="e.g. Personal training — November" />
            <div className="grid grid-cols-2 gap-3">
              <Input label="Subtotal" labelVariant="sentence" type="number" min="0.01" step="0.01" value={subtotal} onChange={(event) => setSubtotal(event.target.value)} required />
              <Input label="Tax" labelVariant="sentence" type="number" min="0" step="0.01" value={tax} onChange={(event) => setTax(event.target.value)} />
            </div>
            <Input label="Due date" labelVariant="sentence" type="date" min={new Date().toISOString().slice(0, 10)} value={dueDate} onChange={(event) => setDueDate(event.target.value)} required />
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="secondary" onClick={() => setCreating(false)}>Cancel</Button>
            <Button type="submit" disabled={!memberId || busy !== ""} loading={busy === "create"}>Create invoice</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>

    <Dialog open={!!paying} onClose={() => setPaying(null)} title="Record invoice payment" subtitle={paying ? `${paying.invoice_number} · Balance due ${money(Number(paying.balance_due), paying.currency)}` : undefined}>
      {paying && <form onSubmit={recordPayment} className="space-y-4">
        <Input label="Amount" labelVariant="sentence" hint="Leave blank to settle the full balance" type="number" min="0.01" max={paying.balance_due} step="0.01" value={paymentAmount} onChange={(event) => setPaymentAmount(event.target.value)} />
        <Select label="Method" labelVariant="sentence" value={paymentMethod} onChange={(event) => setPaymentMethod(event.target.value)}>
          <option value="cash">Cash</option>
          <option value="bank_transfer">Bank transfer</option>
          <option value="mobile_wallet">Mobile wallet</option>
        </Select>
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={() => setPaying(null)}>Cancel</Button>
          <Button type="submit" disabled={busy !== ""} loading={busy === paying.id}>Record payment</Button>
        </div>
      </form>}
    </Dialog>

    <Dialog open={!!voiding} onClose={() => setVoiding(null)} title="Void invoice" subtitle={voiding ? `${voiding.invoice_number} · The reason is saved in the audit log.` : undefined}>
      {voiding && <form onSubmit={voidInvoice} className="space-y-4">
        <Textarea label="Reason" labelVariant="sentence" required maxLength={1000} value={voidReason} onChange={(event) => setVoidReason(event.target.value)} />
        <div className="flex justify-end gap-2 pt-1">
          <Button type="button" variant="secondary" onClick={() => setVoiding(null)}>Cancel</Button>
          <Button type="submit" variant="danger" disabled={busy !== "" || !voidReason.trim()} loading={busy === voiding.id}>Void invoice</Button>
        </div>
      </form>}
    </Dialog>
  </>;
}
