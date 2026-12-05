import type { Metadata } from "next";
import Link from "@/components/SiteLink";
import { ArrowRight } from "lucide-react";
import { BlogShell } from "@/components/blog/BlogShell";
import { PostGrid } from "@/components/blog/PostList";
import { JsonLd } from "@/components/JsonLd";
import { TOPICS, caseStudies, formatDate, guides, postPath } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Gym management guides and articles | ${BRAND}` },
  description: "Practical guides for independent gym owners: member retention, cash and card payments, trainer payroll, class waitlists and moving off spreadsheets.",
  alternates: { canonical: "/blog" },
};

export default function BlogIndex() {
  const [featured, ...rest] = guides;
  return (
    <BlogShell>
      <JsonLd data={{ "@context": "https://schema.org", "@type": "CollectionPage", name: "Gym management guides", url: `${SITE_URL}/blog` }} />

      <header className="blog-hero">
        <h1>Practical guides for gym owners on keeping members, taking payments, paying staff and filling classes.</h1>
      </header>

      <section className="blog-topics" aria-label="Topics">
        {TOPICS.map((t) => {
          const posts = guides.filter((g) => g.category === t.name);
          return (
            <Link key={t.name} href={posts[0] ? postPath(posts[0]) : "/blog"} className="blog-topic">
              <h2>{t.name}</h2>
              <span>{posts.length} {posts.length === 1 ? "guide" : "guides"}</span>
              <p>{t.note}</p>
            </Link>
          );
        })}
      </section>

      <section className="blog-feature" aria-label="Latest guide">
        <Link href={postPath(featured)} className="blog-feature-card">
          <div className="blog-feature-text">
            <p><span>{featured.category}</span> {formatDate(featured.date)}</p>
            <h2>{featured.title}</h2>
            <span className="blog-feature-meta">Read the guide · {featured.readMinutes} min <ArrowRight size={16} aria-hidden="true" /></span>
          </div>
          <div className="blog-feature-art" aria-hidden="true" />
        </Link>
      </section>

      <section className="blog-rows" aria-labelledby="all-guides">
        <h2 id="all-guides">All guides</h2>
        <ul>
          {[featured, ...rest].map((p) => (
            <li key={p.slug}>
              <Link href={postPath(p)}>
                <time dateTime={p.date}>{formatDate(p.date)}</time>
                <span className="blog-row-cat">{p.category}</span>
                <span className="blog-row-title">{p.title}</span>
                <span className="blog-row-time">{p.readMinutes} min</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>

      <section className="blog-list" aria-labelledby="studies">
        <div className="blog-list-head"><h2 id="studies">Case studies</h2><p>Worked examples with the arithmetic shown. <Link href="/case-studies">See all</Link></p></div>
        <PostGrid posts={caseStudies} />
      </section>
    </BlogShell>
  );
}
