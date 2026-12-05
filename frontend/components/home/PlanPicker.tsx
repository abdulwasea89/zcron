"use client";

import { useState } from "react";
import { TIERS } from "@/lib/site";

const MAX = TIERS[TIERS.length - 1].memberCap;

/** Slide to your member count; the plan that fits is marked. */
export function PlanPicker() {
  const [members, setMembers] = useState(20);
  const fit = TIERS.find((t) => members <= t.memberCap);

  return (
    <div className="mt-6">
      <label className="flex items-baseline justify-between text-sm text-muted-foreground" htmlFor="member-count">
        How many members do you have?
        <strong className="text-2xl font-medium tabular-nums text-foreground">{members > MAX ? `${MAX}+` : members}</strong>
      </label>
      <input id="member-count" type="range" min={1} max={MAX + 10} value={members}
        onChange={(e) => setMembers(Number(e.target.value))} className="mt-3 w-full accent-[var(--brand)]" />
      <div className="mt-5 grid gap-2">
        {TIERS.map((t) => {
          const on = t === fit;
          return (
            <div key={t.id} className={`flex items-center justify-between gap-4 rounded-sm border px-4 py-3 transition-colors duration-200 ${
              on ? "border-brand bg-[color-mix(in_srgb,var(--brand)_8%,transparent)]" : "border-[var(--home-line)]"
            }`}>
              <div>
                <p className="font-medium">{t.name} {on && <span className="ml-1 text-sm font-normal text-brand">Fits</span>}</p>
                <p className="text-sm text-muted-foreground">Up to {t.memberCap} members</p>
              </div>
              <p className="text-sm text-muted-foreground tabular-nums"><strong className="text-lg font-medium text-foreground">${t.price}</strong> / month</p>
            </div>
          );
        })}
      </div>
      <p aria-live="polite" className="mt-3 min-h-5 text-sm text-muted-foreground">{fit ? "" : `Over ${MAX} members? Talk to us about a plan that fits.`}</p>
    </div>
  );
}
