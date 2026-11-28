import type { Metadata } from "next";
import { GuidePage } from "@/components/public/GuidePage";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: `Gym setup guide | ${BRAND}`,
  description: "Register your gym, set up card payments, publish plans, and invite members and staff.",
};

export default function GettingStartedPage() {
  return (
    <GuidePage
      title="Set up your gym"
      intro="Use the setup checklist in your workspace to get your gym ready for staff and members."
      sections={[
        { heading: "Create your owner account", body: "Register your gym, verify your email, and choose a software subscription. Sign in to open your gym workspace." },
        { heading: "Set up plans and payments", body: "Publish the plans people can join and set their prices. Connect your gym’s Stripe account before you start taking member card payments." },
        { heading: "Bring in your team and members", body: "Send staff invites and assign each person the role they need. Import existing members from a spreadsheet or share your gym code when open enrollment is enabled." },
        { heading: "Send members to gym signup", body: "Members use the gym code you share to find your gym. If you sent a member invitation by email, they use the invite code in that message." },
      ]}
      links={[
        { href: "/register", label: "Register your gym" },
        { href: "/pricing", label: "View pricing" },
      ]}
    />
  );
}
