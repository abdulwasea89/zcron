import type { Metadata } from "next";
import Link from "next/link";
import type { ReactNode } from "react";
import { ArrowRight } from "lucide-react";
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
const FACTS = [
  { k: "From", v: "$29 / month" },
  { k: "Roles", v: "5, one system" },
  { k: "Member money", v: "Straight to your Stripe" },
  { k: "Runs on", v: "Web · iOS · Android" },
];

const FEATURES = [
  { title: "Members and plans.", body: "Recurring, class-pack and drop-in plans. Members join with your gym code, verify their email and pay. Import your list from CSV or Excel." },
  { title: "Payments to your account.", body: "Card payments land in your own Stripe account. Every payment carries an idempotency key, so a double tap never charges twice." },
  { title: "Cash that reconciles.", body: "Front desk logs cash, transfers and wallet payments, even offline. End-of-day counts flag discrepancies by staff member." },
  { title: "Payment-proof review.", body: "Receipt photos are read, checked for duplicates and matched to your plans before a staff member approves them." },
  { title: "Classes and check-in.", body: "Sessions with capacity and waitlists, bookings, QR check-in, walk-ins and day passes." },
  { title: "Staff and payroll.", body: "Shifts, tasks and roles. Payroll combines salary, hours, classes and commission into a reviewed, locked run." },
  { title: "Leads and one inbox.", body: "Capture enquiries from your site and ad forms, follow up on time, answer email, SMS and WhatsApp in one place." },
  { title: "Retention and reports.", body: "See who is training less, assign follow-ups, run win-back offers. Revenue and refunds reported per currency." },
];

const MONEY = [
  { k: "Your subscription", v: `A flat monthly fee to ${BRAND}, based on how many members you have.` },
  { k: "Member payments", v: `Paid into your own Stripe account. ${BRAND} never holds your members' money.` },
  { k: "Staff pay", v: "Calculated from salary, hours, classes and commission, with every change recorded." },
];

const STEPS = [
  { title: "Register", body: "Create your owner account, verify your email, add your gym and pay the first month." },
  { title: "Connect Stripe", body: "Link your own Stripe account so member payments land directly in your bank." },
  { title: "Publish plans", body: "Set prices, billing type and visibility. Member signup opens once a plan is live." },
  { title: "Bring people in", body: "Share your gym code, send invites, or import your current members." },
];

const ROLES = [
  { role: "Owners", body: "Run everything from the web portal. Approve requests and check today's numbers from your phone." },
  { role: "Managers", body: "Members, plans, classes, approvals, refunds and the inbox, day to day." },
  { role: "Front desk", body: "Check members in, log cash, review payment proof, close the till." },
  { role: "Trainers", body: "Clock in and out, see tasks, record sessions, view pay statements." },
  { role: "Members", body: "Join, pay, book classes, pause or change a plan, belong to more than one gym." },
];

const SECURITY = [
  "Each gym's data is kept separate from every other gym's.",
  "Card details are entered on Stripe and never reach our servers.",
  "Passwords are checked against known breaches. Two-factor sign-in is available.",
  "Every financial change and sensitive record view is written to an audit log.",
  "You can see and end any active session from your account settings.",
  "Members can request an export of their data.",
];

// The review a receipt photo goes through, shown as a log.
const REVIEW_LOG: [string, string][] = [
  ["receipt.uploaded", "Sarah C. · photo, 2.1 MB"],
  ["read", "$149.00 · Apr 03 · Iron Pulse Boxing"],
  ["duplicate check", "no earlier match"],
  ["plan match", "Monthly Unlimited · $149.00"],
  ["status", "→ front desk approval"],
];

const pillLight =
  "inline-flex h-12 items-center gap-2 rounded-full bg-foreground px-7 text-[15px] font-medium text-background transition hover:opacity-90";
const pillOutline =
  "inline-flex h-12 items-center rounded-full border border-foreground/30 px-7 text-[15px] font-medium transition-colors hover:border-foreground/70";

/** Pseudo-random but stable (server-rendered) bar field for the hero. */
function heroBars() {
  let seed = 7;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const tones = ["var(--landing-accent)", "#2dd4bf", "#38bdf8", "#a3e635", "#e2e8f0"];
  return Array.from({ length: 64 }, (_, i) => ({
    left: `${(i / 64) * 100 + rnd() * 1.2}%`,
    top: `${rnd() * 55}%`,
    height: `${18 + rnd() * 40}%`,
    width: rnd() > 0.85 ? 3 : 2,
    color: tones[Math.floor(rnd() * tones.length)],
    delay: `${(rnd() * 6).toFixed(2)}s`,
    duration: `${(3 + rnd() * 5).toFixed(2)}s`,
    opacity: (0.25 + rnd() * 0.75).toFixed(2),
  }));
}

function SectionLabel({ n, label }: { n: string; label: string }) {
  return (
    <div className="lg:sticky lg:top-28">
      <p className="flex items-center gap-2 font-mono text-[12px] uppercase tracking-[0.14em] text-foreground/80">
        <span className="text-[var(--landing-accent)]" aria-hidden="true">▸</span>
        {label}
      </p>
      <p className="mt-3 font-mono text-[96px] font-light leading-none tracking-tighter text-foreground/10 lg:text-[128px]" aria-hidden="true">
        {n}
      </p>
    </div>
  );
}

function Statement({ lead, rest }: { lead: string; rest: ReactNode }) {
  return (
    <h2 className="text-[clamp(1.9rem,3.6vw,3.1rem)] font-normal leading-[1.12] tracking-[-0.02em]">
      <span className="text-foreground">{lead}</span>{" "}
      <span className="text-foreground/45">{rest}</span>
    </h2>
  );
}

export default async function Home() {
  const signedIn = await isAuthenticated();
  const bars = heroBars();

  return (
    <PublicShell dark signedIn={signedIn}>
      {/* Hero */}
      <section className="relative isolate overflow-hidden border-b border-border">
        <div className="landing-bars absolute inset-0 -z-10" aria-hidden="true">
          {bars.map((b, i) => (
            <span
              key={i}
              className="landing-bar"
              style={{
                left: b.left, top: b.top, height: b.height, width: b.width,
                background: `linear-gradient(to bottom, transparent, ${b.color} 30%, ${b.color} 70%, transparent)`,
                animationDelay: b.delay, animationDuration: b.duration,
                ["--bar-opacity" as string]: b.opacity,
              }}
            />
          ))}
        </div>
        <div className="mx-auto flex min-h-[calc(100dvh-6.5rem)] max-w-[1280px] flex-col justify-end px-5 pb-14 pt-40 lg:px-8 lg:pb-20">
          <p className="flex items-center gap-2.5 font-mono text-[12px] uppercase tracking-[0.14em] text-foreground/80">
            <span className="inline-block h-2 w-2 bg-[var(--landing-accent)]" aria-hidden="true" />
            Built for independent gyms
          </p>
          <h1 className="mt-6 max-w-[20ch] text-[clamp(2.6rem,6.4vw,5.4rem)] font-normal leading-[1.02] tracking-[-0.035em]">
            The operating system for{" "}
            <span className="underline decoration-foreground/40 decoration-dashed decoration-1 underline-offset-[0.16em]">your gym</span>.
          </h1>
          <p className="mt-6 max-w-[54ch] text-lg leading-8 text-foreground/60">
            Memberships, card and cash payments, classes, staff and payroll in one place. Your team uses the web portal
            and the app. Your members use the app.
          </p>
          <div className="mt-9 flex flex-wrap items-center gap-3">
            {signedIn ? (
              <Link href="/app" className={pillLight}>Open dashboard <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            ) : (
              <Link href="/register" className={pillLight}>Register your gym <ArrowRight className="h-4 w-4" aria-hidden="true" /></Link>
            )}
            <Link href="/pricing" className={pillOutline}>See pricing</Link>
          </div>
        </div>
      </section>

      {/* Facts strip */}
      <section className="border-b border-border">
        <dl className="mx-auto grid max-w-[1280px] grid-cols-2 px-5 lg:grid-cols-4 lg:px-8">
          {FACTS.map((f, i) => (
            <div key={f.k} className={`py-8 ${i % 2 ? "pl-5 lg:pl-8" : ""} ${i > 1 ? "border-t border-border lg:border-t-0" : ""} ${i ? "border-l border-border lg:pl-8" : ""}`}>
              <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/50">{f.k}</dt>
              <dd className="mt-2 text-lg text-foreground lg:text-xl">{f.v}</dd>
            </div>
          ))}
        </dl>
      </section>

      {/* 01 — features */}
      <section id="features" className="landing-columns relative scroll-mt-28 border-b border-border">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-16 lg:px-8 lg:py-32">
          <SectionLabel n="01" label="Run the gym" />
          <div>
            <Statement
              lead="Not just memberships."
              rest={<>{BRAND} is the whole gym: payments, cash, classes, staff and payroll, on the web and on your phone.</>}
            />
            <div className="mt-16 grid gap-x-12 gap-y-10 sm:grid-cols-2">
              {FEATURES.map((f) => (
                <p key={f.title} className="text-[17px] leading-7">
                  <span className="text-foreground">{f.title}</span>{" "}
                  <span className="text-foreground/50">{f.body}</span>
                </p>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* 02 — money */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-16 lg:px-8 lg:py-32">
          <SectionLabel n="02" label="Follow the money" />
          <div>
            <Statement lead="Your members pay you." rest={<>Not us. Three money flows, kept apart and recorded.</>} />
            <div className="mt-14 grid border-t border-border sm:grid-cols-3">
              {MONEY.map((m, i) => (
                <div key={m.k} className={`py-7 ${i ? "border-t border-border sm:border-l sm:border-t-0 sm:pl-7" : ""} sm:pr-7`}>
                  <p className="font-mono text-[11px] uppercase tracking-[0.14em] text-[var(--landing-accent)]">{m.k}</p>
                  <p className="mt-3 text-base leading-7 text-foreground/70">{m.v}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Banner + example log */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-[1280px] items-center gap-14 px-5 py-24 lg:grid-cols-[1.1fr_1fr] lg:px-8 lg:py-32">
          <div>
            <p className="font-mono text-[clamp(1.9rem,4.4vw,3.6rem)] uppercase leading-[1.08] tracking-[0.02em] text-[var(--landing-accent-soft)]">
              <span className="landing-band">From the front desk</span>
              <br />
              <span className="landing-band">to the back office</span>
            </p>
            <p className="mt-6 max-w-[40ch] font-mono text-sm uppercase leading-6 tracking-[0.06em] text-foreground/70">
              Every payment, check-in and pay run in one record.
            </p>
          </div>
          <figure className="border border-border bg-[var(--landing-panel)]">
            <figcaption className="flex items-center justify-between border-b border-border px-5 py-3 font-mono text-[11px] uppercase tracking-[0.14em] text-foreground/50">
              <span>Example · payment-proof review</span>
              <span className="flex gap-1.5" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-foreground/20" />
                <span className="h-2 w-2 rounded-full bg-foreground/20" />
                <span className="h-2 w-2 rounded-full bg-[var(--landing-accent)]" />
              </span>
            </figcaption>
            <dl className="space-y-3 p-5 font-mono text-[13px] leading-6">
              {REVIEW_LOG.map(([k, v]) => (
                <div key={k} className="grid grid-cols-[9.5rem_1fr] gap-3">
                  <dt className="text-foreground/45">{k}</dt>
                  <dd className={k === "status" ? "text-[var(--landing-accent)]" : "text-foreground/90"}>{v}</dd>
                </div>
              ))}
            </dl>
          </figure>
        </div>
      </section>

      {/* 03 — setup */}
      <section id="how-it-works" className="scroll-mt-28 border-b border-border">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-16 lg:px-8 lg:py-32">
          <SectionLabel n="03" label="Get set up" />
          <div>
            <Statement lead="Ready for members in an afternoon." rest="Four steps, and the setup checklist walks you through each one." />
            <ol className="mt-14 grid gap-px overflow-hidden border border-border bg-border sm:grid-cols-2 lg:grid-cols-4">
              {STEPS.map((s, i) => (
                <li key={s.title} className="bg-background p-6">
                  <span className="font-mono text-xs tabular-nums text-[var(--landing-accent)]">0{i + 1}</span>
                  <h3 className="mt-4 text-base text-foreground">{s.title}</h3>
                  <p className="mt-2 text-sm leading-6 text-foreground/55">{s.body}</p>
                </li>
              ))}
            </ol>
          </div>
        </div>
      </section>

      {/* 04 — roles */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-16 lg:px-8 lg:py-32">
          <SectionLabel n="04" label="Everyone on it" />
          <div>
            <Statement
              lead="One system, five kinds of user."
              rest="Each person sees what their role needs. Refunds, payroll and plan edits stay on the web portal."
            />
            <dl className="mt-14 divide-y divide-border border-y border-border">
              {ROLES.map((r) => (
                <div key={r.role} className="grid gap-1 py-5 sm:grid-cols-[10rem_1fr] sm:gap-8">
                  <dt className="font-mono text-[12px] uppercase tracking-[0.14em] text-foreground/80">{r.role}</dt>
                  <dd className="text-base leading-7 text-foreground/55">{r.body}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>
      </section>

      {/* 05 — security */}
      <section className="border-b border-border">
        <div className="mx-auto grid max-w-[1280px] gap-10 px-5 py-24 lg:grid-cols-[minmax(0,1fr)_minmax(0,2.4fr)] lg:gap-16 lg:px-8 lg:py-32">
          <SectionLabel n="05" label="Safe by default" />
          <div>
            <Statement lead="Built to protect your members and your money." rest="Health and payment data, handled like it matters." />
            <ul className="mt-14 grid gap-x-12 gap-y-5 sm:grid-cols-2">
              {SECURITY.map((line) => (
                <li key={line} className="flex gap-3 text-base leading-7 text-foreground/65">
                  <span className="mt-[11px] h-1.5 w-1.5 shrink-0 bg-[var(--landing-accent)]" aria-hidden="true" />
                  {line}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="relative isolate overflow-hidden">
        <div className="landing-glow absolute inset-0 -z-10" aria-hidden="true" />
        <div className="mx-auto flex max-w-[1280px] flex-col items-start gap-8 px-5 py-28 lg:flex-row lg:items-end lg:justify-between lg:px-8 lg:py-36">
          <h2 className="max-w-[16ch] text-[clamp(2.4rem,5.2vw,4.4rem)] font-normal leading-[1.03] tracking-[-0.03em]">
            Set up your gym today.
          </h2>
          <div className="flex flex-wrap gap-3">
            <Link href={signedIn ? "/app" : "/register"} className={pillLight}>
              {signedIn ? "Open dashboard" : "Register your gym"} <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link href="/contact" className={pillOutline}>Talk to us</Link>
          </div>
        </div>
      </section>
    </PublicShell>
  );
}
