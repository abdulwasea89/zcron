export type BarRow = { label: string; value: number; max?: number; display: string; hint?: string };

/** Plain horizontal bars: one row per item, value shown at the end. Bars share a scale unless a row has its own max (e.g. capacity). */
export function DashboardBars({ rows, label }: { rows: BarRow[]; label: string }) {
  const scale = Math.max(1, ...rows.map((r) => r.max ?? r.value));
  return (
    <ul className="grid gap-3.5" aria-label={label}>
      {rows.map((r) => {
        const full = r.max ?? scale;
        const pct = Math.min(100, Math.round((r.value / full) * 100));
        return (
          <li key={r.label} className="grid gap-1.5">
            <div className="flex items-baseline justify-between gap-3 text-[13px]">
              <span className="min-w-0 truncate text-foreground">{r.label}</span>
              <span className="shrink-0 tabular-nums text-muted-foreground">{r.display}</span>
            </div>
            <div className="h-2 bg-foreground/10" role="img" aria-label={`${r.label}: ${r.display}${r.hint ? `, ${r.hint}` : ""}`}>
              <div className="h-full bg-[var(--chart-1)]" style={{ width: `${r.value > 0 ? Math.max(pct, 2) : 0}%` }} />
            </div>
          </li>
        );
      })}
    </ul>
  );
}
