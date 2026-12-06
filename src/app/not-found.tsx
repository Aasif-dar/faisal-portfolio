import { ArrowUpRight } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";

import { RollText } from "@/components/navigation/roll-text";
import { getSiteProfile } from "@/lib/data/site";

export const metadata: Metadata = {
  title: "Page not found",
  robots: { index: false },
};

export default async function NotFound() {
  const site = await getSiteProfile();
  return (
    <main className="page-container flex min-h-svh flex-col justify-between py-8">
      <div className="flex items-center justify-between">
        <Link href="/" className="inline-flex min-h-11 items-center">
          <span className="font-wide text-[1.1875rem] leading-none font-bold tracking-[-0.03em]">{site.name}</span>
        </Link>
        <p className="label text-graphite">Error 404</p>
      </div>

      <div>
        <h1 className="text-display-lg font-medium">
          This page is
          <br />
          <em className="font-serif font-normal tracking-[-0.02em]">still on the drawing board.</em>
        </h1>
        <p className="mt-8 max-w-md text-lead text-graphite">
          The page you’re looking for doesn’t exist, or hasn’t been designed yet.
        </p>
      </div>

      <nav aria-label="Recovery" className="flex flex-wrap gap-x-8 gap-y-3 border-t border-rule pt-5">
        <Link href="/" className="group inline-flex min-h-11 items-center gap-2 font-medium">
          <RollText>Back to home</RollText>
          <ArrowUpRight aria-hidden className="size-4 transition-transform duration-500 group-hover:rotate-45" />
        </Link>
        <Link href="/work" className="group inline-flex min-h-11 items-center gap-2 font-medium">
          <RollText>See all projects</RollText>
          <ArrowUpRight aria-hidden className="size-4 transition-transform duration-500 group-hover:rotate-45" />
        </Link>
      </nav>
    </main>
  );
}
