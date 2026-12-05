import Link from "@/components/SiteLink";
import { ArrowLeft, ArrowRight } from "lucide-react";
import { JsonLd } from "@/components/JsonLd";
import { Chart } from "@/components/blog/Chart";
import { PostGrid } from "@/components/blog/PostList";
import { AUTHOR, POSTS, formatDate, postPath, type Post } from "@/lib/blog";
import { SITE_URL } from "@/lib/seo";
import { BRAND } from "@/lib/site";

export function PostView({ post }: { post: Post }) {
  const url = `${SITE_URL}${postPath(post)}`;
  const section = post.kind === "case-study" ? { name: "Case studies", path: "/case-studies" } : { name: "Guides", path: "/blog" };
  const related = post.related.map((s) => POSTS.find((p) => p.slug === s)).filter((p): p is Post => Boolean(p));

  const ld = [
    {
      "@context": "https://schema.org",
      "@type": "Article",
      headline: post.title,
      description: post.description,
      datePublished: post.date,
      dateModified: post.date,
      mainEntityOfPage: url,
      author: { "@type": "Organization", name: BRAND, url: SITE_URL },
      publisher: { "@type": "Organization", name: BRAND, url: SITE_URL },
    },
    {
      "@context": "https://schema.org",
      "@type": "FAQPage",
      mainEntity: post.faq.map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
    },
    {
      "@context": "https://schema.org",
      "@type": "BreadcrumbList",
      itemListElement: [
        { "@type": "ListItem", position: 1, name: "Home", item: SITE_URL },
        { "@type": "ListItem", position: 2, name: section.name, item: `${SITE_URL}${section.path}` },
        { "@type": "ListItem", position: 3, name: post.title, item: url },
      ],
    },
  ];

  return (
    <>
    <article className="blog-post">
      <JsonLd data={ld} />
      <header className="blog-post-head">
        <Link href={section.path} className="blog-back"><ArrowLeft size={15} aria-hidden="true" /> {section.name}</Link>
        <h1>{post.title}</h1>
        <p className="blog-sub">{post.description}</p>
        <p className="blog-meta">{AUTHOR} · <time dateTime={post.date}>{formatDate(post.date)}</time> · {post.readMinutes} min read</p>
      </header>

      <div className="blog-prose">
        <div className="blog-answer">
          <p className="blog-tag">In short</p>
          <p>{post.answer}</p>
        </div>

        <nav className="blog-toc" aria-label="In this article">
          <p>In this article</p>
          <ol>
            {post.sections.map((s) => <li key={s.id}><a href={`#${s.id}`}>{s.heading}</a></li>)}
            <li><a href="#faq">Common questions</a></li>
          </ol>
        </nav>

        {post.sections.map((s) => (
            <section key={s.id} id={s.id}>
              <h2>{s.heading}</h2>
              {s.body.map((para, i) => <p key={i}>{para}</p>)}
              {s.list && <ul>{s.list.map((li) => <li key={li}>{li}</li>)}</ul>}
              {s.charts?.map((c) => <Chart key={c.title} spec={c} />)}
              {s.table && (
                <div className="blog-table" role="region" aria-label={s.heading} tabIndex={0}>
                  <table>
                    <thead><tr>{s.table.head.map((h) => <th key={h} scope="col">{h}</th>)}</tr></thead>
                    <tbody>{s.table.rows.map((r) => <tr key={r.join("|")}>{r.map((c, i) => <td key={i}>{c}</td>)}</tr>)}</tbody>
                  </table>
                </div>
              )}
              {s.callout && <p className="blog-callout">{s.callout}</p>}
            </section>
          ))}

          <section id="faq">
            <h2>Common questions</h2>
            {post.faq.map((f) => (
              <div key={f.q} className="blog-faq">
                <h3>{f.q}</h3>
                <p>{f.a}</p>
              </div>
            ))}
          </section>

          <aside className="blog-cta">
            <h2>Run your gym from one workspace</h2>
            <p>Memberships, payments, classes, staff and payroll, with member payments going straight to your own Stripe account.</p>
            <Link href="/register" className="home-button home-button-primary">Register your gym <ArrowRight size={16} aria-hidden="true" /></Link>
        </aside>
      </div>
    </article>
    {related.length > 0 && (
      <section className="blog-related" aria-label="Keep reading">
        <h2>Keep reading</h2>
        <PostGrid posts={related} />
      </section>
    )}
    </>
  );
}
