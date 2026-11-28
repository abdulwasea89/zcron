"use client";

import { useCallback, useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { Copy, Download, FileText, Sparkles } from "lucide-react";
import { downloadTablePdf } from "@/lib/pdf-table";
import { SelectionBar } from "@/components/SelectionBar";
import { useAssistantDock } from "@/components/assistant/AssistantDock";

/**
 * Row selection for every table in the workspace, without touching each page:
 * the row-number gutter of a `.data-table` becomes a checkbox (click it, or the
 * "#" header to select all). Selected rows can be sent to the assistant,
 * copied, or downloaded as CSV. Tables with their own checkboxes are skipped.
 */
const GUTTER = 40;

function cellText(cell: Element): string {
  return (cell as HTMLElement).innerText.replace(/\s+/g, " ").trim();
}

function tableOf(row: Element) {
  return row.closest("table.data-table") as HTMLTableElement | null;
}

function headers(table: HTMLTableElement): string[] {
  return Array.from(table.querySelectorAll("thead th")).map(cellText);
}

/** Visible text of the row's data columns, keyed by header, without action buttons. */
function rowRecord(row: HTMLTableRowElement, head: string[]): [string, string][] {
  return Array.from(row.cells)
    .map((c, i) => [head[i] || `Column ${i + 1}`, cellText(c)] as [string, string])
    .filter(([h, v]) => v && v !== "—" && !/^actions?$/i.test(h));
}

export function TableSelection() {
  const dock = useAssistantDock();
  const pathname = usePathname();
  const [picked, setPicked] = useState<HTMLTableRowElement[]>([]);

  const sync = useCallback(() => {
    setPicked(Array.from(document.querySelectorAll<HTMLTableRowElement>("table.data-table tbody tr[data-picked]")).filter((r) => r.isConnected));
  }, []);

  const clear = useCallback(() => {
    document.querySelectorAll("table.data-table [data-picked]").forEach((r) => r.removeAttribute("data-picked"));
    sync();
  }, [sync]);

  // A new page starts with nothing selected.
  useEffect(() => { queueMicrotask(clear); }, [pathname, clear]);

  useEffect(() => {
    function onClick(e: MouseEvent) {
      const cell = (e.target as HTMLElement).closest?.("table.data-table :is(td, th):first-child") as HTMLTableCellElement | null;
      if (!cell) return;
      const table = tableOf(cell);
      if (!table || table.querySelector(".row-check") || table.closest('[role="dialog"], .sheet-modal')) return;
      if (e.clientX - cell.getBoundingClientRect().left > GUTTER) return;
      e.preventDefault();
      e.stopPropagation();
      const rows = Array.from(table.tBodies[0]?.rows ?? []);
      if (cell.tagName === "TH") {
        const all = rows.every((r) => r.hasAttribute("data-picked"));
        rows.forEach((r) => (all ? r.removeAttribute("data-picked") : r.setAttribute("data-picked", "")));
        if (all) table.removeAttribute("data-picked-all"); else table.setAttribute("data-picked-all", "");
      } else {
        const row = cell.parentElement as HTMLTableRowElement;
        if (row.hasAttribute("data-picked")) row.removeAttribute("data-picked"); else row.setAttribute("data-picked", "");
        table.toggleAttribute("data-picked-all", rows.every((r) => r.hasAttribute("data-picked")));
      }
      table.toggleAttribute("data-has-picked", rows.some((r) => r.hasAttribute("data-picked")));
      sync();
    }
    document.addEventListener("click", onClick, true);
    return () => document.removeEventListener("click", onClick, true);
  }, [sync]);

  if (picked.length === 0) return null;

  const table = tableOf(picked[0])!;
  const head = headers(table);
  const records = picked.map((r) => rowRecord(r, head));
  const pageTitle = document.querySelector(".page-header h1")?.textContent?.trim() || "this table";
  const noun = pageTitle.toLowerCase();

  function ask() {
    const lines = records.map((rec, i) => `${i + 1}. ${rec.map(([h, v]) => `${h}: ${v}`).join("; ")}`);
    dock?.askInWindow(
      `Look at these ${picked.length} ${picked.length === 1 ? "row" : "rows"} from ${pageTitle} and give me a quick overview: what stands out, anything that needs attention, and what I should do next.\n\n${lines.join("\n")}`,
    );
  }

  function copy() {
    const cols = head.filter((h) => !/^actions?$/i.test(h));
    const text = [cols.join("\t"), ...records.map((rec) => cols.map((c) => rec.find(([h]) => h === c)?.[1] ?? "").join("\t"))].join("\n");
    void navigator.clipboard.writeText(text);
  }

  function download() {
    const cols = head.filter((h) => !/^actions?$/i.test(h));
    const esc = (v: string) => (/[",\n]/.test(v) ? `"${v.replace(/"/g, '""')}"` : v);
    const csv = [cols.map(esc).join(","), ...records.map((rec) => cols.map((c) => esc(rec.find(([h]) => h === c)?.[1] ?? "")).join(","))].join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `${noun.replace(/\W+/g, "-")}-selection.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
  }

  function pdf() {
    const cols = head.filter((h) => !/^actions?$/i.test(h) && h !== "#" && h !== "");
    const stamp = new Date().toISOString().slice(0, 10);
    downloadTablePdf({
      title: pageTitle,
      subtitle: `${picked.length} selected ${picked.length === 1 ? "row" : "rows"}`,
      columns: cols.map((label) => ({ label, align: /amount|total|paid|balance|price|net|gross|refund/i.test(label) ? "right" as const : "left" as const })),
      rows: records.map((rec) => cols.map((c) => rec.find(([h]) => h === c)?.[1] ?? "")),
      filename: `${noun.replace(/\W+/g, "-")}-${stamp}.pdf`,
    });
  }

  return (
    <SelectionBar
      count={picked.length}
      onClear={clear}
      actions={[
        { label: "Ask AI", icon: <Sparkles className="h-4 w-4" aria-hidden="true" />, onClick: ask },
        { label: "Copy", icon: <Copy className="h-4 w-4" aria-hidden="true" />, onClick: copy },
        { label: "CSV", icon: <Download className="h-4 w-4" aria-hidden="true" />, onClick: download },
        { label: "PDF", icon: <FileText className="h-4 w-4" aria-hidden="true" />, onClick: pdf },
      ]}
    />
  );
}
