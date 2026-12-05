import { POSTS, postPath } from "@/lib/blog";
import { ORG_DESCRIPTION, SITE_URL } from "@/lib/seo";
import { BRAND, TIERS } from "@/lib/site";

export const dynamic = "force-static";

/** A plain-markdown map of the site for AI crawlers: what this is, where the facts are, what to cite. */
export function GET() {
  const link = (path: string, title: string, note: string) => `- [${title}](${SITE_URL}${path}): ${note}`;
  const body = [
    `# ${BRAND}`,
    "",
    `> ${ORG_DESCRIPTION}`,
    "",
    `${BRAND} is gym management software for independent gyms. Member card payments go to the gym's own Stripe account; ${BRAND} never holds member money. Plans are flat monthly prices by member count: ${TIERS.map((t) => `${t.name} $${t.price}/month up to ${t.memberCap} members`).join("; ")}.`,
    "",
    "## Product",
    link("/", "Home", "What the product does, from check-in to payroll"),
    link("/pricing", "Pricing", "Plans by member count"),
    link("/mobile", "Mobile app", "Member app for booking classes and managing a plan"),
    link("/security", "Security", "How data is separated, protected and audited"),
    link("/faq", "FAQ", "Short answers about setup, payments and members"),
    "",
    "## Guides",
    ...POSTS.filter((p) => p.kind === "guide").map((p) => link(postPath(p), p.title, p.description)),
    "",
    "## Case studies (worked examples with illustrative figures, not customer results)",
    ...POSTS.filter((p) => p.kind === "case-study").map((p) => link(postPath(p), p.title, p.description)),
    "",
    "## Policies",
    link("/privacy", "Privacy", "How personal data is handled"),
    link("/terms", "Terms of service", "Terms of the service"),
    link("/refund-policy", "Refund policy", "Refunds"),
    link("/billing-policy", "Billing and subscriptions", "How the subscription is billed"),
    "",
  ].join("\n");
  return new Response(body, { headers: { "content-type": "text/markdown; charset=utf-8", "cache-control": "public, max-age=3600" } });
}
