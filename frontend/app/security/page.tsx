import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { ShieldCheck, KeyRound, CreditCard, History } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `Security — ${BRAND}`,
  description: "How workspace access, account controls, payment processing, and audit records work in Zcron.",
};

const CONTROLS = [
  { icon: ShieldCheck, title: "Separate gym workspaces", body: "Each gym’s records are kept separate. Access is scoped to the gym you are signed in to and the permissions assigned to your role." },
  { icon: KeyRound, title: "Account controls", body: "Passwords are checked against known breaches. Two-factor sign-in is available, and you can review and end active sessions from your account settings." },
  { icon: CreditCard, title: "Payments through Stripe", body: "Card details are entered on Stripe. Member card payments go to the gym’s own Stripe account; the platform subscription is billed separately." },
  { icon: History, title: "A record of sensitive actions", body: "Audit records help owners review financial changes and sensitive activity in their workspace." },
];

export default function SecurityPage() {
  return <PublicShell>
    <section className="mx-auto max-w-[1240px] px-5 py-16 lg:px-10 lg:py-24">
      <p className="font-mono text-xs uppercase tracking-widest text-brand">Security at {BRAND}</p>
      <h1 className="mt-5 max-w-[18ch] text-5xl font-medium leading-tight tracking-tight sm:text-6xl">Your workspace. Controlled access.</h1>
      <p className="mt-6 max-w-[58ch] text-lg leading-8 text-muted-foreground">Tools to help gym owners manage access, protect accounts, and review what happens in their business.</p>
      <div className="mt-14 grid gap-5 md:grid-cols-2">
        {CONTROLS.map(({ icon: Icon, title, body }) => <article key={title} className="rounded-lg border border-border bg-card p-7">
          <Icon className="size-6 text-brand" aria-hidden="true" />
          <h2 className="mt-5 text-xl font-medium">{title}</h2>
          <p className="mt-3 max-w-[58ch] text-sm leading-7 text-muted-foreground">{body}</p>
        </article>)}
      </div>
      <section className="mt-12 border-l-2 border-brand bg-secondary/40 p-7">
        <h2 className="text-xl font-medium">Report a security concern</h2>
        <p className="mt-3 max-w-[70ch] text-sm leading-7 text-muted-foreground">Use the security reporting contact on our contact page. Include the affected page and the steps needed to reproduce the issue. Please avoid accessing other people’s data or including passwords and payment details.</p>
        <Link href="/contact" className="mt-5 inline-block text-sm font-medium text-brand underline underline-offset-4">Security contact →</Link>
      </section>
      <p className="mt-8 text-sm text-muted-foreground">For information about personal data and your choices, read our <Link href="/privacy" className="text-brand underline underline-offset-4">privacy policy</Link>.</p>
    </section>
  </PublicShell>;
}
