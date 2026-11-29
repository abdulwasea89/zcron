import Link from "@/components/SiteLink";
import { ArrowRight } from "lucide-react";
import { PublicShell } from "@/components/public/PublicShell";

type GuidePageProps = {
  title: string;
  intro: string;
  sections: { heading: string; body: string }[];
  links: { href: string; label: string }[];
};

export function GuidePage({ title, intro, sections, links }: GuidePageProps) {
  return (
    <PublicShell>
      <article className="mx-auto max-w-4xl px-5 py-12 sm:px-8 sm:py-16">
        <header className="max-w-[66ch]">
          <h1 className="text-[clamp(2.25rem,5.5vw,4rem)] font-semibold leading-tight tracking-[-0.04em]">{title}</h1>
          <p className="mt-4 text-lg leading-7 text-muted-foreground">{intro}</p>
        </header>
        <div className="mt-8 divide-y divide-border border-y border-border">
          {sections.map(({ heading, body }) => (
            <section key={heading} className="grid gap-2 py-5 sm:grid-cols-[minmax(0,1fr)_minmax(0,1.75fr)] sm:gap-6 sm:py-6">
              <h2 className="text-lg font-semibold leading-snug">{heading}</h2>
              <p className="text-[15px] leading-7 text-muted-foreground">{body}</p>
            </section>
          ))}
        </div>
        <nav aria-label="Next steps" className="mt-6 flex flex-wrap gap-x-6 gap-y-1">
          {links.map(({ href, label }) => (
            <Link key={href} href={href} className="inline-flex min-h-11 items-center gap-2 text-[15px] font-semibold text-brand hover:underline">
              {label}<ArrowRight size={16} aria-hidden="true" className="shrink-0" />
            </Link>
          ))}
        </nav>
      </article>
    </PublicShell>
  );
}
