import type { Metadata } from "next";
import { BlogShell } from "@/components/blog/BlogShell";
import { PostGrid } from "@/components/blog/PostList";
import { TextGenerateEffect } from "@/components/ui/text-generate-effect";
import { caseStudies } from "@/lib/blog";
import { BRAND } from "@/lib/site";

export const metadata: Metadata = {
  title: { absolute: `Gym case studies and worked examples | ${BRAND}` },
  description: "Worked examples of how independent gyms close cash gaps, run two locations and go live in a day, with the arithmetic shown.",
  alternates: { canonical: "/case-studies" },
};

export default function CaseStudies() {
  return (
    <BlogShell>
      <header className="blog-hero">
        <p className="blog-tag">Case studies</p>
        <h1>See the method, with the numbers on the table.</h1>
        <TextGenerateEffect className="blog-lede" words="Each case study is a worked example with an invented gym and illustrative figures, so you can follow the arithmetic and use your own." />
            </header>
      <section className="blog-list" aria-label="All case studies">
        <PostGrid posts={caseStudies} />
      </section>
    </BlogShell>
  );
}
