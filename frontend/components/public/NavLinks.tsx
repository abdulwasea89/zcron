"use client";

import { usePathname } from "next/navigation";
import Link from "@/components/SiteLink";

/** Desktop navigation. The page you are on is marked, so you always know where you are. */
export function NavLinks({ links }: { links: { href: string; label: string }[] }) {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden items-center gap-1 lg:flex">
      {links.map((item) => {
        const current = !item.href.includes("#") && (pathname === item.href || pathname.startsWith(`${item.href}/`));
        return (
          <Link key={item.href} href={item.href} aria-current={current ? "page" : undefined} className="site-nav-link">
            {item.label}
          </Link>
        );
      })}
    </nav>
  );
}
