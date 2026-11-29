import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { LegalPage } from "@/components/public/PublicShell";
import { BRAND, LEGAL_UPDATED } from "@/lib/site";

export const metadata: Metadata = {
  title: `Refund and cancellation policy — ${BRAND}`,
  description: `How cancellations and refunds work for ${BRAND} subscriptions and for payments members make to their gym.`,
};

export default function RefundPolicyPage() {
  return (
    <LegalPage
      title="Refund and cancellation policy"
      updated={LEGAL_UPDATED}
      intro={
        <p>
          This policy covers two kinds of payment: the subscription a gym pays {BRAND}, and the payments members make to
          their gym.
        </p>
      }
    >
      <h2>Gym subscriptions to {BRAND}</h2>
      <ul>
        <li><strong>Cancelling.</strong> Cancel at any time from Billing in the web portal. Your workspace stays fully available until the end of the period you have paid for, and you can resume before then.</li>
        <li><strong>Partial months.</strong> We do not refund the unused part of a billing period after cancellation.</li>
        <li><strong>Upgrades.</strong> When you move to a larger plan, you pay only the prorated difference for the rest of the current period.</li>
        <li><strong>Downgrades.</strong> A smaller plan starts at your next billing period, so there is nothing to refund.</li>
        <li><strong>Billing mistakes.</strong> If you were charged in error or charged twice, we refund the incorrect amount. Contact us within 30 days of the charge.</li>
      </ul>

      <h2>Payments members make to their gym</h2>
      <p>
        Membership fees, class packs, and other member purchases are paid to the gym through the gym&apos;s own Stripe
        account or at the front desk. <strong>The gym sets its own refund and cancellation terms and decides every
        refund.</strong> {BRAND} does not hold member payments and cannot issue refunds for them.
      </p>
      <ul>
        <li>To cancel or pause a membership, use the app or contact your gym.</li>
        <li>To ask for a refund, contact your gym. If the gym approves a card refund, it goes back to the original card; your bank may take several business days to show it.</li>
        <li>If you have a dispute with your gym that you cannot resolve, you can contact your card issuer.</li>
      </ul>

      <h2>Contact</h2>
      <p>
        For questions about your {BRAND} subscription, see our <Link href="/contact">contact page</Link>.
      </p>
    </LegalPage>
  );
}
