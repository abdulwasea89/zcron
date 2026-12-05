import { HoverEffect } from "@/components/ui/card-hover-effect";
import { formatDate, postPath, type Post } from "@/lib/blog";

export function PostGrid({ posts }: { posts: Post[] }) {
  return (
    <HoverEffect
      items={posts.map((p) => ({
        title: p.title,
        description: p.description,
        link: postPath(p),
        tag: p.category,
        meta: `${formatDate(p.date)} · ${p.readMinutes} min`,
      }))}
    />
  );
}
