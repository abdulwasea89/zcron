"use client";

import { useState, type FormEvent } from "react";
import { Button, Input } from "@/components/ui";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import type { CompareMode } from "@/lib/types";

export type Period = { from: string; to: string; compare: CompareMode };

type Preset = "this_month" | "last_month" | "last_30" | "this_quarter" | "this_year" | "custom";

const PRESETS: { value: Preset; label: string }[] = [
  { value: "this_month", label: "This month" },
  { value: "last_month", label: "Last month" },
  { value: "last_30", label: "Last 30 days" },
  { value: "this_quarter", label: "This quarter" },
  { value: "this_year", label: "Year to date" },
  { value: "custom", label: "Custom dates" },
];

const COMPARE: { value: CompareMode; label: string }[] = [
  { value: "previous_period", label: "Previous period" },
  { value: "previous_year", label: "Same dates last year" },
  { value: "none", label: "No comparison" },
];

function iso(day: Date) {
  const y = day.getFullYear();
  const m = String(day.getMonth() + 1).padStart(2, "0");
  const d = String(day.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Date range for a preset, in the viewer's calendar. */
export function presetRange(preset: Exclude<Preset, "custom">, today = new Date()): { from: string; to: string } {
  const y = today.getFullYear();
  const m = today.getMonth();
  switch (preset) {
    case "this_month":
      return { from: iso(new Date(y, m, 1)), to: iso(today) };
    case "last_month":
      return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) };
    case "last_30":
      return { from: iso(new Date(y, m, today.getDate() - 29)), to: iso(today) };
    case "this_quarter":
      return { from: iso(new Date(y, m - (m % 3), 1)), to: iso(today) };
    case "this_year":
      return { from: iso(new Date(y, 0, 1)), to: iso(today) };
  }
}

export function PeriodControls({ value, onChange, busy }: { value: Period; onChange: (next: Period) => void; busy: boolean }) {
  const [preset, setPreset] = useState<Preset>("this_month");
  const [from, setFrom] = useState(value.from);
  const [to, setTo] = useState(value.to);
  const tooLong = from && to ? (new Date(to).getTime() - new Date(from).getTime()) / 86_400_000 >= 366 : false;

  function choosePreset(next: Preset) {
    setPreset(next);
    if (next === "custom") return;
    const range = presetRange(next);
    setFrom(range.from);
    setTo(range.to);
    onChange({ ...value, ...range });
  }

  function applyCustom(event: FormEvent) {
    event.preventDefault();
    if (!from || !to || to < from || tooLong) return;
    onChange({ ...value, from, to });
  }

  return (
    <form onSubmit={applyCustom} className="flex flex-wrap items-end gap-3" aria-label="Report period">
      <label className="block text-xs font-medium text-muted-foreground">
        Period
        <Select value={preset} onValueChange={(v) => choosePreset(v as Preset)}>
          <SelectTrigger className="mt-1 h-9 min-w-40"><SelectValue /></SelectTrigger>
          <SelectContent>{PRESETS.map((p) => <SelectItem key={p.value} value={p.value}>{p.label}</SelectItem>)}</SelectContent>
        </Select>
      </label>
      {preset === "custom" && (
        <>
          <Input label="From" labelVariant="sentence" type="date" required value={from} max={to || undefined} onChange={(e) => setFrom(e.target.value)} />
          <Input
            label="Through"
            labelVariant="sentence"
            type="date"
            required
            value={to}
            min={from || undefined}
            onChange={(e) => setTo(e.target.value)}
            error={tooLong ? "At most 366 days" : undefined}
          />
          <Button type="submit" variant="secondary" className="h-9" disabled={busy || !from || !to || to < from || tooLong}>Apply</Button>
        </>
      )}
      <label className="block text-xs font-medium text-muted-foreground">
        Compare with
        <Select value={value.compare} onValueChange={(v) => onChange({ ...value, compare: v as CompareMode })}>
          <SelectTrigger className="mt-1 h-9 min-w-48"><SelectValue /></SelectTrigger>
          <SelectContent>{COMPARE.map((c) => <SelectItem key={c.value} value={c.value}>{c.label}</SelectItem>)}</SelectContent>
        </Select>
      </label>
    </form>
  );
}
