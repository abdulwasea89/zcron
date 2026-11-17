"use client";

import type { ReactNode } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui";

export type ExportAction = {
  label: string;
  hint?: string;
  format: "csv" | "pdf";
  onSelect: () => void;
  disabled?: boolean;
};

/* One "Export" button per page header, with every format behind it, so the
   money pages stop growing a row of near-identical download buttons. */
export function ExportMenu({
  actions,
  extra,
  disabled,
}: {
  actions: ExportAction[];
  /** Additional rows under a separator (e.g. "Accounting export…"). */
  extra?: { label: string; hint?: string; onSelect: () => void }[];
  disabled?: boolean;
}) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="secondary" disabled={disabled}>
          <DownloadIcon />
          Export
          <svg className="h-3.5 w-3.5 text-muted-foreground" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M19.5 8.25l-7.5 7.5-7.5-7.5" /></svg>
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-64">
        <DropdownMenuLabel>Download</DropdownMenuLabel>
        {actions.map((action) => (
          <DropdownMenuItem key={action.label} disabled={action.disabled} onSelect={action.onSelect}>
            <FormatChip format={action.format} />
            <span className="min-w-0 flex-1">
              <span className="block truncate">{action.label}</span>
              {action.hint && <span className="block truncate text-[11px] text-muted-foreground">{action.hint}</span>}
            </span>
          </DropdownMenuItem>
        ))}
        {extra && extra.length > 0 && <DropdownMenuSeparator />}
        {extra?.map((item) => (
          <DropdownMenuItem key={item.label} onSelect={item.onSelect}>
            <span className="flex h-5 w-8 shrink-0 items-center justify-center text-muted-foreground"><DownloadIcon /></span>
            <span className="min-w-0 flex-1">
              <span className="block truncate">{item.label}</span>
              {item.hint && <span className="block truncate text-[11px] text-muted-foreground">{item.hint}</span>}
            </span>
          </DropdownMenuItem>
        ))}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

function FormatChip({ format }: { format: "csv" | "pdf" }): ReactNode {
  return (
    <span
      className={`flex h-5 w-8 shrink-0 items-center justify-center rounded text-[9px] font-semibold tracking-wide ${
        format === "pdf" ? "bg-violet-soft text-violet" : "bg-foreground/[0.06] text-muted-foreground"
      }`}
    >
      {format.toUpperCase()}
    </span>
  );
}

function DownloadIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M16.5 12L12 16.5m0 0L7.5 12m4.5 4.5V3" />
    </svg>
  );
}
