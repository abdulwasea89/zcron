import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { Plus } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `Frequently asked questions — ${BRAND}`,
  description: "Answers about gym setup, member payments, staff access, and your Zcron subscription.",
};

const QUESTIONS = [
  { group: "Getting started", items: [
    { q: "Who is this for?", a: `${BRAND} is built for independent gyms and the people who run them: owners, managers, trainers, and front-desk staff. Members use the app for their own gym activities.` },
    { q: "How do I get my gym ready?", a: "Register your gym, verify your email, choose a subscription, and complete the setup checklist. Connect your Stripe account and publish a membership plan before opening enrollment." },
    { q: "Can I bring my existing members?", a: "Yes. Import your member list through the web portal, or invite people individually. You can also share your gym code when open enrollment is enabled." },
  ] },
  { group: "Payments and membership", items: [
    { q: "Where do member card payments go?", a: "Into your gym’s own Stripe account. Your gym manages its prices, refunds, and disputes. The software subscription is billed separately." },
    { q: "Can I record cash or bank transfers?", a: "Yes. Staff with permission can record offline payments against a member. Cash reconciliation compares the day’s recorded payments with the actual count." },
    { q: "Who do members contact about a refund?", a: "Their gym. Member payments follow the gym’s refund terms. Our refund policy explains the difference between membership payments and the software subscription." },
  ] },
  { group: "Your workspace", items: [
    { q: "Does everyone have the same access?", a: "No. Owners, managers, trainers, front-desk staff, and members have different permissions. Financial administration and security configuration are handled in the web portal." },
    { q: "Can I change the appearance?", a: "Yes. Use Appearance in the footer or the workspace theme settings. Your chosen theme is remembered in this browser and used across public pages and the portal." },
    { q: "Can I cancel the software subscription?", a: "Yes. Cancel from Billing in the web portal. Access continues until the end of the period you have paid for. See the terms and refund policy for details." },
  ] },
];

export default function FaqPage() {
  return <PublicShell>
    <section className="mx-auto max-w-[960px] px-5 py-16 lg:py-24">
      <p className="font-mono text-xs uppercase tracking-widest text-brand">A few useful answers</p>
      <h1 className="mt-5 text-4xl font-medium tracking-tight sm:text-6xl">Frequently asked questions</h1>
      <p className="mt-5 text-lg leading-8 text-muted-foreground">From your first setup to the everyday details.</p>
      <div className="mt-14 flex flex-col gap-12">
        {QUESTIONS.map(group => <section key={group.group}>
          <h2 className="mb-4 text-sm font-medium uppercase tracking-widest text-brand">{group.group}</h2>
          <div className="divide-y divide-border border-y border-border">
            {group.items.map(item => <details key={item.q} className="group">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-5 py-6 text-base font-medium [&::-webkit-details-marker]:hidden">{item.q}<Plus className="size-4 shrink-0 text-brand group-open:rotate-45" aria-hidden="true" /></summary>
              <p className="max-w-[72ch] pb-6 text-sm leading-7 text-muted-foreground">{item.a}</p>
            </details>)}
          </div>
        </section>)}
      </div>
      <p className="mt-12 text-sm text-muted-foreground">Need a hand? <Link href="/contact" className="text-brand underline underline-offset-4">Contact us</Link>, or read our <Link href="/policies" className="text-brand underline underline-offset-4">policies</Link>.</p>
    </section>
  </PublicShell>;
}
