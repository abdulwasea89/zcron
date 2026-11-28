"use client";

import { Cell, Pie, PieChart } from "recharts";

export type DonutSlice = { key: string; label: string; value: number; color: string };

/** Donut with a total in the middle and a legend of counts and shares. */
export function StatusDonut({ slices, totalLabel }: { slices: DonutSlice[]; totalLabel: string }) {
  const total = slices.reduce((n, s) => n + s.value, 0);
  const shown = slices.filter((s) => s.value > 0);
  return (
    <div className="flex items-center gap-6">
      <div className="relative size-[132px] shrink-0">
        <PieChart width={132} height={132}>
          <Pie data={shown.length ? shown : [{ key: "none", label: "", value: 1, color: "var(--border)" }]} dataKey="value" innerRadius={48} outerRadius={64} paddingAngle={shown.length > 1 ? 2 : 0} stroke="none" isAnimationActive={false} startAngle={90} endAngle={-270}>
            {(shown.length ? shown : [{ key: "none", color: "var(--border)" }]).map((s) => <Cell key={s.key} fill={s.color} />)}
          </Pie>
        </PieChart>
        <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-[22px] font-medium tabular-nums leading-none text-foreground">{total}</span>
          <span className="mt-1 text-[11px] text-muted-foreground">{totalLabel}</span>
        </div>
      </div>
      <ul className="min-w-0 flex-1 space-y-2">
        {slices.map((s) => (
          <li key={s.key} className="grid grid-cols-[10px_minmax(0,1fr)_auto_36px] items-center gap-2 text-[13px]">
            <span className="size-2.5 rounded-[3px]" style={{ background: s.color }} aria-hidden="true" />
            <span className="truncate text-foreground">{s.label}</span>
            <span className="tabular-nums text-foreground">{s.value}</span>
            <span className="text-right tabular-nums text-muted-foreground">{total ? Math.round((s.value / total) * 100) : 0}%</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
