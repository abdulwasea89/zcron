type Role = { role: string; body: string };

/** Roles as a plain list. */
export function RoleTabs({ roles }: { roles: readonly Role[] }) {
  return (
    <ul className="mt-10 border-t border-[var(--home-line)]" data-reveal>
      {roles.map((r) => (
        <li key={r.role} className="grid gap-1 border-b border-[var(--home-line)] py-4 sm:grid-cols-[8rem_1fr] sm:gap-6">
          <span className="font-medium text-foreground">{r.role}</span>
          <span className="text-muted-foreground">{r.body}</span>
        </li>
      ))}
    </ul>
  );
}
