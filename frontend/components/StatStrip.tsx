import type { ReactNode } from "react";

/** A row of key figures joined by hairlines, sitting flush above a table.
 *  Each item: a label, a figure and one line of context. */
export function StatStrip({ items }: { items: { label: string; value: ReactNode; hint?: ReactNode; tone?: "danger" }[] }) {
  return (
    <dl className="stat-strip mb-5 grid grid-cols-2 overflow-hidden rounded-xl border border-border lg:grid-cols-4">
      {items.map((s) => (
        <div key={s.label} className="min-w-0 px-4 py-3.5">
          <dt className="truncate text-[13px] text-muted-foreground">{s.label}</dt>
          <dd className={`mt-1 truncate text-[22px] font-medium leading-tight tracking-[-0.01em] tabular-nums ${s.tone === "danger" ? "text-danger" : "text-foreground"}`}>{s.value}</dd>
          {s.hint && <dd className="mt-0.5 truncate text-xs text-muted-foreground">{s.hint}</dd>}
        </div>
      ))}
    </dl>
  );
}
