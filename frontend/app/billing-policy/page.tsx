import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { LegalPage } from "@/components/public/PublicShell";
import { BRAND, LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = {
  title: `Billing and subscriptions — ${BRAND}`,
  description: "How gym subscriptions renew, how plan changes work, and who handles member payments.",
};

export default function BillingPolicyPage() {
  return <LegalPage title="Billing and subscriptions" updated={LEGAL_UPDATED} intro={<p>A guide to the billing provisions in our <Link href="/terms">terms of service</Link> and <Link href="/refund-policy">refund policy</Link>. Those documents govern your subscription.</p>}>
    <h2>Your platform subscription</h2>
    <p>Gyms pay {BRAND} a monthly subscription in advance. It renews automatically until cancelled. Each plan has a member limit; current prices are on the <Link href="/pricing">pricing page</Link>, plus any applicable tax.</p>
    <h2>Changing your plan</h2>
    <p>Upgrades take effect immediately. You pay the prorated difference for the remainder of the current billing period. Downgrades begin at the next billing period.</p>
    <h2>Cancellation and refunds</h2>
    <p>Cancel from Billing in the web portal. Access remains available through the period you have paid for, and you can resume before it ends. Unused portions of a billing period are not refunded. If you were charged in error or twice, contact us within 30 days of the charge; the incorrect amount is refunded under our refund policy.</p>
    <h2>Failed payments</h2>
    <p>If a payment fails, we notify you and retry. After the grace period, an unpaid workspace becomes read-only. If it remains unpaid for 30 days, access may be suspended for the gym and its members.</p>
    <h2>Member payments belong to the gym</h2>
    <p>Members pay their gym through the gym’s own Stripe account or at the front desk. The gym sets its membership prices and cancellation terms, and decides member refunds. {BRAND} does not hold member payments and cannot issue refunds for them.</p>
    <h2>Price changes</h2>
    <p>Our terms provide for at least 30 days’ notice of subscription price changes. A change applies from your next billing period after the notice ends.</p>
    <h2>Need help with a charge?</h2>
    <p>For a platform subscription charge, <Link href="/contact">contact us</Link>. For a gym membership charge or refund, contact your gym.</p>
  </LegalPage>;
}
