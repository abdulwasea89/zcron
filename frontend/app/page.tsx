import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "@/components/SiteLink";
import type { ReactNode } from "react";
import {
  ArrowRight, Banknote, Building2, CalendarDays, Check, CreditCard, Plus, ScrollText,
  ShieldCheck, Smartphone, UserCheck, Users, Wallet,
} from "lucide-react";
import { FrontDesk } from "@/components/home/FrontDesk";
import { PlanPicker } from "@/components/home/PlanPicker";
import { TiltCard } from "@/components/home/TiltCard";
import { BentoGrid, BentoGridItem } from "@/components/ui/bento-grid";
import { HeroBlocks } from "@/components/public/HeroBlocks";
import { RoleTabs } from "@/components/home/RoleTabs";
import { ScrollStory } from "@/components/home/ScrollStory";
import { PublicShell } from "@/components/public/PublicShell";
import { JsonLd } from "@/components/JsonLd";
import { isAuthenticated } from "@/lib/session";
import { organizationLd, websiteLd } from "@/lib/seo";
import { BRAND, TIERS } from "@/lib/site";
import "./home.css";

export const metadata: Metadata = {
  title: `${BRAND} — Gym management for independent gyms`,
  description:
    "Memberships, card and cash payments, classes, staff, and payroll for independent gyms. Members pay your gym directly through your own Stripe account.",
};

// Headings: Geist. Colors come from the theme the visitor has chosen.
const display = Geist({ subsets: ["latin"], weight: ["400", "500"], variable: "--font-home-display" });

// Copy describes shipped capabilities only; see docs/Acron_Launch_Readiness_and_User_Flows.pdf
// before adding a claim here.
const MONEY = [
  { k: "Member payments", from: "Members", to: "Your Stripe account", v: `Card payments land in your own Stripe account. ${BRAND} never holds your members' money.` },
  { k: "Your subscription", from: "Your gym", to: BRAND, v: "A flat monthly fee, based on how many members you have." },
  { k: "Staff pay", from: "Your gym", to: "Your staff", v: "Salary, hours, classes and commission, with every change recorded." },
];

// One gym day, in order. Previews use example figures.
const DAY: { time: string; title: string; body: string; preview?: [string, string, boolean?][] }[] = [
  { time: "6:00 AM", title: "Doors open", body: "Members scan their pass at the desk. Walk-ins and day passes are sold on the spot." },
  {
    time: "9:40 AM", title: "A receipt photo comes in",
    body: "A member who paid in cash uploads proof. It is read, checked against earlier uploads and matched to a plan before staff approve it.",
    preview: [["Amount read", "$149.00"], ["Duplicate check", "No earlier match"], ["Plan match", "Monthly Unlimited"], ["Next", "Front desk approval", true]],
  },
  {
    time: "12:15 PM", title: "The 6 PM class fills up",
    body: "Sessions have a capacity and a waitlist. Members book from the app, and a freed spot goes to the next person waiting.",
    preview: [["Boxing · 6:00 PM", "20 of 20 booked"], ["Waitlist", "3 waiting", true]],
  },
  { time: "5:45 PM", title: "Cash at the counter", body: "Front desk logs cash, transfers and wallet payments against the member, even when the connection drops." },
  {
    time: "9:00 PM", title: "Close the till",
    body: "Count the drawer. A difference between recorded and counted cash is flagged with the staff member's name.",
    preview: [["Recorded today", "$73.00"], ["Counted", "$73.00"], ["Difference", "None", true]],
  },
  {
    time: "Month end", title: "Run payroll",
    body: "Salary, hours, classes and commission combine into a run you review, adjust with a note, and lock.",
    preview: [["Fixed salary", "$1,500.00"], ["Hours · 40 × $25", "$1,000.00"], ["Classes · 12 × $30", "$360.00"], ["Run status", "Locked for review", true]],
  },
];

const STEPS = [
  { title: "Register", body: "Create your owner account, verify your email, add your gym and pay the first month." },
  { title: "Connect Stripe", body: "Link your own Stripe account so member payments land directly in your bank." },
  { title: "Publish plans", body: "Set prices, billing type and visibility. Member signup opens once a plan is live." },
  { title: "Bring people in", body: "Share your gym code, send invites, or import your current members." },
];

const ROLES = [
  { role: "Owners", body: "Run everything from the web portal. Approve requests and check today's numbers from your phone." },
  { role: "Managers", body: "Manage memberships, plans, classes, approvals, and refunds." },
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

const QUESTIONS = [
  { q: "Can I bring my existing members?", a: "Yes. Import your member list from a spreadsheet in the web portal, or invite members individually." },
  { q: "Can I manage more than one gym?", a: "Yes. Switch gyms from the workspace menu. Each gym keeps its own records, and your permissions follow the role assigned to you there." },
  { q: "What can my team do from a phone?", a: "Owners and managers can check the dashboard and review approvals. Front-desk staff can check members in and log cash payments." },
  { q: "What happens if a member taps Pay twice?", a: "Every payment carries a unique key, so a second tap on a bad connection is recognised as the same payment and is not charged again." },
];

// Capability cells under the hero. Each one is a shipped feature, not a customer claim.
const CAPABILITIES = [
  { icon: Users, label: "Memberships" },
  { icon: CreditCard, label: "Card payments" },
  { icon: CalendarDays, label: "Classes" },
  { icon: UserCheck, label: "Front desk" },
  { icon: Wallet, label: "Cash drawer" },
  { icon: Banknote, label: "Payroll" },
  { icon: ShieldCheck, label: "Approvals" },
  { icon: Building2, label: "Multi-gym" },
  { icon: ScrollText, label: "Audit log" },
  { icon: Smartphone, label: "Mobile app" },
];

const BENTO: { title: string; description: string; icon: typeof Users; span?: string; rows: [string, string][] }[] = [
  { title: "Memberships", description: "Plans, pauses, freezes and renewals for every member.", icon: Users, span: "md:col-span-2",
    rows: [["Monthly Unlimited", "Active"], ["10-class pack", "6 left"], ["Day pass", "Used today"], ["Student plan", "Paused"]] },
  { title: "Card and cash payments", description: "Cards land in your Stripe account. Cash is logged at the desk.", icon: CreditCard,
    rows: [["Card · Stripe", "$149.00"], ["Cash · front desk", "$73.00"], ["Transfer", "$60.00"]] },
  { title: "Classes and waitlists", description: "Capacity limits, bookings, and a freed spot goes to the next person.", icon: CalendarDays,
    rows: [["Boxing · 6:00 PM", "20 / 20"], ["Waitlist", "3 waiting"], ["Yoga · 7:30 PM", "11 / 16"]] },
  { title: "Staff and payroll", description: "Salary, hours, classes and commission in one run you review and lock.", icon: Banknote, span: "md:col-span-2",
    rows: [["Fixed salary", "$1,500.00"], ["Hours · 40 × $25", "$1,000.00"], ["Classes · 12 × $30", "$360.00"], ["Run status", "Locked"]] },
];

const button = "home-button";
const buttonPrimary = "home-button home-button-primary";

function Heading({ eyebrow, title, body }: { eyebrow: string; title: ReactNode; body?: ReactNode }) {
  return (
    <header className="home-heading" data-reveal>
      <p className="home-eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      {body && <p className="home-lede">{body}</p>}
    </header>
  );
}

export default async function Home() {
  const signedIn = await isAuthenticated();
  const primary = (
    <Link href={signedIn ? "/app" : "/register"} className={buttonPrimary}>
      {signedIn ? "Open dashboard" : "Register your gym"} <ArrowRight size={16} aria-hidden="true" />
    </Link>
  );

  return (
    <PublicShell signedIn={signedIn}>
      <JsonLd data={[
        organizationLd,
        websiteLd,
        { "@context": "https://schema.org", "@type": "FAQPage", mainEntity: QUESTIONS.map(({ q, a }) => ({ "@type": "Question", name: q, acceptedAnswer: { "@type": "Answer", text: a } })) },
      ]} />
      <div className={`home ${display.variable}`}>
        <ScrollStory>
          {/* Hero */}
          <div className="home-ticker">
            <div className="home-wrap">
              <span>Member payments go straight to your own Stripe account.</span>
              <span className="home-ticker-end">From ${TIERS[0].price}/mo <i aria-hidden="true" /> Web · iOS · Android</span>
            </div>
          </div>
          <section className="home-hero">
            <div className="home-wrap home-hero-grid">
              <div className="home-hero-copy">
                <h1 data-hero-title>More movement.<br /><span>Less management.</span></h1>
                <p className="home-lede home-hero-lede">Your members, money, and team. Together in one workspace, from the first check-in to the last class.</p>
                <div className="home-actions">{primary}<a href="#product" className="home-link">Take a closer look <ArrowRight size={16} aria-hidden="true" /></a></div>
                {!signedIn && <p className="home-small">Here to train? <Link href="/join">Join your gym</Link></p>}
              </div>
              <HeroBlocks />
            </div>
            <div className="home-wrap home-hero-bottom"><span>Built around the way your gym moves.</span><a href="#product">Meet your workspace <span aria-hidden="true">↘</span></a></div>
          </section>

          {/* Capabilities */}
          <section className="home-strip" aria-label="What is in the workspace">
            <div className="home-wrap home-strip-grid">
              <p className="home-strip-label"><strong>One workspace</strong> for everything a gym runs on.</p>
              {CAPABILITIES.map(({ icon: Icon, label }) => (
                <div key={label} className="home-strip-cell"><Icon size={20} aria-hidden="true" />{label}</div>
              ))}
            </div>
          </section>
          <section id="product" className="home-section home-product">
            <div className="home-wrap">
              <Heading eyebrow="A little less admin" title="Everything starts at the desk." body="A clear view of who’s in, what’s paid, and what needs your attention." />
              <FrontDesk />
            </div>
          </section>

          {/* Bento */}
          <section className="home-section home-bento">
            <div className="home-wrap">
              <Heading eyebrow="The whole gym" title="One workspace. Every part of the day." body="Example figures shown." />
              <BentoGrid className="mt-12">
                {BENTO.map(({ title, description, icon: Icon, span, rows }) => (
                  <BentoGridItem
                    key={title}
                    className={span}
                    title={title}
                    description={description}
                    icon={<Icon size={18} aria-hidden="true" />}
                    header={
                      <div className="home-preview" aria-hidden="true">
                        {rows.map(([k, v], i) => (
                          <div key={k} className="home-row"><span>{k}</span><span className={i === 0 ? "home-tone-brand" : ""}>{v}</span></div>
                        ))}
                      </div>
                    }
                  />
                ))}
              </BentoGrid>
            </div>
          </section>

          {/* A day at the desk */}
          <section id="features" className="home-section scroll-mt-36">
            <div className="home-wrap home-day">
              <div className="home-day-head">
                <Heading
                  eyebrow="From open to close"
                  title="From the first check-in to the last cash count"
                  body="What a day looks like when the front desk and the back office share one system."
                />
              </div>
              <ol className="home-timeline">
                {DAY.map((d) => (
                  <li key={d.time} data-reveal>
                    <span className="home-mono home-time"><b aria-hidden="true">{String(DAY.indexOf(d) + 1).padStart(2, "0")}</b>{d.time}</span>
                    <div>
                      <h3>{d.title}</h3>
                      <p>{d.body}</p>
                      {d.preview && (
                        <div className="home-preview" aria-hidden="true">
                          {d.preview.map(([k, v, tone]) => (
                            <div key={k} className="home-row">
                              <span>{k}</span>
                              <span className={tone ? "home-tone-brand" : ""}>{v}</span>
                            </div>
                          ))}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ol>
            </div>
          </section>

          {/* Money */}
          <section className="home-section home-band">
            <div className="home-wrap">
              <Heading
                eyebrow="Your money stays yours"
                title="Member payments go straight to your Stripe account"
                body="Your subscription and staff pay are recorded separately, so the three never mix."
              />
              <div className="home-ledger" data-reveal>
                {MONEY.map((m) => (
                  <div key={m.k} data-flow className="home-ledger-row">
                    <p className="home-ledger-name">{m.k}</p>
                    <div className="home-flow-path">
                      <span>{m.from}</span>
                      <span className="home-flow-track" aria-hidden="true"><span data-flow-line /></span>
                      <span data-flow-end><span className="sr-only">to </span>{m.to}</span>
                    </div>
                    <p data-flow-body className="home-ledger-note">{m.v}</p>
                  </div>
                ))}
              </div>
            </div>
          </section>

          {/* Setup */}
          <section id="how-it-works" className="home-section scroll-mt-36">
            <div className="home-wrap">
              <Heading
                eyebrow="Make yourself at home"
                title="Four steps to your first member"
                body="The setup checklist in your workspace walks you through each one. Member signup opens once a plan is live."
              />
              <ol className="home-setup-steps">
                {STEPS.map((step, i) => <li key={step.title} data-reveal><span className="home-step-number">{String(i + 1).padStart(2, "0")}</span><h3>{step.title}</h3><p>{step.body}</p></li>)}
              </ol>
            </div>
          </section>

          <section className="home-section home-mobile">
            <div className="home-wrap home-mobile-grid">
              <TiltCard className="home-phone" label="Example member app showing a booked boxing class">
                <div className="home-phone-top"><span>9:41</span><span>{BRAND}</span></div>
                <p>Good evening, Sarah</p><h3>Make time<br />for you.</h3>
                <div className="home-class-art" aria-hidden="true"><span /><span /><span /></div>
                <div className="home-class-info"><strong>Boxing</strong><span>Today · 6:00 PM</span></div>
                <p className="home-booking"><Check size={16} aria-hidden="true" /> You’re booked in</p>
                <span className="home-phone-caption">Example member view</span>
              </TiltCard>
              <div><Heading eyebrow="Beyond the front desk" title="Your gym goes with them." body="Give members a place to book a class, manage their plan, and stay connected to your gym. All from their phone." /><Link href="/mobile" className="home-link">Explore the mobile app <ArrowRight size={16} aria-hidden="true" /></Link><div className="home-mobile-notes"><p><strong>A place in the next class.</strong> Booking and waitlists in one place.</p><p><strong>A plan that moves with them.</strong> Members can pause or change their plan.</p></div></div>
            </div>
          </section>

          {/* Roles + security */}
          <section className="home-section">
            <div className="home-wrap home-split">
              <div>
                <Heading eyebrow="Everyone on it" title="Each person sees what their job needs" body="Refunds, payroll and plan edits stay on the web portal." />
                <RoleTabs roles={ROLES} />
              </div>
              <div>
                <Heading eyebrow="Safe by default" title="Built to protect members and money" />
                <ul className="home-checks">
                  {SECURITY.map((line) => (
                    <li key={line} data-reveal>
                      <Check size={16} aria-hidden="true" />
                      {line}
                    </li>
                  ))}
                </ul>
                <Link href="/security" className="home-link">How security works <ArrowRight size={14} aria-hidden="true" /></Link>
              </div>
            </div>
          </section>

          {/* Pricing + questions */}
          <section className="home-section">
            <div className="home-wrap home-split">
              <div className="home-card home-card-flat" data-reveal>
                <p className="home-eyebrow">Pricing</p>
                <h2 className="home-h3">Plans by member count</h2>
                <PlanPicker />
              </div>
              <div data-reveal>
                <p className="home-eyebrow">Questions</p>
                <h2 className="home-h3">Common questions</h2>
                <div className="home-faq">
                  {QUESTIONS.map(({ q, a }) => (
                    <details key={q}>
                      <summary>{q}<Plus size={16} aria-hidden="true" /></summary>
                      <p>{a}</p>
                    </details>
                  ))}
                </div>
                <Link href="/faq" className="home-link">Read all questions <ArrowRight size={14} aria-hidden="true" /></Link>
              </div>
            </div>
          </section>

          <section className="home-section home-resources">
            <div className="home-wrap">
              <Heading eyebrow="Before you make your move" title="Good questions. Clear answers." />
              <div className="home-resource-grid">
                <Link href="/getting-started"><span>Getting started <ArrowRight aria-hidden="true" size={20} /></span><p>From your first plan to inviting your existing members.</p></Link>
                <Link href="/payments-guide"><span>Understand payments <ArrowRight aria-hidden="true" size={20} /></span><p>See how card payments, cash, and your subscription fit together.</p></Link>
                <Link href="/policies"><span>The details that matter <ArrowRight aria-hidden="true" size={20} /></span><p>Privacy, billing, acceptable use, and the terms of your account.</p></Link>
              </div>
            </div>
          </section>

          {/* Closing */}
          <section className="home-section home-closing">
            <div className="home-wrap home-closing-grid" data-reveal>
              <span className="home-closing-art" aria-hidden="true" />
              <h2>Set up your gym today</h2>
              <div>
                <p className="home-lede">From ${TIERS[0].price} a month, on the web, iOS and Android. Your first plan can be live the same day.</p>
                <div className="home-actions">
                  {primary}
                  <Link href="/contact" className={button}>Talk to us</Link>
                </div>
              </div>
            </div>
          </section>

        </ScrollStory>
      </div>
    </PublicShell>
  );
}
