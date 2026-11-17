"use client";

import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "@/components/PageHeader";
import { ListToolbar } from "@/components/ListToolbar";
import { ExportMenu } from "@/components/ExportMenu";
import { FieldSelect } from "@/components/FieldSelect";
import { SelectItem } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { downloadTablePdf } from "@/lib/pdf-table";
import { Alert, Badge, Button, EmptyState, Input, Spinner } from "@/components/ui";
import { api, ApiError } from "@/lib/api";
import { money, titleCase } from "@/lib/format";
import type { OrganizationOut } from "@/lib/types";
import { toast } from "sonner";

type Expense = {
  id: string; category: string; description: string; vendor: string | null;
  amount: string; currency: string; incurred_on: string; voided_at: string | null;
  has_receipt: boolean;
};
type ExpenseList = { items: Expense[]; totals_by_currency: Record<string, string> };
const categories = ["rent", "payroll", "utilities", "equipment", "marketing", "maintenance", "supplies", "other"];
const today = () => new Date(Date.now() - new Date().getTimezoneOffset() * 60_000).toISOString().slice(0, 10);

export default function ExpensesPage() {
  const [data, setData] = useState<ExpenseList | null>(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [adding, setAdding] = useState(false);
  const [category, setCategory] = useState("all");
  const [search, setSearch] = useState("");
  const [form, setForm] = useState({ category: "rent", description: "", vendor: "", amount: "", currency: "USD", incurred_on: today() });

  const load = useCallback(async (from = "", to = "") => {
    try {
      const params = new URLSearchParams();
      if (from) params.set("date_from", from);
      if (to) params.set("date_to", to);
      const query = params.toString();
      const suffix = query ? `?${query}` : "";
      const [expenses, org] = await Promise.all([
        api.get<ExpenseList>(`/expenses${suffix}`), api.get<OrganizationOut>("/organizations/me"),
      ]);
      setData(expenses);
      setForm((current) => current.currency === "USD" ? { ...current, currency: org.default_currency || "USD" } : current);
      setError("");
    }
    catch (e) { setError((e as ApiError).message); setData({ items: [], totals_by_currency: {} }); }
  }, []);
  useEffect(() => { queueMicrotask(() => void load()); }, [load]);

  async function create(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setSaving(true); setError("");
    try {
      await api.post<Expense>("/expenses", { ...form, vendor: form.vendor || null }, { "Idempotency-Key": crypto.randomUUID() });
      setForm((current) => ({ ...current, description: "", vendor: "", amount: "" }));
      setAdding(false);
      toast.success("Expense recorded.");
      await load(dateFrom, dateTo);
    } catch (e) { setError((e as ApiError).message); }
    finally { setSaving(false); }
  }

  async function voidExpense(expense: Expense) {
    const reason = window.prompt("Why are you voiding this expense?");
    if (!reason?.trim()) return;
    try {
      await api.post(`/expenses/${expense.id}/void`, { reason }, { "Idempotency-Key": crypto.randomUUID() });
      await load(dateFrom, dateTo);
    } catch (e) { setError((e as ApiError).message); }
  }

  async function attachReceipt(expense: Expense, file: File) {
    if (file.size > 5 * 1024 * 1024) { setError("Expense receipts must be 5MB or smaller."); return; }
    setSaving(true); setError("");
    const upload = new FormData(); upload.append("file", file);
    try {
      await api.post(`/expenses/${expense.id}/receipt`, upload, { "Idempotency-Key": crypto.randomUUID() });
      toast.success("Receipt evidence attached.");
      await load(dateFrom, dateTo);
    } catch (cause) { setError((cause as ApiError).message || "Could not attach this receipt."); }
    finally { setSaving(false); }
  }

  async function downloadReceipt(expense: Expense) {
    setSaving(true); setError("");
    try {
      const response = await fetch(`/api/download/expenses/${expense.id}/receipt`, { cache: "no-store" });
      if (!response.ok) {
        const body = await response.json().catch(() => null);
        throw new ApiError(response.status, body?.detail || "Could not download this receipt.");
      }
      const file = await response.blob();
      const url = URL.createObjectURL(file);
      const link = document.createElement("a");
      link.href = url;
      link.download = `expense-receipt.${file.type === "image/jpeg" ? "jpg" : file.type === "image/webp" ? "webp" : "png"}`;
      link.click();
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    } catch (cause) {
      const message = (cause as Error).message || "Could not download this receipt.";
      setError(message); toast.error(message);
    } finally { setSaving(false); }
  }

  function exportCsv() {
    const params = new URLSearchParams();
    if (dateFrom) params.set("date_from", dateFrom);
    if (dateTo) params.set("date_to", dateTo);
    const query = params.toString();
    window.location.assign(`/api/download/expenses/export.csv${query ? `?${query}` : ""}`);
  }

  function exportPdf() {
    if (!data) return;
    const range = dateFrom || dateTo ? `${dateFrom || "start"} to ${dateTo || "today"}` : "All dates";
    downloadTablePdf({
      title: "Expenses",
      subtitle: `${visible.length} expense${visible.length === 1 ? "" : "s"} · ${range}`,
      columns: [
        { label: "Date", weight: 1 },
        { label: "Description", weight: 2.4 },
        { label: "Vendor", weight: 1.4 },
        { label: "Category", weight: 1.1 },
        { label: "Status", weight: 0.9 },
        { label: "Amount", weight: 1.1, align: "right" },
      ],
      rows: visible.map((item) => [
        item.incurred_on, item.description, item.vendor || "—", titleCase(item.category),
        item.voided_at ? "Voided" : "Recorded", money(Number(item.amount), item.currency),
      ]),
      footnotes: Object.entries(data.totals_by_currency).map(([currency, amount]) => `Total recorded (${currency}): ${money(Number(amount), currency)}`),
      filename: `expenses-${today()}.pdf`,
    });
  }

  const items = data?.items ?? [];
  const usedCategories = categories.filter((c) => items.some((item) => item.category === c));
  const q = search.trim().toLowerCase();
  const visible = items.filter((item) =>
    (category === "all" || item.category === category) &&
    (!q || `${item.description} ${item.vendor ?? ""} ${item.category}`.toLowerCase().includes(q)),
  );

  return <>
    <PageHeader
      title="Expenses"
      subtitle="Record and review gym operating costs. Totals stay separate by currency."
      action={<div className="flex items-center gap-2">
        <ExportMenu actions={[
          { label: "Expenses", hint: "Spreadsheet for the selected dates", format: "csv", onSelect: exportCsv },
          { label: "Expenses", hint: "Printable report with totals", format: "pdf", onSelect: exportPdf, disabled: !data || visible.length === 0 },
        ]} />
        <Button onClick={() => setAdding(true)}>+ Add expense</Button>
      </div>}
    />
    {error && <div className="mb-4"><Alert>{error}</Alert></div>}

    <Sheet open={adding} onOpenChange={setAdding}>
      <SheetContent>
        <SheetHeader><SheetTitle>Record an expense</SheetTitle><SheetDescription>Rent, utilities, equipment and other operating costs.</SheetDescription></SheetHeader>
        <form onSubmit={(event) => void create(event)} className="flex min-h-0 flex-1 flex-col">
          <SheetBody className="space-y-4">
            <FieldSelect label="Category" value={form.category} onChange={(value) => setForm({ ...form, category: value })}>
              {categories.map((item) => <SelectItem key={item} value={item}>{titleCase(item)}</SelectItem>)}
            </FieldSelect>
            <Input label="Description" labelVariant="sentence" required maxLength={300} value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="e.g. November rent" />
            <Input label="Vendor" labelVariant="sentence" hint="Optional" maxLength={160} value={form.vendor} onChange={(e) => setForm({ ...form, vendor: e.target.value })} />
            <div className="grid grid-cols-[1fr_96px] gap-3">
              <Input label="Amount" labelVariant="sentence" required type="number" min="0.01" step="0.01" value={form.amount} onChange={(e) => setForm({ ...form, amount: e.target.value })} />
              <Input label="Currency" labelVariant="sentence" required maxLength={3} minLength={3} value={form.currency} onChange={(e) => setForm({ ...form, currency: e.target.value.toUpperCase() })} />
            </div>
            <Input label="Date" labelVariant="sentence" required type="date" value={form.incurred_on} onChange={(e) => setForm({ ...form, incurred_on: e.target.value })} />
          </SheetBody>
          <SheetFooter>
            <Button type="button" variant="secondary" onClick={() => setAdding(false)}>Cancel</Button>
            <Button type="submit" loading={saving}>Add expense</Button>
          </SheetFooter>
        </form>
      </SheetContent>
    </Sheet>

    {data && Object.keys(data.totals_by_currency).length > 0 && <section className="mb-2 flex flex-wrap gap-3" aria-label="Expense totals">
      {Object.entries(data.totals_by_currency).map(([currency, amount]) => <div key={currency} className="rounded-lg border border-border px-4 py-3"><div className="text-xs text-muted-foreground">Recorded expenses · {currency}</div><div className="mt-1 text-lg font-semibold tabular-nums">{money(Number(amount), currency)}</div></div>)}
    </section>}

    <ListToolbar
      tabs={[{ value: "all", label: "All", count: items.length }, ...usedCategories.map((c) => ({ value: c, label: titleCase(c), count: items.filter((item) => item.category === c).length }))]}
      value={category}
      onChange={setCategory}
      search={search}
      onSearch={setSearch}
      searchPlaceholder="Search expenses…"
    >
      <form onSubmit={(event) => { event.preventDefault(); void load(dateFrom, dateTo); }} className="flex items-center gap-1.5" aria-label="Date range">
        <input type="date" aria-label="From date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className={DATE_INPUT} />
        <span className="text-xs text-muted-foreground">to</span>
        <input type="date" aria-label="To date" value={dateTo} min={dateFrom || undefined} onChange={(e) => setDateTo(e.target.value)} className={DATE_INPUT} />
        <Button type="submit" variant="secondary">Apply</Button>
        {(dateFrom || dateTo) && <Button type="button" variant="ghost" onClick={() => { setDateFrom(""); setDateTo(""); void load("", ""); }}>Clear</Button>}
      </form>
    </ListToolbar>

    <div className="mt-3">
    {data === null ? <Spinner label="Loading expenses…" /> : visible.length === 0 ? <EmptyState title={items.length === 0 ? "No expenses recorded" : "No matching expenses"} hint={items.length === 0 ? "Add rent, utilities, equipment, and other operating costs." : "Try another category, date range or search term."} action={items.length === 0 ? <Button onClick={() => setAdding(true)}>+ Add expense</Button> : undefined} /> :
      <div className="overflow-x-auto"><table className={`${TABLE} min-w-[720px]`}>
        <thead><tr className={THEAD_ROW}>
          <th className={`${TH} ${CELL_FIRST}`}>Date</th>
          <th className={`${TH} ${CELL}`}>Expense</th>
          <th className={`${TH} ${CELL}`}>Category</th>
          <th className={`${TH} ${CELL} text-right`}>Amount</th>
          <th className={`${TH} ${CELL}`}>Status</th>
          <th className={`${TH} ${CELL_LAST} text-right`}>Actions</th>
        </tr></thead>
        <tbody>{visible.map((item) => <tr key={item.id} className={TR}>
          <td className={`${TD} ${CELL_FIRST} py-2.5 text-[12px] tabular-nums text-muted-foreground`}>{item.incurred_on}</td>
          <td className={`${TD} ${CELL} py-2.5`}><div className="text-[13px] font-medium">{item.description}</div><div className="text-xs text-muted-foreground">{item.vendor || "No vendor"}</div></td>
          <td className={`${TD} ${CELL} py-2.5 text-[12px]`}>{titleCase(item.category)}</td>
          <td className={`${TD} ${CELL} py-2.5 text-right font-medium tabular-nums`}>{money(Number(item.amount), item.currency)}</td>
          <td className={`${TD} ${CELL} py-2.5`}>{item.voided_at ? <Badge tone="neutral" size="sm">Voided</Badge> : <Badge tone="success" size="sm">Recorded</Badge>}</td>
          <td className={`${TD} ${CELL_LAST} py-2`}>
            <div className="flex items-center justify-end gap-1 whitespace-nowrap">
              {item.has_receipt
                ? <button type="button" className={ROW_ACTION} disabled={saving} onClick={() => void downloadReceipt(item)}>Receipt</button>
                : !item.voided_at && <label className={`${ROW_ACTION} cursor-pointer focus-within:outline focus-within:outline-2 focus-within:outline-brand/60`}>Attach receipt<input type="file" accept="image/png,image/jpeg,image/webp" disabled={saving} className="sr-only" aria-label={`Attach receipt for ${item.description}`} onChange={(event) => { const file = event.target.files?.[0]; event.target.value = ""; if (file) void attachReceipt(item, file); }} /></label>}
              {!item.voided_at && <button type="button" className={`${ROW_ACTION} hover:bg-danger-bg hover:text-danger`} disabled={saving} onClick={() => void voidExpense(item)}>Void</button>}
            </div>
          </td>
        </tr>)}</tbody>
      </table>
      <p className="pt-4 text-xs leading-5 text-muted-foreground">Showing the latest 1,000 records. Voided entries stay for audit and are excluded from totals. Receipt images (PNG, JPEG, WebP up to 5MB) are kept as original evidence.</p></div>}
    </div>
  </>;
}

const DATE_INPUT =
  "h-8 rounded-md border border-foreground/20 bg-transparent px-2.5 text-[12px] text-foreground outline-none transition-colors hover:border-foreground/35 focus:border-brand focus:ring-2 focus:ring-brand/20";

const ROW_ACTION =
  "inline-flex h-7 items-center rounded-md px-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.06] hover:text-foreground disabled:pointer-events-none disabled:opacity-50";
