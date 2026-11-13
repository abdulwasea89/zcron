"use client";

import { useRef, useState } from "react";
import { toast } from "sonner";
import { ApiError, api } from "@/lib/api";
import { Button } from "@/components/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";

type ImportResult = { created: number; updated: number; skipped: number; memberships: number; errors: { row: number; error: string }[] };
type ImportedMembership = { plan_id: string; plan: string; ends: string | null; status: "active" | "expired"; classes_remaining: number | null };
type PreviewRow = { row: number; email: string; action: "add" | "existing" | "error"; fillable_fields: string[]; error: string | null; membership: ImportedMembership | null };
type Preview = { headers: string[]; mapping: Record<string, string>; rows: PreviewRow[] };
const fields = {
  email: "Email (required)", full_name: "Full name", first_name: "First name", last_name: "Last name", phone: "Phone",
  plan: "Current plan", membership_end: "Membership end (YYYY-MM-DD)", classes_remaining: "Classes remaining",
};

function membershipLabel(m: ImportedMembership) {
  const parts = [m.plan];
  if (m.ends) parts.push(`${m.status === "expired" ? "ended" : "until"} ${m.ends}`);
  if (m.classes_remaining !== null) parts.push(`${m.classes_remaining} classes left`);
  return `${parts.join(" · ")}${m.status === "expired" ? " (expired)" : ""}`;
}

function rowOutcome(row: PreviewRow, fillMissing: boolean) {
  if (row.error) return row.error;
  if (row.action === "add") return row.membership ? `Add with ${membershipLabel(row.membership)}` : "Add pending member, no membership";
  if (fillMissing && row.fillable_fields.length) {
    const profile = row.fillable_fields.filter((f) => f !== "membership");
    const parts = profile.length ? [`fill ${profile.join(", ")}`] : [];
    if (row.fillable_fields.includes("membership") && row.membership) parts.push(`add ${membershipLabel(row.membership)}`);
    return parts.join("; ").replace(/^./, (c) => c.toUpperCase());
  }
  return "Skip existing member";
}

export function MemberImportSheet({ open, onOpenChange, onImported }: {
  open: boolean; onOpenChange: (open: boolean) => void; onImported: () => void | Promise<void>;
}) {
  const [file, setFile] = useState<File | null>(null);
  const [headers, setHeaders] = useState<string[]>([]);
  const [mapping, setMapping] = useState<Record<string, string>>({});
  const [preview, setPreview] = useState<Preview | null>(null);
  const [fillMissing, setFillMissing] = useState(false);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [busy, setBusy] = useState(false);
  const importKey = useRef("");
  const fileInput = useRef<HTMLInputElement>(null);

  function invalidate() { setPreview(null); setResult(null); importKey.current = ""; }
  function downloadTemplate() {
    const url = URL.createObjectURL(new Blob([
      "email,full_name,phone,plan,membership_end,classes_remaining\n"
      + "member@example.com,Alex Member,+15555550100,Monthly,2026-12-31,\n"
      + "pack@example.com,Sam Pack,,10-pack,,4\n",
    ], { type: "text/csv" }));
    const link = document.createElement("a");
    link.href = url; link.download = "member-import-template.csv"; link.click(); URL.revokeObjectURL(url);
  }
  async function submit(apply: boolean, selectedFile?: File) {
    const upload = selectedFile ?? file;
    if (!upload || busy) return;
    if (!/\.(csv|xlsx)$/i.test(upload.name) || upload.size > 2_000_000) {
      toast.error("Choose a CSV or .xlsx workbook up to 2 MB."); return;
    }
    setBusy(true);
    try {
      const form = new FormData();
      form.append("file", upload);
      form.append("column_mapping", !selectedFile && headers.length ? JSON.stringify(mapping) : "null");
      if (apply) {
        if (!preview?.rows.length) return;
        form.append("fill_missing", String(fillMissing));
        importKey.current ||= crypto.randomUUID();
        const imported = await api.post<ImportResult>("/members/import", form, { "Idempotency-Key": importKey.current });
        setResult(imported); setFile(null); setPreview(null);
        if (fileInput.current) fileInput.current.value = "";
        toast.success(`Import finished: ${imported.created} added, ${imported.updated} updated, ${imported.memberships} memberships.`);
        try { await onImported(); } catch { toast.error("Import finished. Reload the member list to see the changes."); }
      } else {
        const checked = await api.post<Preview>("/members/import/preview", form);
        setHeaders(checked.headers); setMapping(checked.mapping); setPreview(checked); setResult(null);
      }
    } catch (error) {
      toast.error((error as ApiError).message || "Could not process this import.");
    } finally { setBusy(false); }
  }
  const rows = preview?.rows ?? [];
  return <Sheet open={open} onOpenChange={onOpenChange}>
    <SheetContent side="right" className="sm:max-w-[620px]">
      <SheetHeader><SheetTitle>Import members</SheetTitle><SheetDescription>Map CSV or Excel columns, review duplicates, then import. Excel uses the first worksheet.</SheetDescription></SheetHeader>
      <SheetBody className="space-y-5">
        <Button type="button" variant="secondary" onClick={downloadTemplate}>Download CSV template</Button>
        <div className="space-y-2">
          <label htmlFor="member-import-file" className="block text-xs font-medium">CSV or Excel · up to 2 MB</label>
          <input ref={fileInput} id="member-import-file" type="file" disabled={busy} accept=".csv,.xlsx" onChange={(event) => {
            const selectedFile = event.target.files?.[0] ?? null;
            setFile(selectedFile); setHeaders([]); setMapping({}); invalidate();
            if (selectedFile) void submit(false, selectedFile);
          }} className="block w-full text-sm file:mr-3 file:rounded-md file:border file:border-border file:bg-background file:px-3 file:py-2" />
        </div>
        {headers.length > 0 && <section className="grid gap-3 sm:grid-cols-2" aria-label="Column mapping">
          {Object.entries(fields).map(([field, label]) => <div key={field}>
            <label htmlFor={`member-import-${field}`} className="mb-1.5 block font-mono text-[10px] uppercase tracking-widest text-muted-foreground">{label}</label>
            <Select disabled={busy} value={String(headers.indexOf(mapping[field]) + 1)} onValueChange={(value) => {
              const next = { ...mapping }; const header = headers[Number(value) - 1];
              if (header) next[field] = header; else delete next[field];
              setMapping(next); invalidate();
            }}>
              <SelectTrigger id={`member-import-${field}`} className="h-9"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="0">{field === "email" ? "Choose a column" : "Do not import"}</SelectItem>{headers.map((header, index) => <SelectItem key={header} value={String(index + 1)}>{header}</SelectItem>)}</SelectContent>
            </Select>
          </div>)}
        </section>}
        <label className="flex items-start gap-2 text-sm"><input type="checkbox" checked={fillMissing} disabled={busy} onChange={(event) => { setFillMissing(event.target.checked); importKey.current = ""; }} />
          Fill blank display names and phones on matching gym members, and add the membership to members who have not activated yet. Existing values, paid memberships, and shared account details are preserved; staff profiles are skipped.
        </label>
        <div className="space-y-1.5 text-xs leading-5 text-muted-foreground">
          <p>Imports email, name, phone, and each member&apos;s current membership. Payment history, visits, goals, emergency contacts, ID references, and health notes are not imported.</p>
          <p><strong className="font-medium text-foreground">Current membership:</strong> the plan name must match one of your plans (create it first). Recurring plans need an end date written as YYYY-MM-DD; class packs need classes remaining. No payment is recorded and the membership does not renew automatically.</p>
          <p>New members get an activation email. When they set a password, they land straight in their membership; if it has already ended, they are asked to renew.</p>
        </div>
        {busy && !preview && <p role="status" className="text-xs text-muted-foreground">Preparing preview…</p>}
        {file && !busy && !preview && <p className="text-xs text-muted-foreground">Preview the file before importing. If you change a column mapping, preview it again.</p>}
        {preview && <section aria-live="polite" className="space-y-3 border border-border p-4">
          <h3 className="text-sm font-semibold">Preview · {rows.length} rows</h3>
          {rows.length === 0 ? <p className="text-sm">Choose an email column, then preview again.</p> : <>
            <p className="text-xs text-muted-foreground">{rows.filter((row) => row.action === "add").length} to add · {rows.filter((row) => row.action !== "error" && row.membership).length} with a membership · {rows.filter((row) => row.action === "existing").length} existing · {rows.filter((row) => row.error).length} invalid</p>
            <ul className="max-h-64 space-y-2 overflow-y-auto text-xs">{rows.slice(0, 100).map((row) => <li key={row.row} className="break-words border-b border-border pb-2">
              Row {row.row} · {row.email || "No email"} — <span className={row.error ? "text-danger" : undefined}>{rowOutcome(row, fillMissing)}</span>
            </li>)}</ul>{rows.length > 100 && <p className="text-xs text-muted-foreground">Showing the first 100 rows; all rows are validated.</p>}
          </>}
        </section>}
        {result && <section aria-live="polite" className="space-y-3 border border-border p-4">
          <h3 className="text-sm font-semibold">Import finished</h3>
          <p className="text-sm">{result.created} added · {result.updated} updated · {result.memberships} memberships · {result.skipped} skipped</p>
          <ul className="max-h-52 space-y-1 overflow-y-auto text-xs text-muted-foreground">{result.errors.map((error, index) => <li key={`${error.row}-${index}`}>Row {error.row}: {error.error}</li>)}</ul>
        </section>}
      </SheetBody>
      <SheetFooter className="flex-wrap"><Button variant="secondary" disabled={busy} onClick={() => onOpenChange(false)}>Close</Button>
        <Button variant="secondary" disabled={!file || busy} onClick={() => void submit(false)}>Preview</Button>
        <Button disabled={!file || busy || !rows.some((row) => row.action !== "error")} loading={busy} onClick={() => void submit(true)}>Import reviewed rows</Button>
      </SheetFooter>
    </SheetContent>
  </Sheet>;
}
