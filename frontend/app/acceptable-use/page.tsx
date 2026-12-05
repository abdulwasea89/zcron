import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { LegalPage } from "@/components/public/PublicShell";
import { BRAND, LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = {
  title: `Acceptable use — ${BRAND}`,
  description: "Account responsibilities and acceptable use of the platform, explained from our terms of service.",
};

export default function AcceptableUsePage() {
  return <LegalPage title="Acceptable use" updated={LEGAL_UPDATED} intro={<p>This page brings together the account and acceptable-use requirements in our <Link href="/terms">terms of service</Link>. The terms remain the governing agreement.</p>}>
    <h2>Keep accounts secure</h2>
    <p>Provide accurate account information, verify your email, and keep passwords and sign-in codes secure. Gym owners decide who can access their workspace and which role each person has. Tell us promptly if you believe someone has accessed your account without permission.</p>
    <h2>Respect people and their information</h2>
    <p>Do not use {BRAND} to break the law, infringe another person’s rights, or send spam. Have a lawful basis for collecting member and staff information, provide the notices required for your business, and obtain consent before sending marketing messages.</p>
    <h2>Respect the service</h2>
    <ul>
      <li>Do not upload malicious code or attempt to access another gym’s data.</li>
      <li>Do not probe, overload, or disrupt the platform, or bypass security or usage limits.</li>
      <li>Do not resell or provide the service to others without our written agreement.</li>
    </ul>
    <h2>Review business records</h2>
    <p>Review payroll, tax, and financial figures before relying on them. Calculations depend on the information you enter. Waivers and health forms you create are your own documents; {BRAND} does not certify their legal validity or medical clearance.</p>
    <h2>Account restrictions</h2>
    <p>As described in the terms, accounts that breach the agreement or put other users at risk may be suspended or closed. Where reasonable, notice is provided first.</p>
    <h2>Report a concern</h2>
    <p>If you suspect misuse or an account compromise, <Link href="/contact">contact us</Link>. See our <Link href="/security">security page</Link> for information about account protections.</p>
  </LegalPage>;
}
