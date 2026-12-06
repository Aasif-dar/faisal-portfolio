"use client";

import { Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useState } from "react";

import type { MediaImage } from "@/types";

export type ReelItem = {
  slug: string;
  title: string;
  category: string;
  cover: MediaImage;
};

/**
 * A slow, endless band of covers from the archive under the hero. Each cover
 * is shown whole at its own ratio and links to its project. Pauses on hover
 * and from an explicit control (WCAG 2.2.2); static and scrollable for users
 * who prefer reduced motion. The duplicated half exists only for the
 * seamless loop and is hidden from assistive tech and the tab order.
 */
export function WorkReel({ items }: { items: ReelItem[] }) {
  const [paused, setPaused] = useState(false);
  const loop = [...items, ...items];

  return (
    <section aria-label="More work" className="border-y border-rule py-[clamp(1rem,2vw,1.5rem)]">
      <div className="page-container label mb-4 flex items-center justify-between text-graphite">
        <p>
          <span className="text-ink">(Index)</span> More work
        </p>
        <button
          type="button"
          onClick={() => setPaused((p) => !p)}
          aria-pressed={paused}
          className="-mr-3 inline-flex h-11 items-center gap-2 px-3 transition-colors hover:text-ink motion-reduce:hidden"
        >
          {paused ? <Play aria-hidden className="size-3.5" /> : <Pause aria-hidden className="size-3.5" />}
          {paused ? "Play reel" : "Pause reel"}
        </button>
      </div>

      <div className="group/reel flex overflow-hidden motion-reduce:overflow-x-auto">
        <ul
          className="animate-marquee flex w-max shrink-0 group-focus-within/reel:paused group-hover/reel:paused"
          style={{ animationPlayState: paused ? "paused" : undefined, "--marquee-duration": "110s" } as React.CSSProperties}
        >
          {loop.map((item, i) => {
            const clone = i >= items.length;
            return (
              <li key={`${item.slug}-${i}`} aria-hidden={clone || undefined} className="mr-(--gutter) shrink-0">
                <Link
                  href={`/work/${item.slug}`}
                  tabIndex={clone ? -1 : undefined}
                  data-cursor="View"
                  className="group block"
                >
                  <div
                    className="relative h-[clamp(11rem,20vw,20rem)] overflow-hidden"
                    style={{ aspectRatio: `${item.cover.width} / ${item.cover.height}`, backgroundColor: item.cover.tone }}
                  >
                    <Image
                      src={item.cover.src}
                      alt={clone ? "" : item.cover.alt}
                      fill
                      sizes="(min-width: 768px) 16vw, 36vw"
                      className="object-cover transition-transform duration-[1.2s] ease-out-expo group-hover:scale-[1.035]"
                    />
                  </div>
                  {/* w-0 + min-w-full: the caption takes the image's width instead of setting it. */}
                  <p className="label mt-2.5 w-0 min-w-full truncate">{item.title}</p>
                </Link>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
