import type { Metadata } from "next";
import { GuidePage } from "@/components/public/GuidePage";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `Mobile app | ${BRAND}`,
  description: "See which gym tasks owners, staff, and members can do on their phones.",
};

export default function MobilePage() {
  return (
    <GuidePage
      title="What you can do on mobile"
      intro="The app shows the gym you’re signed in to and the tools available to your role."
      sections={[
        { heading: "Owners and managers", body: "Check the dashboard, review member approvals and receipts, and keep up with tasks and gym status. Use the web portal for full configuration and financial administration." },
        { heading: "Front desk staff and trainers", body: "Front desk staff can scan check-ins, look up members, and log cash. Trainers can review their shifts and pay statements." },
        { heading: "Members", body: "Open your gym pass, book a class, see your payments, or submit a receipt. Your gym controls which membership changes are available." },
        { heading: "Switch between gyms", body: "Open the gym switcher and choose a gym you belong to. The tools you see can change when your role differs between gyms." },
      ]}
      links={[
        { href: "/login", label: "Sign in to the web portal" },
        { href: "/contact", label: "Ask about mobile access" },
      ]}
    />
  );
}
