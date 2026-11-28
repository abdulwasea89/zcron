import type { Metadata } from "next";
import { GuidePage } from "@/components/public/GuidePage";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `Gym payments guide | ${BRAND}`,
  description: "See how card payments, offline payments, receipts, and software billing work.",
};

export default function PaymentsGuidePage() {
  return (
    <GuidePage
      title="How gym payments work"
      intro="Your gym sets its membership prices. Your software subscription is billed separately from what your members pay."
      sections={[
        { heading: "Member card payments", body: "Connect the Stripe account your gym uses to receive member payments. Stripe processes the card payment. Check your Stripe dashboard for payout timing and processing fees." },
        { heading: "Cash and bank transfers", body: "Staff with permission can record offline payments against the member’s account. At the end of the day, compare the cash you counted with the payments recorded at the front desk." },
        { heading: "Payment proof", body: "When members submit a receipt, review the amount and the member’s account before you approve it. Duplicate checks can help your team spot a receipt it has already seen." },
        { heading: "Refunds", body: "For a membership payment, the member contacts their gym. For questions about your software subscription, use the refund policy or contact support." },
      ]}
      links={[
        { href: "/pricing", label: "View software pricing" },
        { href: "/refund-policy", label: "Read the refund policy" },
      ]}
    />
  );
}
