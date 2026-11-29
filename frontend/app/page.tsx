import type { Metadata } from "next";
import { Geist } from "next/font/google";
import Link from "@/components/SiteLink";
import type { ReactNode } from "react";
import { ArrowRight, Check, ChevronDown } from "lucide-react";
import { FrontDesk } from "@/components/home/FrontDesk";
import { PlanPicker } from "@/components/home/PlanPicker";
import { RoleTabs } from "@/components/home/RoleTabs";
import { ScrollStory } from "@/components/home/ScrollStory";
import { SmoothScroll } from "@/components/home/SmoothScroll";
import { PublicShell } from "@/components/public/PublicShell";
import { isAuthenticated } from "@/lib/session";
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
      <SmoothScroll />
      <div className={`home ${display.variable}`}>
        <ScrollStory>
          {/* Hero */}
          <section className="home-hero">
            <div className="home-wrap">
              <div className="home-hero-text">
                <h1 data-hero-title>Memberships, cash and payroll for independent gyms</h1>
                <div>
                  <p className="home-lede home-hero-lede">
                    Check members in, take card and cash payments and pay your staff from one place. Card payments go
                    straight to your own Stripe account.
                  </p>
                  <div className="home-actions">
                    {primary}
                    <Link href="/pricing" className={button}>See pricing</Link>
                  </div>
                  {!signedIn && (
                    <p className="home-small">
                      Joining a gym? <Link href="/join">Use a gym code</Link> or <Link href="/redeem">accept a staff invite</Link>
                    </p>
                  )}
                </div>
              </div>
              <FrontDesk />
            </div>
          </section>

          {/* A day at the desk */}
          <section id="features" className="home-section scroll-mt-36">
            <div className="home-wrap home-day">
              <div className="home-day-head">
                <Heading
                  eyebrow="A day at the desk"
                  title="From the first check-in to the last cash count"
                  body="What a day looks like when the front desk and the back office share one system."
                />
              </div>
              <ol className="home-timeline">
                {DAY.map((d) => (
                  <li key={d.time} data-reveal>
                    <span className="home-mono home-time">{d.time}</span>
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
                eyebrow="Follow the money"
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
            <div className="home-wrap home-split">
              <Heading
                eyebrow="Get set up"
                title="Four steps to your first member"
                body="The setup checklist in your workspace walks you through each one. Member signup opens once a plan is live."
              />
              <div className="home-checklist" data-reveal>
                <div className="home-checklist-head">
                  <span className="font-medium">Setup checklist</span>
                  <span className="home-mono">2 of 4 done</span>
                </div>
                <div className="home-meter" aria-hidden="true"><span style={{ width: "50%" }} /></div>
                <ol>
                  {STEPS.map((step, i) => (
                    <li key={step.title} className={i < 2 ? "is-done" : ""}>
                      <span className="home-check" aria-hidden="true">{i < 2 && <Check size={12} strokeWidth={2.5} />}</span>
                      <div>
                        <h3>{step.title}<span className="sr-only">{i < 2 ? " (done)" : ""}</span></h3>
                        <p>{step.body}</p>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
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
                <h2 className="home-h3">Plans by member count</h2>
                <PlanPicker />
                <Link href="/pricing" className="home-link">Compare all plans <ArrowRight size={14} aria-hidden="true" /></Link>
              </div>
              <div data-reveal>
                <h2 className="home-h3">Questions</h2>
                <div className="home-faq">
                  {QUESTIONS.map(({ q, a }) => (
                    <details key={q}>
                      <summary>{q}<ChevronDown size={16} aria-hidden="true" /></summary>
                      <p>{a}</p>
                    </details>
                  ))}
                </div>
                <Link href="/faq" className="home-link">Read all questions <ArrowRight size={14} aria-hidden="true" /></Link>
              </div>
            </div>
          </section>

          {/* Closing */}
          <section className="home-section home-closing">
            <div className="home-wrap home-closing-grid" data-reveal>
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
