"use client";

import { useState } from "react";

type Role = { role: string; body: string };

/** Roles as a list: the one you point at or focus is bright, the rest recede. */
export function RoleTabs({ roles }: { roles: readonly Role[] }) {
  const [active, setActive] = useState(0);

  return (
    <ul className="mt-10 border-t border-[var(--home-line)]" data-reveal>
      {roles.map((r, i) => (
        <li key={r.role} className="border-b border-[var(--home-line)]">
          <button
            type="button"
            aria-pressed={i === active}
            onMouseEnter={() => setActive(i)}
            onFocus={() => setActive(i)}
            onClick={() => setActive(i)}
            className={`grid w-full gap-1 py-4 text-left transition-opacity duration-300 sm:grid-cols-[8rem_1fr] sm:gap-6 ${
              i === active ? "bg-[var(--home-soft)]" : "hover:bg-[var(--home-soft)]"
            }`}
          >
            <span className="font-medium text-foreground">{r.role}</span>
            <span className="text-muted-foreground">{r.body}</span>
          </button>
        </li>
      ))}
    </ul>
  );
}
