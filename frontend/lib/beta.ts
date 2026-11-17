/* Features that are built but not published yet. They show in the sidebar and
   in Settings › Beta tools as disabled entries, and their routes render the
   beta notice instead of the page, so nobody lands on a half-finished tool. */

export type BetaFeature = {
  href: string;
  label: string;
  description: string;
};

export const BETA_FEATURES: BetaFeature[] = [
  { href: "/app/inbox", label: "Inbox", description: "One inbox for email, SMS, WhatsApp and social messages" },
  { href: "/app/onboarding", label: "Onboarding", description: "Guided first-30-days journeys for new members" },
  { href: "/app/retention", label: "Member retention", description: "At-risk alerts, win-back cases and NPS follow-ups" },
  { href: "/app/campaigns", label: "Campaigns", description: "Email and SMS campaigns to member segments" },
];

/** Communications settings that depend on the unpublished inbox and campaigns. */
export const BETA_SETTINGS: { id: string; label: string; description: string }[] = [
  { id: "channels", label: "Inbox channels", description: "Connect email, SMS, WhatsApp and social providers" },
  { id: "channel_webhooks", label: "Webhooks", description: "Incoming message URLs for connected channels" },
  { id: "lead_integrations", label: "Lead integrations", description: "Lead forms and ad provider connections" },
  { id: "followups", label: "Follow-ups", description: "Automated lead follow-up templates" },
];

export const BETA_HREFS = new Set(BETA_FEATURES.map((f) => f.href));

export function betaFeatureFor(pathname: string): BetaFeature | undefined {
  return BETA_FEATURES.find((f) => pathname === f.href || pathname.startsWith(`${f.href}/`));
}
