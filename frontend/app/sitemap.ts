import type { MetadataRoute } from "next";
import { POSTS, postPath } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";

const PAGES = ["/", "/pricing", "/about", "/mobile", "/faq", "/contact", "/security", "/getting-started", "/payments-guide", "/blog", "/case-studies", "/policies", "/privacy", "/terms", "/refund-policy", "/billing-policy", "/acceptable-use"];

export default function sitemap(): MetadataRoute.Sitemap {
  return [
    ...PAGES.map((path) => ({ url: `${SITE_URL}${path === "/" ? "" : path}`, changeFrequency: "monthly" as const, priority: path === "/" ? 1 : 0.7 })),
    ...POSTS.map((p) => ({ url: `${SITE_URL}${postPath(p)}`, lastModified: p.date, changeFrequency: "monthly" as const, priority: 0.8 })),
  ];
}
