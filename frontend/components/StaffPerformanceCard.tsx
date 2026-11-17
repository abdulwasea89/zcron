"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui";
import { TABLE, THEAD_ROW, TH, TR, TD, CELL, CELL_FIRST, CELL_LAST } from "@/components/Table";
import { api, ApiError } from "@/lib/api";
import { money } from "@/lib/format";

type StaffMetric = {
  user_id: string;
  name: string;
  completed_tasks: number;
  lead_responses: number;
  shift_hours: number;
  cash_by_currency: Record<string, string>;
};

/** 18.53 → "18h 32m"; 0 → "—". Decimal hours read as money, not time. */
function hours(value: number): string {
  if (!value) return "—";
  const total = Math.round(value * 60);
  const h = Math.floor(total / 60);
  const m = total % 60;
  return h ? (m ? `${h}h ${m}m` : `${h}h`) : `${m}m`;
}

function cash(byCurrency: Record<string, string>): string {
  const parts = Object.entries(byCurrency).filter(([, amount]) => Number(amount) !== 0);
  return parts.map(([currency, amount]) => money(Number(amount), currency)).join(" · ") || "—";
}

const count = (n: number) => (n ? n.toLocaleString() : "—");

/* Team activity: a totals strip in the same shape as the dashboard KPIs, with
   the per-person breakdown one click away in the shared table style. */
export function StaffPerformanceCard() {
  const [staff, setStaff] = useState<StaffMetric[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      void api.get<{ staff: StaffMetric[] }>("/staff/performance?days=30")
        .then((report) => { if (active) setStaff(report.staff); })
        .catch((cause) => { if (active) setError((cause as ApiError).message || "Could not load staff activity."); });
    });
    return () => { active = false; };
  }, []);

  if (error) return <div className="mb-6"><Alert>{error}</Alert></div>;

  const rows = staff ?? [];
  const totalCash: Record<string, number> = {};
  for (const person of rows) {
    for (const [currency, amount] of Object.entries(person.cash_by_currency)) {
      totalCash[currency] = (totalCash[currency] ?? 0) + Number(amount);
    }
  }
  const tiles = [
    { label: "Tasks completed", value: count(rows.reduce((s, p) => s + p.completed_tasks, 0)) },
    { label: "Shift hours", value: hours(rows.reduce((s, p) => s + p.shift_hours, 0)) },
    { label: "Lead responses", value: count(rows.reduce((s, p) => s + p.lead_responses, 0)) },
    { label: "Cash logged", value: cash(Object.fromEntries(Object.entries(totalCash).map(([c, v]) => [c, String(v)]))) },
  ];

  return (
    <section className="mb-8" aria-label="Team activity">
      <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Team activity</h2>
        <p className="text-xs text-muted-foreground">Last 30 days · recorded work, not quality ratings</p>
      </div>
      <div className="grid grid-cols-2 overflow-hidden rounded-lg border border-border bg-card lg:grid-cols-4">
        {tiles.map((tile, i) => (
          <div key={tile.label} className={`px-4 py-3.5 ${i % 2 ? "border-l border-border" : ""} ${i >= 2 ? "border-t border-border lg:border-t-0" : ""} ${i === 2 ? "lg:border-l" : ""}`}>
            <p className="text-xs text-muted-foreground">{tile.label}</p>
            <p className={`mt-1 truncate text-xl font-semibold tabular-nums ${tile.value === "—" ? "text-muted-foreground/60" : "text-foreground"}`}>
              {staff === null ? <span className="inline-block h-6 w-12 animate-pulse rounded bg-foreground/[0.06] align-middle" /> : tile.value}
            </p>
          </div>
        ))}
      </div>
      {rows.length > 0 && (
        <details className="group mt-3">
          <summary className="inline-flex h-8 cursor-pointer list-none items-center gap-1.5 rounded-md px-2 -ml-2 text-xs font-medium text-muted-foreground transition-colors hover:bg-foreground/[0.05] hover:text-foreground [&::-webkit-details-marker]:hidden">
            <svg className="h-3.5 w-3.5 transition-transform group-open:rotate-90" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M9 6l6 6-6 6" /></svg>
            Breakdown by person ({rows.length})
          </summary>
          <div className="mt-2 overflow-x-auto">
            <table className={`${TABLE} min-w-[600px]`}>
              <thead><tr className={THEAD_ROW}>
                <th className={`${TH} ${CELL_FIRST}`}>Staff</th>
                <th className={`${TH} ${CELL} text-right`}>Tasks</th>
                <th className={`${TH} ${CELL} text-right`}>Shift hours</th>
                <th className={`${TH} ${CELL} text-right`}>Lead responses</th>
                <th className={`${TH} ${CELL_LAST} text-right`}>Cash logged</th>
              </tr></thead>
              <tbody>{rows.map((person) => (
                <tr key={person.user_id} className={TR}>
                  <th scope="row" className={`${TD} ${CELL_FIRST} py-2.5 text-left text-[13px] font-medium text-foreground`}>{person.name}</th>
                  <td className={`${TD} ${CELL} py-2.5 text-right tabular-nums text-[13px]`}>{count(person.completed_tasks)}</td>
                  <td className={`${TD} ${CELL} py-2.5 text-right tabular-nums text-[13px]`}>{hours(person.shift_hours)}</td>
                  <td className={`${TD} ${CELL} py-2.5 text-right tabular-nums text-[13px]`}>{count(person.lead_responses)}</td>
                  <td className={`${TD} ${CELL_LAST} py-2.5 text-right tabular-nums text-[13px]`}>{cash(person.cash_by_currency)}</td>
                </tr>
              ))}</tbody>
            </table>
          </div>
        </details>
      )}
    </section>
  );
}
