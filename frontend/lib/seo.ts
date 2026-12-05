import { BRAND } from "@/lib/site";

/** Public address of the website, without a trailing slash. */
export const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000").replace(/\/$/, "");

export const ORG_DESCRIPTION =
  "Memberships, card and cash payments, classes, staff, and payroll for independent gyms. Members pay your gym directly through your own Stripe account.";

export const organizationLd = {
  "@context": "https://schema.org",
  "@type": "Organization",
  name: BRAND,
  url: SITE_URL,
  logo: `${SITE_URL}/icon.svg`,
  description: ORG_DESCRIPTION,
};

export const websiteLd = {
  "@context": "https://schema.org",
  "@type": "WebSite",
  name: BRAND,
  url: SITE_URL,
};
