import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { ArrowRight, Users, Wallet, CalendarDays } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `About — ${BRAND}`,
  description: "One workspace for the people, payments, and everyday work behind an independent gym.",
};

const AREAS = [
  { icon: Users, title: "Your people", body: "Keep members, trainers, and front-desk staff in one workspace, with access based on their roles." },
  { icon: Wallet, title: "Your money", body: "Track card and offline payments together. Member card payments go to your gym’s own Stripe account." },
  { icon: CalendarDays, title: "Your day", body: "Manage classes, check-ins, shifts, and tasks alongside the records your team needs." },
];

export default function AboutPage() {
  return <PublicShell>
    <section className="mx-auto max-w-[1240px] px-5 py-16 lg:px-10 lg:py-24">
      <p className="font-mono text-xs uppercase tracking-widest text-brand">About {BRAND}</p>
      <h1 className="mt-5 max-w-[18ch] text-5xl font-medium leading-tight tracking-tight sm:text-6xl">Less admin. More time on the floor.</h1>
      <p className="mt-6 max-w-[58ch] text-lg leading-8 text-muted-foreground">Running an independent gym means looking after people and a business at the same time. {BRAND} brings the everyday work into one place, so your team can keep moving.</p>
      <div className="mt-14 grid gap-5 md:grid-cols-3">
        {AREAS.map(({ icon: Icon, title, body }) => <article key={title} className="rounded-lg border border-border bg-card p-7">
          <Icon className="size-6 text-brand" aria-hidden="true" />
          <h2 className="mt-6 text-xl font-medium">{title}</h2>
          <p className="mt-3 text-sm leading-7 text-muted-foreground">{body}</p>
        </article>)}
      </div>
      <div className="mt-16 grid gap-8 border-t border-border pt-10 md:grid-cols-2">
        <h2 className="text-3xl font-medium tracking-tight">One product. A place for everyone.</h2>
        <div className="text-base leading-8 text-muted-foreground">
          <p>Owners and managers run the business from the web portal. Staff use the tools their role needs. Members join, pay, and book through the app.</p>
          <p className="mt-4">Your gym sets its own membership plans and prices. Your members pay you directly. We charge a separate subscription for the software.</p>
          <Link href="/pricing" className="mt-6 inline-flex items-center gap-2 text-sm font-medium text-brand">Explore pricing <ArrowRight className="size-4" aria-hidden="true" /></Link>
        </div>
      </div>
    </section>
  </PublicShell>;
}
