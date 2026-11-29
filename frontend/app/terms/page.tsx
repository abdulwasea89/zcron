import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { LegalPage } from "@/components/public/PublicShell";
import { BRAND, LEGAL_ENTITY, LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = {
  title: `Terms of service — ${BRAND}`,
  description: `The terms that apply when a gym, its staff, or its members use ${BRAND}.`,
};

export default function TermsPage() {
  return (
    <LegalPage
      title="Terms of service"
      updated={LEGAL_UPDATED}
      intro={
        <p>
          These terms apply when you use {BRAND}, provided by {LEGAL_ENTITY} (“we”, “us”). By creating an account or
          using the service, you agree to them. If you use {BRAND} on behalf of a business, you confirm that you can
          accept these terms for it.
        </p>
      }
    >
      <h2>1. The service</h2>
      <p>
        {BRAND} is software that helps gyms manage memberships, payments, classes, staff, and payroll through a web
        portal and a mobile app. Gyms (“customers”) subscribe to {BRAND}. Their members and staff use it through the
        customer&apos;s workspace.
      </p>

      <h2>2. Accounts</h2>
      <ul>
        <li>You must give accurate information and verify your email address.</li>
        <li>You are responsible for keeping your password and sign-in codes secure and for activity in your account.</li>
        <li>Gym owners decide who has access to their workspace and with what role, and can end any session.</li>
        <li>Tell us promptly if you believe your account has been used without permission.</li>
      </ul>

      <h2>3. Subscriptions and billing</h2>
      <ul>
        <li>Subscriptions are billed monthly in advance and renew automatically until cancelled. Prices are shown on our <Link href="/pricing">pricing page</Link>, plus any applicable tax.</li>
        <li>Each plan has a member limit. Upgrades take effect immediately and are prorated. Downgrades take effect at the next billing period.</li>
        <li>If a payment fails, we notify you and retry. If the balance is still unpaid after the grace period, the workspace becomes read-only. If it remains unpaid for 30 days, access may be suspended for the gym and its members.</li>
        <li>You can cancel at any time. Cancellation takes effect at the end of the paid period. Refunds are described in our <Link href="/refund-policy">refund policy</Link>.</li>
        <li>We may change prices with at least 30 days&apos; notice. A change applies from your next billing period after the notice ends.</li>
      </ul>

      <h2>4. Member payments</h2>
      <p>
        Members pay their gym, not us. Card payments are processed by Stripe into the gym&apos;s own Stripe account under
        the gym&apos;s agreement with Stripe. The gym is the seller to its members and is responsible for its prices,
        membership terms, refunds, disputes, taxes, and receipts. We do not hold or transfer member funds.
      </p>

      <h2>5. Customer responsibilities</h2>
      <ul>
        <li>Comply with the laws that apply to your business, including consumer, privacy, tax, employment, and marketing laws.</li>
        <li>Have a lawful basis to collect your members&apos; and staff&apos;s information, and give them any notices the law requires.</li>
        <li>Obtain consent before sending marketing messages. {BRAND} records consent but does not decide whether it is valid.</li>
        <li>Review payroll, tax, and financial figures before relying on them. {BRAND} calculates from the information you enter and is not tax, legal, or accounting advice.</li>
        <li>Waiver and health forms you create in {BRAND} are your own documents. We do not certify their legal validity or any medical clearance.</li>
      </ul>

      <h2>6. Acceptable use</h2>
      <p>You may not use {BRAND} to:</p>
      <ul>
        <li>break the law, infringe others&apos; rights, or send spam;</li>
        <li>upload malicious code or attempt to access another gym&apos;s data;</li>
        <li>probe, overload, or disrupt the service, or bypass its security or usage limits;</li>
        <li>resell or provide the service to others without our written agreement.</li>
      </ul>

      <h2>7. Your data</h2>
      <p>
        Customers own the data they put into {BRAND}. We use it only to provide and improve the service, as described
        in our <Link href="/privacy">privacy policy</Link>. You can export your data while your subscription is active and
        for the retention period after cancellation.
      </p>

      <h2>8. Availability and changes</h2>
      <p>
        We work to keep {BRAND} available and secure but do not guarantee uninterrupted service, except as agreed in an
        Enterprise agreement. We may change or improve features. If we remove a feature that is material to paying
        customers, we will give reasonable notice.
      </p>

      <h2>9. Suspension and termination</h2>
      <p>
        We may suspend or close an account that breaches these terms, puts other users at risk, or remains unpaid. Where
        reasonable, we will give notice first. You may stop using the service and cancel at any time.
      </p>

      <h2>10. Disclaimers</h2>
      <p>
        Except as stated in these terms, the service is provided “as is” and “as available”. To the extent the law
        allows, we disclaim implied warranties such as merchantability and fitness for a particular purpose.
      </p>

      <h2>11. Limitation of liability</h2>
      <p>
        To the extent the law allows, we are not liable for indirect or consequential losses, or for lost profits,
        revenue, or data. Our total liability for any claim is limited to the fees you paid us in the 12 months before
        the claim. Nothing in these terms limits liability that cannot be limited by law.
      </p>

      <h2>12. Changes to these terms</h2>
      <p>
        We will post changes on this page and update the date above. For significant changes, we will notify gym owners
        by email at least 30 days in advance. Continuing to use the service after a change takes effect means you
        accept it.
      </p>

      <h2>13. Contact</h2>
      <p>
        Questions about these terms? See our <Link href="/contact">contact page</Link>.
      </p>
    </LegalPage>
  );
}
