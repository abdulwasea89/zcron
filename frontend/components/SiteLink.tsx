import Link from "next/link";
import type { ComponentProps } from "react";
import { addressFor } from "@/lib/hosts";

/** `next/link` for pages that cross between the website and the app address. */
export default function SiteLink({ href, ...props }: ComponentProps<typeof Link>) {
  const target = typeof href === "string"
    ? addressFor(href, process.env.NEXT_PUBLIC_SITE_URL, process.env.NEXT_PUBLIC_APP_URL)
    : href;
  return <Link href={target} {...props} />;
}
