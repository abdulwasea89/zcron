import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { ArrowUpRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `Policies — ${BRAND}`,
  description: "Find Zcron’s privacy, terms, refunds, billing, and acceptable-use information in one place.",
};

const POLICIES = [
  { href: "/privacy", number: "01", title: "Privacy policy", body: "What information we handle, how it is used, and your choices." },
  { href: "/terms", number: "02", title: "Terms of service", body: "The terms for using the platform, including accounts, subscriptions, and responsibilities." },
  { href: "/refund-policy", number: "03", title: "Refund policy", body: "How platform subscription refunds differ from refunds for your gym membership." },
  { href: "/billing-policy", number: "04", title: "Billing and subscriptions", body: "Renewals, plan changes, cancellations, and who handles each payment." },
  { href: "/acceptable-use", number: "05", title: "Acceptable use", body: "Account security, responsible use, and protecting other people’s information." },
];

export default function PoliciesPage() {
  return <PublicShell>
    <section className="mx-auto max-w-[960px] px-5 py-16 lg:py-24">
      <p className="text-base text-muted-foreground">The details that matter</p>
      <h1 className="mt-5 text-5xl font-medium tracking-tight sm:text-6xl">Policies & terms</h1>
      <p className="mt-6 max-w-[56ch] text-lg leading-8 text-muted-foreground">Understand how {BRAND} works, how information is handled, and what to expect from your subscription.</p>
      <div className="mt-12 flex flex-col gap-4">
        {POLICIES.map(item => <Link key={item.href} href={item.href} className="group flex items-start gap-5 rounded-lg border border-border bg-card p-6 transition-colors hover:border-brand sm:p-8">
          <span className="pt-1 text-sm text-muted-foreground">{item.number}</span>
          <div className="flex-1"><h2 className="text-xl font-medium">{item.title}</h2><p className="mt-2 text-sm leading-7 text-muted-foreground">{item.body}</p></div>
          <ArrowUpRight className="mt-1 size-5 shrink-0 text-brand" aria-hidden="true" />
        </Link>)}
      </div>
      <p className="mt-10 text-sm text-muted-foreground">Questions about a policy? <Link href="/contact" className="text-brand underline underline-offset-4">Contact us</Link>.</p>
    </section>
  </PublicShell>;
}
