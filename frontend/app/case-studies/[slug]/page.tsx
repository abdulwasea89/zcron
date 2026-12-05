import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { BlogShell } from "@/components/blog/BlogShell";
import { PostView } from "@/components/blog/PostView";
import { findPost, caseStudies, postPath } from "@/lib/blog";

type Props = { params: Promise<{ slug: string }> };

export const dynamicParams = false;
export const generateStaticParams = () => caseStudies.map((p) => ({ slug: p.slug }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const post = findPost((await params).slug, "case-study");
  if (!post) return {};
  return {
    title: { absolute: post.title },
    description: post.description,
    alternates: { canonical: postPath(post) },
    openGraph: { type: "article", title: post.title, description: post.description, publishedTime: post.date },
  };
}

export default async function CaseStudy({ params }: Props) {
  const post = findPost((await params).slug, "case-study");
  if (!post) notFound();
  return <BlogShell><PostView post={post} /></BlogShell>;
}
