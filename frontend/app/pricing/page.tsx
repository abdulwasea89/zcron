import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { Check } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { BRAND, TIERS } from "@/lib/site";

export const metadata: Metadata = {
  title: `Pricing — ${BRAND}`,
  description: "Starter $29 per month for up to 25 members. Pro $79 per month for up to 100 members. Enterprise pricing for larger gyms.",
};

// Every self-serve tier includes the same features; tiers differ by member limit.
const INCLUDED = [
  "Web portal and mobile app for your whole team",
  "Membership plans, signup, and member import",
  "Card payments into your own Stripe account",
  "Cash logging and end-of-day reconciliation",
  "Payment-proof review queue",
  "Classes, bookings, waitlists, and check-in",
  "Staff roles, shifts, tasks, and payroll",
  "Leads, shared inbox, retention, and campaigns",
  "Invoices, refunds, analytics, and audit log",
];

const FAQ = [
  {
    q: "Do you take a cut of member payments?",
    a: `No. Members pay your gym through your own Stripe account. Stripe charges its standard processing fees; ${BRAND} adds no per-transaction fee.`,
  },
  {
    q: "What happens when I reach my member limit?",
    a: "Upgrade from Billing in the web portal. Upgrades take effect immediately and are prorated. A downgrade takes effect at the start of your next billing period and is only possible while your member count fits the smaller plan.",
  },
  {
    q: "Can I cancel?",
    a: "Yes. Cancel from Billing at any time. Your gym keeps full access until the end of the period you have paid for.",
  },
  {
    q: "What if a subscription payment fails?",
    a: "We notify you and Stripe retries the charge. If it still fails after the grace period, your workspace becomes read-only until billing is updated; your members keep using the app during that time.",
  },
  {
    q: "Are taxes included?",
    a: "Prices are in US dollars and exclude any tax that applies where you are. The total, including tax, is shown before you pay.",
  },
];

export default function PricingPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-[1240px] px-5 pb-10 pt-16 lg:px-10 lg:pt-24">
        <h1 className="max-w-[18ch] font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.98] tracking-tight">
          Simple pricing, based on your member count.
        </h1>
        <p className="mt-5 max-w-[56ch] text-lg leading-8 text-muted-foreground">
          Every plan includes every feature. Pick the plan that fits how many active members you have.
        </p>
      </section>

      <section className="mx-auto max-w-[1240px] px-5 pb-20 lg:px-10">
        <div className="grid gap-4 lg:grid-cols-3">
          {TIERS.map((tier, i) => (
            <div
              key={tier.id}
              className={`flex flex-col rounded-lg border p-6 ${i === 1 ? "border-brand" : "border-border"}`}
            >
              <div className="flex items-center justify-between">
                <h2 className="text-base font-semibold">{tier.name}</h2>
                {i === 1 && (
                  <span className="rounded-full bg-brand/10 px-2.5 py-0.5 text-xs font-medium text-brand">Most gyms</span>
                )}
              </div>
              <p className="mt-4 flex items-baseline gap-1">
                <span className="text-4xl font-semibold tabular-nums tracking-tight">${tier.price}</span>
                <span className="text-sm text-muted-foreground">per month</span>
              </p>
              <p className="mt-1 text-sm font-medium">Up to {tier.memberCap} members</p>
              <p className="mt-3 text-sm leading-6 text-muted-foreground">{tier.blurb}</p>
              <Link
                href="/register"
                className={`mt-6 inline-flex h-10 items-center justify-center rounded-full px-4 text-sm font-medium transition ${
                  i === 1
                    ? "bg-brand text-brand-foreground hover:brightness-110"
                    : "border border-border hover:bg-secondary"
                }`}
              >
                Start with {tier.name}
              </Link>
            </div>
          ))}

          <div className="flex flex-col rounded-lg border border-border bg-secondary/50 p-6">
            <h2 className="text-base font-semibold">Enterprise</h2>
            <p className="mt-4 text-4xl font-semibold tracking-tight">Custom</p>
            <p className="mt-1 text-sm font-medium">Unlimited members</p>
            <p className="mt-3 text-sm leading-6 text-muted-foreground">
              For large gyms that need required two-factor sign-in for staff, dedicated support, and a service-level
              agreement. Set up with our team.
            </p>
            <Link
              href="/contact"
              className="mt-6 inline-flex h-10 items-center justify-center rounded-full border border-border px-4 text-sm font-medium transition-colors hover:bg-secondary"
            >
              Contact sales
            </Link>
          </div>
        </div>

        <div className="mt-14 border-t border-border pt-10">
          <h2 className="text-base font-semibold">Included in every plan</h2>
          <ul className="mt-5 grid gap-x-10 gap-y-3 sm:grid-cols-2 lg:grid-cols-3">
            {INCLUDED.map((item) => (
              <li key={item} className="flex gap-3 text-sm leading-6 text-muted-foreground">
                <Check className="mt-1 h-4 w-4 shrink-0 text-brand" aria-hidden="true" />
                {item}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto grid max-w-[1240px] gap-10 px-5 py-20 lg:grid-cols-[1fr_2fr] lg:px-10">
          <h2 className="font-display text-4xl tracking-tight">Questions</h2>
          <dl className="divide-y divide-border border-y border-border">
            {FAQ.map((item) => (
              <div key={item.q} className="py-5">
                <dt className="text-sm font-semibold">{item.q}</dt>
                <dd className="mt-2 text-sm leading-6 text-muted-foreground">{item.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>
    </PublicShell>
  );
}
