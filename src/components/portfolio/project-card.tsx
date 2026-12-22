"use client";

import { motion, useInView, useMotionValue, useReducedMotion, useSpring, useTransform } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { type PointerEvent, useRef } from "react";

import { Stage } from "@/components/portfolio/stage";
import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

type ProjectCardProps = {
  project: Pick<Project, "slug" | "title" | "gallery">;
  /** Display name of the project's category (resolved by the caller). */
  categoryLabel: string;
  index: number;
  preload?: boolean;
  className?: string;
};

const pad = (n: number) => String(n).padStart(2, "0");
const viewport = { once: true, margin: "0px 0px -12% 0px" } as const;
const tilt = { stiffness: 140, damping: 18, mass: 0.6 };

/**
 * Project tile. The work sits straight on the page (no mount): prints fanned
 * in a stack, or three bookmarks side by side, opening out as the tile enters
 * view. On hover the work tilts towards the cursor and lifts, and the title
 * rolls letter by letter.
 */
export function ProjectCard({
  project,
  categoryLabel,
  index,
  preload,
  className,
}: ProjectCardProps) {
  const reduce = useReducedMotion();
  const stageRef = useRef<HTMLDivElement>(null);
  const inView = useInView(stageRef, viewport);
  const delay = (index % 2) * 0.1;

  // Pointer position over the mount, 0 → 1 on each axis.
  const px = useMotionValue(0.5);
  const py = useMotionValue(0.5);
  const rotateX = useSpring(useTransform(py, [0, 1], [3.5, -3.5]), tilt);
  const rotateY = useSpring(useTransform(px, [0, 1], [-4.5, 4.5]), tilt);

  const onMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width);
    py.set((e.clientY - r.top) / r.height);
  };
  const onLeave = () => {
    px.set(0.5);
    py.set(0.5);
  };

  return (
    <article className={cn("group", className)}>
      <Link href={`/work/${project.slug}`} data-cursor="View" className="block outline-offset-4">
        {/* ── The work ── */}
        <div className="[perspective:1400px]" onPointerMove={onMove} onPointerLeave={onLeave}>
          <motion.div
            style={reduce ? undefined : { rotateX, rotateY, transformStyle: "preserve-3d" }}
            className="relative will-change-transform"
          >
            <div
              ref={stageRef}
              className="relative aspect-4/5 transition-transform duration-[1200ms] ease-out-expo group-hover:-translate-y-[2%] group-hover:scale-[1.03] group-focus-visible:scale-[1.03] motion-reduce:transition-none"
            >
              <Stage
                images={project.gallery}
                on={inView || Boolean(reduce)}
                sizes="(min-width: 1024px) 18vw, (min-width: 640px) 32vw, 60vw"
                eager={preload}
              />
            </div>

              {/* "View project" pill */}
              <span
                aria-hidden
                className="pointer-events-none absolute bottom-[4%] left-1/2 z-10 flex -translate-x-1/2 translate-y-3 items-center gap-2 rounded-full bg-paper/80 py-1.5 pr-1.5 pl-3.5 text-[0.75rem] font-medium tracking-[0.04em] text-ink opacity-0 shadow-[0_10px_30px_-12px_rgba(0,0,0,0.35)] backdrop-blur-md transition-[opacity,translate] duration-700 ease-out-expo group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
              >
                View project
                <span className="grid size-6 place-items-center rounded-full bg-ink text-paper">
                  <ArrowUpRight className="size-3.5 transition-transform duration-700 ease-out-expo group-hover:rotate-45" />
                </span>
              </span>
          </motion.div>
        </div>

        {/* ── Meta ── */}
        <div className="relative mt-4 flex items-baseline gap-x-4 pt-3.5">
          <motion.span
            aria-hidden
            className="absolute inset-x-0 top-0 h-px origin-left bg-rule"
            initial={reduce ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={viewport}
            transition={{ duration: 1.4, delay: delay + 0.35, ease: ease.outExpo }}
          />
          {/* Ink line that sweeps over the rule on hover */}
          <span
            aria-hidden
            className="absolute inset-x-0 top-0 h-px origin-left scale-x-0 bg-ink transition-transform duration-1000 ease-out-expo group-hover:scale-x-100 group-focus-visible:scale-x-100"
          />

          <FadeUp delay={delay + 0.45} className="label w-6 shrink-0 tabular text-graphite">
            <span className="relative inline-block overflow-hidden align-bottom">
              <span className="block transition-transform duration-700 ease-out-expo group-hover:-translate-y-full">
                {pad(index + 1)}
              </span>
              <span aria-hidden className="absolute inset-0 translate-y-full text-ink transition-transform duration-700 ease-out-expo group-hover:translate-y-0">
                {pad(index + 1)}
              </span>
            </span>
          </FadeUp>

          <FadeUp delay={delay + 0.52} className="min-w-0 flex-1">
            <h3 className="text-title font-medium" aria-label={project.title}>
              <RollText text={project.title} />
            </h3>
          </FadeUp>

          <FadeUp delay={delay + 0.6} className="label flex shrink-0 items-center gap-2 text-right text-graphite">
            <span
              aria-hidden
              className="size-1.5 scale-0 rounded-full bg-signal transition-transform duration-500 ease-out-expo group-hover:scale-100"
            />
            {categoryLabel}
          </FadeUp>
        </div>
      </Link>
    </article>
  );
}

/** Rises into place once, after the image. */
function FadeUp({ children, delay, className }: { children: React.ReactNode; delay: number; className?: string }) {
  const reduce = useReducedMotion();
  return (
    <motion.div
      className={className}
      initial={reduce ? false : { opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={viewport}
      transition={{ duration: 1, delay, ease: ease.outExpo }}
    >
      {children}
    </motion.div>
  );
}

/**
 * Each letter slides up and is replaced by its twin from below, one after
 * another, when the card is hovered. Words never break mid-word.
 */
function RollText({ text }: { text: string }) {
  let n = 0;
  return (
    <span aria-hidden className="inline">
      {text.split(" ").map((word, w, words) => (
        <span key={w} className="inline-block whitespace-nowrap">
          {Array.from(word).map((char) => {
            const d = `${n++ * 16}ms`;
            return (
              <span key={n} className="relative inline-block overflow-hidden align-bottom leading-[1.2]">
                <span
                  style={{ transitionDelay: d }}
                  className="block transition-transform duration-600 ease-out-expo group-hover:-translate-y-full group-focus-visible:-translate-y-full motion-reduce:transition-none"
                >
                  {char}
                </span>
                <span
                  style={{ transitionDelay: d }}
                  className="absolute inset-0 block translate-y-full transition-transform duration-600 ease-out-expo group-hover:translate-y-0 group-focus-visible:translate-y-0 motion-reduce:transition-none"
                >
                  {char}
                </span>
              </span>
            );
          })}
          {w < words.length - 1 && " "}
        </span>
      ))}
    </span>
  );
}