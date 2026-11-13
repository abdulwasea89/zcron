import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import {
  Banknote,
  CalendarCheck,
  ClipboardCheck,
  Inbox,
  LineChart,
  ReceiptText,
  ShieldCheck,
  Smartphone,
  Users,
  Wallet,
} from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";
import { isAuthenticated } from "@/lib/session";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `${BRAND} — Gym management for independent gyms`,
  description:
    "Memberships, card and cash payments, classes, staff, and payroll for independent gyms. Members pay your gym directly through your own Stripe account.",
};

// Copy describes shipped capabilities only; see docs/Acron_Launch_Readiness_and_User_Flows.pdf
// before adding a claim here.
const FEATURES = [
  {
    icon: Users,
    title: "Members and plans",
    body: "Build recurring, class-pack, and drop-in plans. Members join with your gym code, verify their email, and pay. Import your existing list from CSV or Excel.",
  },
  {
    icon: Wallet,
    title: "Payments to your own account",
    body: "Card payments go straight to your Stripe account. Every payment request carries an idempotency key, so a double tap never charges twice.",
  },
  {
    icon: Banknote,
    title: "Cash that reconciles",
    body: "Front desk logs cash, bank transfers, and wallet payments in seconds, even offline. End-of-day counts flag discrepancies by staff member.",
  },
  {
    icon: ReceiptText,
    title: "Payment-proof review",
    body: "Receipt screenshots are read, checked for duplicates, and matched against your plans before a staff member approves them.",
  },
  {
    icon: CalendarCheck,
    title: "Classes and check-in",
    body: "Schedule sessions with capacity and waitlists, take bookings, check members in, and handle walk-ins and day passes.",
  },
  {
    icon: ClipboardCheck,
    title: "Staff and payroll",
    body: "Shifts, tasks, and roles for trainers and front desk. Payroll combines fixed pay, hours, classes, and commission into a reviewed, locked run.",
  },
  {
    icon: Inbox,
    title: "Leads and a shared inbox",
    body: "Capture enquiries from your website and ad forms, follow up on time, and answer email, SMS, and WhatsApp from one team inbox.",
  },
  {
    icon: LineChart,
    title: "Retention and reports",
    body: "See who is training less, assign follow-ups, and run win-back offers. Revenue, refunds, and expenses are reported per currency.",
  },
];

const STEPS = [
  { title: "Register and choose a plan", body: "Create your owner account, verify your email, add your gym details, and pay the first month." },
  { title: "Connect Stripe", body: "Link your own Stripe account so member payments land directly in your bank." },
  { title: "Publish membership plans", body: "Set prices, billing type, and who can see each plan. Member signup opens once a plan is live." },
  { title: "Invite your team and members", body: "Share your gym code, send invites, or import your current members." },
];

const ROLES = [
  { role: "Owners", body: "Run everything from the web portal. Approve requests, set the gym open or closed, and check today's numbers from your phone." },
  { role: "Managers", body: "Handle members, plans, classes, approvals, refunds, and the inbox day to day." },
  { role: "Front desk", body: "Check members in, log cash, review payment proof, and close the till at the end of the day." },
  { role: "Trainers", body: "Clock in and out, see tasks, record personal-training sessions, and view pay statements." },
  { role: "Members", body: "Join, pay, book classes, pause or change a plan, and keep separate memberships at more than one gym." },
];

const MONEY = [
  { k: "Your subscription", v: `A flat monthly fee to ${BRAND}, based on how many members you have.` },
  { k: "Member payments", v: `Paid into your own Stripe account. ${BRAND} never holds your members' money.` },
  { k: "Staff pay", v: "Calculated from salary, hours, classes, and commission, with every change recorded." },
];

const primaryCta =
  "inline-flex h-11 items-center rounded-full bg-brand px-5 text-sm font-medium text-brand-foreground transition hover:brightness-110";
const secondaryCta =
  "inline-flex h-11 items-center rounded-full border border-border px-5 text-sm font-medium transition-colors hover:bg-secondary";

export default async function Home() {
  if (await isAuthenticated()) redirect("/app");

  return (
    <PublicShell>
      <section className="mx-auto max-w-[1240px] px-5 pb-16 pt-16 lg:px-10 lg:pb-24 lg:pt-24">
        <p className="inline-flex items-center gap-3 font-mono text-xs text-muted-foreground">
          <span className="h-px w-8 bg-foreground/30" aria-hidden="true" />
          Gym management software
        </p>
        <h1 className="mt-6 max-w-[16ch] font-display text-[clamp(2.75rem,7vw,5.5rem)] leading-[0.95] tracking-tight">
          Run your gym, not your spreadsheets.
        </h1>
        <p className="mt-6 max-w-[56ch] text-lg leading-8 text-muted-foreground">
          {BRAND} keeps memberships, card and cash payments, classes, staff, and payroll in one place. You and your team
          use the web portal and the app; your members use the app.
        </p>
        <div className="mt-8 flex flex-wrap items-center gap-3">
          <Link href="/register" className={primaryCta}>Register your gym</Link>
          <Link href="/pricing" className={secondaryCta}>See pricing</Link>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">From $29 per month. Cancel any time.</p>
      </section>

      <section className="border-y border-border bg-secondary/50">
        <div className="mx-auto grid max-w-[1240px] px-5 py-10 sm:grid-cols-3 sm:divide-x sm:divide-border lg:px-10">
          {MONEY.map((item) => (
            <div key={item.k} className="py-3 sm:px-6 sm:first:pl-0 sm:last:pr-0">
              <p className="font-mono text-[11px] uppercase tracking-widest text-muted-foreground">{item.k}</p>
              <p className="mt-2 text-base leading-7">{item.v}</p>
            </div>
          ))}
        </div>
      </section>

      <section id="features" className="mx-auto max-w-[1240px] scroll-mt-20 px-5 py-20 lg:px-10">
        <h2 className="max-w-[24ch] font-display text-4xl tracking-tight lg:text-5xl">
          Everything the front desk and the back office need.
        </h2>
        <div className="mt-12 grid border-t border-border sm:grid-cols-2 lg:grid-cols-4">
          {FEATURES.map(({ icon: Icon, title, body }) => (
            <div key={title} className="border-b border-border py-6 sm:pr-6">
              <Icon className="h-5 w-5 text-brand" aria-hidden="true" />
              <h3 className="mt-4 text-base font-semibold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto max-w-[1240px] px-5 py-20 lg:px-10">
          <h2 className="font-display text-4xl tracking-tight lg:text-5xl">Ready for members in an afternoon.</h2>
          <ol className="mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {STEPS.map((step, i) => (
              <li key={step.title}>
                <span className="font-mono text-xs tabular-nums text-muted-foreground">0{i + 1}</span>
                <h3 className="mt-2 text-base font-semibold">{step.title}</h3>
                <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.body}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto grid max-w-[1240px] gap-12 px-5 py-20 lg:grid-cols-[1fr_1.4fr] lg:px-10">
          <div>
            <h2 className="font-display text-4xl tracking-tight lg:text-5xl">One system, five kinds of user.</h2>
            <p className="mt-4 max-w-[46ch] text-base leading-7 text-muted-foreground">
              Each person sees what their role needs. Financial and structural changes such as refunds, payroll, and
              plan edits stay on the web portal.
            </p>
            <p className="mt-6 flex items-center gap-3 text-sm text-muted-foreground">
              <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
              Web portal to run the gym · mobile app for daily use
            </p>
          </div>
          <dl className="divide-y divide-border border-y border-border">
            {ROLES.map((r) => (
              <div key={r.role} className="grid gap-1 py-4 sm:grid-cols-[9rem_1fr] sm:gap-6">
                <dt className="text-sm font-semibold">{r.role}</dt>
                <dd className="text-sm leading-6 text-muted-foreground">{r.body}</dd>
              </div>
            ))}
          </dl>
        </div>
      </section>

      <section className="border-t border-border bg-secondary/50">
        <div className="mx-auto max-w-[1240px] px-5 py-20 lg:px-10">
          <div className="flex items-center gap-3">
            <ShieldCheck className="h-5 w-5 text-brand" aria-hidden="true" />
            <h2 className="text-base font-semibold">Built to protect your members and your money</h2>
          </div>
          <ul className="mt-6 grid gap-x-10 gap-y-3 text-sm leading-6 text-muted-foreground sm:grid-cols-2">
            <li>Each gym&apos;s data is kept separate from every other gym&apos;s.</li>
            <li>Card details are entered on Stripe and never reach our servers.</li>
            <li>Passwords are checked against known breaches. Two-factor sign-in is available.</li>
            <li>Every financial change and sensitive record view is written to an audit log.</li>
            <li>You can see and end any active session from your account settings.</li>
            <li>Members can request an export of their data.</li>
          </ul>
        </div>
      </section>

      <section className="border-t border-border">
        <div className="mx-auto flex max-w-[1240px] flex-col items-start gap-6 px-5 py-20 lg:flex-row lg:items-center lg:justify-between lg:px-10">
          <h2 className="max-w-[22ch] font-display text-4xl tracking-tight lg:text-5xl">Set up your gym today.</h2>
          <div className="flex flex-wrap gap-3">
            <Link href="/register" className={primaryCta}>Register your gym</Link>
            <Link href="/contact" className={secondaryCta}>Talk to us</Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
