"use client";

import { useState } from "react";
import { ArrowRight } from "lucide-react";
import Link from "@/components/SiteLink";
import { TIERS } from "@/lib/site";

const MAX = TIERS[TIERS.length - 1].memberCap;

/** Move the slider to your member count; the plan that covers it is marked. */
export function PlanPicker() {
  const [members, setMembers] = useState(20);
  const fit = TIERS.find((t) => members <= t.memberCap);
  const top = MAX + 10;

  return (
    <div className="home-picker">
      <label htmlFor="member-count" className="home-picker-label">
        Members at your gym <strong>{members > MAX ? `${MAX}+` : members}</strong>
      </label>
      <input id="member-count" type="range" min={1} max={top} value={members} className="home-range"
        style={{ "--fill": `${((members - 1) / (top - 1)) * 100}%` } as React.CSSProperties}
        onChange={(e) => setMembers(Number(e.target.value))} />

      <ul className="home-plans">
        {TIERS.map((t) => (
          <li key={t.id} data-on={t === fit} aria-current={t === fit ? "true" : undefined}>
            <span className="home-plan-name">{t.name}</span>
            <span className="home-plan-cap">Up to {t.memberCap} members</span>
            <span className="home-plan-price">${t.price}<small>/month</small></span>
          </li>
        ))}
      </ul>
      <p className="home-picker-note" aria-live="polite">
        {fit ? `${fit.name} covers ${members} members. Every plan includes every feature.` : `More than ${MAX} members? Talk to us about a plan that fits.`}
      </p>
      <div className="home-actions">
        <Link href={fit ? "/register" : "/contact"} className="home-button home-button-primary">{fit ? `Start with ${fit.name}` : "Talk to us"} <ArrowRight size={16} aria-hidden="true" /></Link>
        <Link href="/pricing" className="home-link">Compare plans <ArrowRight size={14} aria-hidden="true" /></Link>
      </div>
    </div>
  );
}
