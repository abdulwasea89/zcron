import { Outfit } from "next/font/google";
import type { ReactNode } from "react";
import { PublicShell } from "@/components/public/PublicShell";
import { FloatingNav } from "@/components/ui/floating-navbar";
import { isAuthenticated } from "@/lib/session";
import "@/app/blog/blog.css";

// Headings on the blog: a light geometric sans, set large.
const heading = Outfit({ subsets: ["latin"], weight: ["300", "400", "500"], variable: "--font-blog-heading" });

export async function BlogShell({ children }: { children: ReactNode }) {
  const signedIn = await isAuthenticated();
  return (
    <PublicShell signedIn={signedIn}>
      <FloatingNav
        navItems={[{ name: "Guides", link: "/blog" }, { name: "Case studies", link: "/case-studies" }, { name: "Pricing", link: "/pricing" }]}
        action={{ name: signedIn ? "Dashboard" : "Register your gym", shortName: signedIn ? "Dashboard" : "Register", link: signedIn ? "/app" : "/register" }}
      />
      <div className={`blog ${heading.variable}`}>{children}</div>
    </PublicShell>
  );
}
