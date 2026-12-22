"use client";

import { motion, useReducedMotion } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

import { Stage } from "@/components/portfolio/stage";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

export type CardProject = Pick<Project, "slug" | "title" | "format" | "summary" | "gallery"> & {
  categoryLabel: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const EXPO = [0.16, 1, 0.3, 1] as const;

/**
 * Homepage section two: the selected projects as an editorial index. On wide
 * screens a framed preview holds still on the left while the numbered list
 * runs on the right; the project under the pointer (or in the middle of the
 * screen while scrolling) lights up and its artwork wipes into the frame. On
 * phones each entry carries its own artwork.
 */
export function ProjectCards({ projects, total }: { projects: CardProject[]; total: number }) {
  const list = projects.filter((p) => p.gallery[0]);
  const [active, setActive] = useState(0);
  const rows = useRef<(HTMLLIElement | null)[]>([]);
  const reduceMotion = useReducedMotion();

  // While scrolling, the entry crossing the middle of the screen becomes active.
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries)
          if (entry.isIntersecting) {
            const i = Number((entry.target as HTMLElement).dataset.index);
            setActive(i);
          }
      },
      { rootMargin: "-48% 0px -48% 0px" },
    );
    rows.current.forEach((row) => row && observer.observe(row));
    return () => observer.disconnect();
  }, [list.length]);

  const current = list[active] ?? list[0];
  if (!current) return null;

  return (
    <section aria-labelledby="selected-work-title" className="page-container py-[clamp(3.5rem,8vw,7.5rem)]">
      <div className="flex items-end justify-between gap-6 border-b border-ink/15 pb-4">
        <h2 id="selected-work-title" className="wide-label text-[clamp(0.9375rem,1.5vw,1.25rem)] font-bold">
          Selected work
        </h2>
        <p className="tabular text-[0.8125rem] font-medium tracking-[0.06em] text-graphite">
          ({pad(list.length)}/{pad(total)})
        </p>
      </div>

      <div className="mt-[clamp(1.5rem,3vw,3rem)] md:grid md:grid-cols-12 md:gap-x-[clamp(1.5rem,3vw,3.5rem)]">
        {/* The frame: wide screens only, held while the list scrolls past. */}
        <div aria-hidden className="hidden md:col-span-5 md:block">
          <div className="sticky top-[calc(var(--header-h)+1.5rem)]">
            <div className="relative aspect-4/5">
              {/* Every preview stays mounted (images load once); they crossfade. */}
              {list.map((project, i) => (
                <motion.div
                  key={project.slug}
                  className="absolute inset-0"
                  style={{ zIndex: i === active ? 1 : 0 }}
                  initial={false}
                  animate={{ opacity: i === active ? 1 : 0 }}
                  transition={{ duration: i === active ? 0.6 : 0.35, ease: EXPO }}
                >
                  <Stage images={project.gallery} on={i === active || Boolean(reduceMotion)} sizes="20vw" eager />
                </motion.div>
              ))}
            </div>

            {/* Caption under the frame, like a mounted print. */}
            <div className="mt-3 flex items-center gap-4 text-[0.75rem] font-medium tracking-[0.06em] text-graphite uppercase">
              <span className="tabular text-ink">
                {pad(active + 1)} / {pad(list.length)}
              </span>
              <span className="h-px flex-1 bg-ink/20" />
              <span>{current.categoryLabel}</span>
            </div>
          </div>
        </div>

        <ol className="md:col-span-7">
          {list.map((project, i) => {
            const on = i === active;
            const pieces = project.gallery.length;
            return (
              <li
                key={project.slug}
                ref={(el) => {
                  rows.current[i] = el;
                }}
                data-index={i}
                className="border-b border-ink/15"
              >
                <Link
                  href={`/work/${project.slug}`}
                  data-cursor="View"
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  className="group block py-[clamp(1.5rem,3vw,2.75rem)] outline-none focus-visible:bg-plate"
                >
                  {/* Phones: the artwork sits with its entry. */}
                  <div className="relative mb-5 aspect-4/5 overflow-hidden md:hidden">
                    <Stage images={project.gallery} on sizes="45vw" />
                  </div>

                  <div className="flex items-start gap-[clamp(1rem,2vw,2rem)]">
                    <span
                      className={cn(
                        "tabular mt-[0.35em] w-[2.2em] shrink-0 text-[0.8125rem] font-medium transition-colors duration-500",
                        on ? "text-signal-deep" : "text-graphite",
                      )}
                    >
                      {pad(i + 1)}
                    </span>

                    <div className="min-w-0 flex-1">
                      <h3
                        className={cn(
                          "font-wide text-[clamp(1.625rem,4.2vw,3.75rem)] leading-[0.98] font-extrabold tracking-[-0.025em] uppercase transition-[color,translate] duration-700 ease-out-expo",
                          on ? "text-ink md:translate-x-[0.18em]" : "text-ink md:text-ink/25",
                        )}
                      >
                        {project.title}
                      </h3>
                      <p
                        className={cn(
                          "mt-3 flex flex-col gap-y-0.5 text-[0.875rem] md:flex-row md:flex-wrap md:items-center md:gap-x-3 text-graphite transition-opacity duration-500 md:mt-4",
                          on ? "opacity-100" : "md:opacity-60",
                        )}
                      >
                        {project.format && <span className="font-medium text-ink">{project.format}</span>}
                        {project.categoryLabel && (
                          <>
                            <span aria-hidden className="hidden size-1 rounded-full bg-ink/30 md:block" />
                            {project.categoryLabel}
                          </>
                        )}
                        <span aria-hidden className="hidden size-1 rounded-full bg-ink/30 md:block" />
                        <span className="tabular">
                          {pad(pieces)} {pieces === 1 ? "piece" : "pieces"}
                        </span>
                      </p>
                    </div>

                    <span
                      aria-hidden
                      className={cn(
                        "mt-[0.2em] grid size-[clamp(2.5rem,3.6vw,3.25rem)] shrink-0 place-items-center rounded-full border transition-colors duration-500 ease-out-expo",
                        on ? "border-signal bg-signal text-ink" : "border-ink/20 text-ink",
                      )}
                    >
                      <ArrowUpRight
                        className={cn("size-[45%] transition-transform duration-500 ease-out-expo", on && "rotate-45")}
                      />
                    </span>
                  </div>
                </Link>
              </li>
            );
          })}
        </ol>
      </div>

      <Link
        href="/work"
        className="group mt-[clamp(2.5rem,5vw,4.5rem)] flex items-center justify-between gap-6 border-t border-ink pt-5"
      >
        <span className="font-wide text-[clamp(1.375rem,4vw,3.5rem)] leading-none font-extrabold tracking-[-0.02em] uppercase">
          All projects
        </span>
        <span className="flex items-center gap-3 text-[0.9375rem] font-medium">
          <span className="tabular text-graphite">({pad(total)})</span>
          <span className="grid size-[clamp(2.75rem,4.5vw,4rem)] place-items-center rounded-full bg-ink text-paper transition-colors duration-500 ease-out-expo group-hover:bg-signal group-hover:text-ink">
            <ArrowUpRight
              aria-hidden
              className="size-5 transition-transform duration-500 ease-out-expo group-hover:rotate-45"
            />
          </span>
        </span>
      </Link>
    </section>
  );
}
