"use client";

import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Pause, Play } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";

import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";
import type { MediaImage } from "@/types";

export type ShowcaseItem = {
  slug: string;
  title: string;
  image: MediaImage;
};

const INTERVAL = 3800;
/** Wait for the intro (loader + headline) before the first change. */
const FIRST_DELAY = 4200;

/**
 * A small plate of real work beside the headline. Steps through featured
 * covers with a bottom-up wipe; pauses on hover/focus, from its own control
 * (WCAG 2.2.2), and never advances under reduced motion.
 */
export function HeroShowcase({ items, className }: { items: ShowcaseItem[]; className?: string }) {
  const reduceMotion = useReducedMotion();
  const [index, setIndex] = useState(0);
  const [paused, setPaused] = useState(false);
  const [holding, setHolding] = useState(false);
  const [started, setStarted] = useState(false);

  const running = started && !paused && !holding && !reduceMotion && items.length > 1;

  useEffect(() => {
    const id = window.setTimeout(() => setStarted(true), FIRST_DELAY);
    return () => window.clearTimeout(id);
  }, []);

  useEffect(() => {
    if (!running) return;
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") setIndex((i) => (i + 1) % items.length);
    }, INTERVAL);
    return () => window.clearInterval(id);
  }, [running, items.length]);

  const current = items[index];
  if (!current) return null;

  return (
    <figure
      className={cn("intro-fade", className)}
      style={{ "--i": 3 } as React.CSSProperties}
      onPointerEnter={() => setHolding(true)}
      onPointerLeave={() => setHolding(false)}
      onFocus={() => setHolding(true)}
      onBlur={() => setHolding(false)}
    >
      <figcaption className="label mb-2.5 flex items-center justify-between gap-3 text-graphite">
        <span className="flex min-w-0 items-baseline gap-2">
          <span className="tabular">
            {String(index + 1).padStart(2, "0")}/{String(items.length).padStart(2, "0")}
          </span>
          <span className="truncate text-ink">{current.title}</span>
        </span>
        {items.length > 1 && (
          <button
            type="button"
            onClick={() => setPaused((p) => !p)}
            aria-pressed={paused}
            className="-my-3 -mr-2 inline-flex h-10 shrink-0 items-center gap-1.5 px-2 transition-colors hover:text-ink motion-reduce:hidden"
          >
            {paused ? <Play aria-hidden className="size-3" /> : <Pause aria-hidden className="size-3" />}
            <span>
              {paused ? "Play" : "Pause"}
              <span className="sr-only"> slideshow</span>
            </span>
          </button>
        )}
      </figcaption>

      <Link
        href={`/work/${current.slug}`}
        data-cursor="View"
        aria-label={`${current.title}, view project`}
        className="group relative block aspect-[4/5] overflow-hidden bg-paper-deep"
      >
        {/* Upcoming covers load quietly underneath so each wipe is instant. */}
        {items.map((item, i) =>
          i === index ? null : (
            <Image
              key={item.slug}
              src={item.image.src}
              alt=""
              fill
              sizes="(min-width: 768px) 18vw, 40vw"
              className="invisible object-cover"
            />
          ),
        )}
        <AnimatePresence initial={false}>
          <motion.div
            key={current.slug}
            className="absolute inset-0"
            initial={{ clipPath: "inset(100% 0% 0% 0%)" }}
            animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
            exit={{ opacity: 1 }}
            transition={{ duration: 1.1, ease: ease.inOutQuart }}
          >
            <motion.div
              className="relative size-full"
              initial={{ scale: 1.12 }}
              animate={{ scale: 1 }}
              transition={{ duration: 1.6, ease: ease.outExpo }}
            >
              <Image
                src={current.image.src}
                alt={current.image.alt}
                fill
                preload={index === 0}
                sizes="(min-width: 768px) 18vw, 40vw"
                className="object-cover transition-transform duration-[1.2s] ease-out-expo group-hover:scale-[1.03]"
              />
            </motion.div>
          </motion.div>
        </AnimatePresence>
      </Link>
    </figure>
  );
}
