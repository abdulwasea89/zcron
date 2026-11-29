import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { PublicShell } from "@/components/public/PublicShell";
import { BRAND, SUPPORT_EMAIL } from "@/lib/site";

export const metadata: Metadata = {
  title: `Contact — ${BRAND}`,
  description: `Get help with ${BRAND}, ask about Enterprise pricing, or report a security issue.`,
};

function Mail({ subject }: { subject: string }) {
  if (!SUPPORT_EMAIL) {
    return <span className="text-sm text-muted-foreground">Support email is not configured yet.</span>;
  }
  return (
    <a
      href={`mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(subject)}`}
      className="text-sm font-medium underline-offset-4 hover:underline"
    >
      {SUPPORT_EMAIL}
    </a>
  );
}

const TOPICS = [
  {
    title: "Gym owners and staff",
    body: "Questions about your workspace, billing, or setting up Stripe.",
    subject: `${BRAND} support`,
  },
  {
    title: "Enterprise and sales",
    body: "Larger gyms that need unlimited members, required two-factor sign-in, or a service-level agreement.",
    subject: `${BRAND} Enterprise enquiry`,
  },
  {
    title: "Privacy requests",
    body: "Requests about personal information we hold as the account provider. Members should contact their gym first.",
    subject: `${BRAND} privacy request`,
  },
  {
    title: "Security reports",
    body: "If you think you have found a vulnerability, email us with the details. Please do not access other people's data.",
    subject: `${BRAND} security report`,
  },
];

export default function ContactPage() {
  return (
    <PublicShell>
      <section className="mx-auto max-w-[1240px] px-5 py-16 lg:px-10 lg:py-24">
        <h1 className="font-display text-[clamp(2.5rem,6vw,4.5rem)] leading-[0.98] tracking-tight">Contact us</h1>
        <p className="mt-5 max-w-[56ch] text-lg leading-8 text-muted-foreground">
          Email us and we will reply to the address you write from.
        </p>

        <div className="mt-12 rounded-lg border border-border bg-secondary/50 p-5">
          <h2 className="text-sm font-semibold">Are you a gym member?</h2>
          <p className="mt-1 text-sm leading-6 text-muted-foreground">
            Your gym manages your membership, payments, and refunds. Contact your gym directly; you can find its details
            in the app. See our <Link href="/refund-policy" className="underline underline-offset-4">refund policy</Link>{" "}
            for how member payments work.
          </p>
        </div>

        <dl className="mt-10 divide-y divide-border border-y border-border">
          {TOPICS.map((t) => (
            <div key={t.title} className="grid gap-2 py-6 sm:grid-cols-[14rem_1fr_auto] sm:items-start sm:gap-6">
              <dt className="text-sm font-semibold">{t.title}</dt>
              <dd className="text-sm leading-6 text-muted-foreground">{t.body}</dd>
              <dd>
                <Mail subject={t.subject} />
              </dd>
            </div>
          ))}
        </dl>
      </section>
    </PublicShell>
  );
}
