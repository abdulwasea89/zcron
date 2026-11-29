import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { LegalPage } from "@/components/public/PublicShell";
import { BRAND, LEGAL_ENTITY, LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = {
  title: `Privacy policy — ${BRAND}`,
  description: `How ${BRAND} collects, uses, and protects personal information for gyms and their members.`,
};

export default function PrivacyPage() {
  return (
    <LegalPage
      title="Privacy policy"
      updated={LEGAL_UPDATED}
      intro={
        <p>
          This policy explains what personal information {BRAND} handles, why, and the choices you have. {BRAND} is
          provided by {LEGAL_ENTITY} (“we”, “us”).
        </p>
      }
    >
      <h2>Who is responsible for your information</h2>
      <p>
        <strong>Gym owners and staff.</strong> When you create a {BRAND} account to run a gym, we decide how your
        account information is used and are responsible for it.
      </p>
      <p>
        <strong>Gym members.</strong> When you join a gym that uses {BRAND}, that gym decides what information it
        collects about you and how it uses it. We process that information on the gym&apos;s behalf and only to provide
        the service. If you have a question about your membership data, contact your gym first. Each gym&apos;s data is
        kept separate from every other gym&apos;s.
      </p>

      <h2>Information we handle</h2>
      <ul>
        <li><strong>Account details:</strong> name, email address, and a securely hashed password. We never store your password in readable form.</li>
        <li><strong>Gym details:</strong> business name, address, country, time zone, currency, logo, and branding.</li>
        <li><strong>Member profile:</strong> name, phone number, photo, emergency contact, and any optional notes you choose to share with your gym, including health notes.</li>
        <li><strong>Membership and payment records:</strong> plans, amounts, dates, payment method type, refunds, and invoices. Card numbers are entered on Stripe and never reach our servers.</li>
        <li><strong>Activity:</strong> class bookings, check-ins, staff shifts, tasks, and payroll records.</li>
        <li><strong>Uploaded documents:</strong> payment receipt images and signed waiver or health forms.</li>
        <li><strong>Messages:</strong> conversations between a gym and its members or leads through the shared inbox.</li>
        <li><strong>Security and device data:</strong> IP address, device and browser type, active sessions, and an audit record of sensitive actions.</li>
      </ul>

      <h2>How we use it</h2>
      <ul>
        <li>To provide the service: accounts, memberships, payments, classes, staff tools, and notifications.</li>
        <li>To keep accounts secure: verifying email addresses, detecting abuse, and recording an audit trail.</li>
        <li>To bill gyms for their {BRAND} subscription.</li>
        <li>To provide support and tell you about changes to the service.</li>
        <li>To meet legal obligations, such as keeping financial records.</li>
      </ul>
      <p>We do not sell personal information and do not use member data for advertising.</p>
      <p>
        When you set a password, we check it against known data breaches using a method that sends only a short,
        partial fingerprint of the password, never the password itself.
      </p>

      <h2>Service providers</h2>
      <p>We share information only with providers that help us run {BRAND}, under agreements that limit their use of it:</p>
      <ul>
        <li><strong>Stripe</strong> for gym subscription billing and, through each gym&apos;s own Stripe account, member payments.</li>
        <li><strong>Hosting and storage providers</strong> that run our servers, databases, and file storage.</li>
        <li><strong>Email, SMS, and messaging providers</strong> that deliver verification codes, receipts, and messages a gym sends.</li>
        <li><strong>Error-monitoring tools</strong> that help us find and fix problems.</li>
      </ul>
      <p>We may also disclose information when required by law or to protect the safety of people or the service.</p>

      <h2>How long we keep it</h2>
      <p>
        We keep a gym&apos;s data while its workspace is active. After a gym cancels, we keep the data for up to 90 days
        so it can be restored, then delete it, except for records the law requires us to keep. A gym can delete or
        export individual member records at any time.
      </p>

      <h2>Your choices and rights</h2>
      <p>
        Depending on where you live, you may have the right to access, correct, export, or delete your personal
        information, or to object to some uses of it. Members can update most profile details in the app and can ask
        their gym for a copy of their data or for deletion. Gyms can record and complete these requests in {BRAND}. You
        can also <Link href="/contact">contact us</Link>.
      </p>

      <h2>Cookies and local storage</h2>
      <p>
        We use only the cookies needed to keep you signed in securely. These cookies are not readable by scripts in the
        page. We store your theme and similar display preferences in your browser. We do not use advertising cookies.
      </p>

      <h2>Security</h2>
      <p>
        We use encrypted connections, hashed passwords, optional two-factor sign-in, separate data for each gym, and
        audit logging of sensitive actions. No system is perfectly secure; if we learn of a breach affecting your
        information, we will notify you as the law requires.
      </p>

      <h2>Children</h2>
      <p>
        {BRAND} is not intended for children to use on their own. A gym that enrols minors is responsible for obtaining
        any consent from a parent or guardian that the law requires.
      </p>

      <h2>International transfers</h2>
      <p>
        Our providers may process information in countries other than yours. Where required, we rely on appropriate
        safeguards for these transfers.
      </p>

      <h2>Changes to this policy</h2>
      <p>
        We will post any change on this page and update the date above. If a change is significant, we will notify gym
        owners by email before it takes effect.
      </p>

      <h2>Contact</h2>
      <p>
        For privacy questions or requests, see our <Link href="/contact">contact page</Link>.
      </p>
    </LegalPage>
  );
}
