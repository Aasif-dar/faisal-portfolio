"use client";

import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { useRef, type PointerEvent } from "react";

import type { MountLayouts } from "@/components/portfolio/artwork-mount";
import { ProjectCard } from "@/components/portfolio/project-card";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { Reveal } from "@/components/shared/reveal";
import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

/** One poster on a 4:5 mount: the mobile layout for every slot. */
const single = { ratio: 4 / 5, count: 1, vw: 90 };

/**
 * Art-directed placements on the 12-column grid. Each slot sets span, start,
 * vertical offset and mount shape, so the six projects read as a composed
 * spread: a wide pair, a narrow single, a square, a line-up. Artwork is
 * never cropped; proportion comes from the mount.
 */
const slots: { className: string; layouts: MountLayouts }[] = [
  { className: "md:col-span-7", layouts: { base: single, md: { ratio: 4 / 3, count: 2, vw: 54 } } },
  {
    className: "md:col-span-4 md:col-start-9 md:mt-[14vw]",
    layouts: { base: single, md: { ratio: 4 / 5, count: 1, vw: 30 } },
  },
  {
    className: "md:col-span-5 md:col-start-2",
    layouts: { base: single, md: { ratio: 1, count: 1, pad: 0.1, vw: 38 } },
  },
  {
    className: "md:col-span-6 md:col-start-7 md:mt-[10vw]",
    layouts: { base: single, md: { ratio: 3 / 2, count: 2, vw: 46 } },
  },
  {
    className: "md:col-span-12",
    layouts: {
      base: { ratio: 4 / 5, count: 3, pad: 0.07, gap: 0.03, vw: 90 },
      md: { ratio: 21 / 9, count: 6, pad: 0.075, gap: 0.035, vw: 93 },
    },
  },
  {
    className: "md:col-span-5 md:col-start-8",
    layouts: { base: single, md: { ratio: 5 / 6, count: 1, vw: 38 } },
  },
];

/** Slender pieces (bookmarks) never sit alone on a mount: show at least three. */
const pad = (n: number) => String(n).padStart(2, "0");

export function SelectedWork({ projects, total }: { projects: Project[]; total: number }) {
  const ref = useRef<HTMLElement>(null);
  const reduce = useReducedMotion();

  const { scrollYProgress } = useScroll({ target: ref, offset: ["start end", "end start"] });
  const { scrollYProgress: through } = useScroll({ target: ref, offset: ["start center", "end center"] });
  const progress = useSpring(through, { stiffness: 120, damping: 30 });

  // Ghost type drifts in opposite directions as the section scrolls by.
  const driftA = useTransform(scrollYProgress, [0, 1], ["4%", "-38%"]);
  const driftB = useTransform(scrollYProgress, [0, 1], ["-34%", "6%"]);

  // Live counter on the rail: which project are we passing?
  const current = useTransform(through, (v) => pad(Math.min(projects.length, Math.max(1, Math.ceil(v * projects.length)))));

  return (
    <section
      ref={ref}
      id="work"
      aria-labelledby="work-title"
      className="section-y relative scroll-mt-4 overflow-x-clip"
    >
      {/* ── Scroll rail (desktop) ── */}
      <div aria-hidden className="pointer-events-none absolute inset-y-0 left-[clamp(0.75rem,1.6vw,1.75rem)] hidden xl:block">
        <div className="sticky top-[30vh] flex flex-col items-center gap-3">
          <motion.span className="label tabular text-ink">{current}</motion.span>
          <div className="h-40 w-px overflow-hidden bg-ink/10">
            <motion.div style={{ scaleY: progress }} className="h-full w-full origin-top bg-ink" />
          </div>
          <span className="label tabular text-graphite">{pad(projects.length)}</span>
        </div>
      </div>

      <div className="page-container relative">
        <header className="grid-12 relative mb-[clamp(2rem,5vw,4.5rem)] items-end gap-y-8">
          <p className="label col-span-4 flex items-center gap-3 text-graphite md:col-span-12">
            <motion.span
              aria-hidden
              className="inline-block h-px w-10 origin-left bg-graphite"
              initial={reduce ? false : { scaleX: 0 }}
              whileInView={{ scaleX: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 1.2, ease: ease.outExpo }}
            />
            (01) — Selected work
          </p>
          <MaskReveal
            id="work-title"
            as="h2"
            className="col-span-4 text-display-lg font-medium md:col-span-8"
            lines={[
              <span key="selected" className="inline-flex items-start gap-[0.12em]">
                Selected
                <span className="label mt-[1.1em] text-graphite tabular">({pad(projects.length)})</span>
              </span>,
              <em key="work" className="pl-[0.9em] font-serif font-normal tracking-[-0.02em]">
                work
              </em>,
            ]}
          />
          <Reveal className="col-span-4 md:col-span-4 md:col-start-9 lg:col-span-3 lg:col-start-10">
            <p className="text-graphite">
              Social media, posters and print for brands in fashion and craft, healthcare, hospitality and
              property.
            </p>
          </Reveal>
        </header>
      </div>

      {/* ── Ghost marquee: two lines of outlined type moving against each other ── */}
      <div aria-hidden className="pointer-events-none mb-[clamp(3rem,7vw,7rem)] select-none">
        <motion.p
          style={reduce ? undefined : { x: driftA }}
          className="font-serif text-[clamp(5rem,15vw,15rem)] leading-[0.9] font-normal tracking-[-0.03em] whitespace-nowrap italic text-transparent [-webkit-text-stroke:1px_color-mix(in_oklab,currentColor_14%,transparent)]"
        >
          Posters · Print · Social · Identity · Posters · Print · Social ·
        </motion.p>
        <motion.p
          style={reduce ? undefined : { x: driftB }}
          className="-mt-[0.15em] text-[clamp(5rem,15vw,15rem)] leading-[0.9] font-medium tracking-[-0.04em] whitespace-nowrap text-ink/[0.045]"
        >
          Fashion — Craft — Health — Hospitality — Property — Fashion —
        </motion.p>
      </div>

      <div className="page-container relative">
        <div className="grid-12 gap-y-[clamp(4rem,9vw,10rem)] md:grid-flow-row-dense">
          {projects.map((project, i) => {
            const slot = slots[i % slots.length];
            return (
              <ProjectCard
                key={project.slug}
                project={project}
                categoryLabel={project.categoryName}
                index={i}
                className={cn("col-span-4", slot.className)}
              />
            );
          })}

          <div className="col-span-4 self-end md:col-span-5 md:col-start-1">
            <Reveal>
              <p className="label text-graphite">(Archive)</p>
            </Reveal>
            <ArchiveLink total={total} />
          </div>
        </div>
      </div>
    </section>
  );
}

/**
 * "All projects" with a magnetic button: the circle leans towards the cursor,
 * fills with the signal colour and spins its arrow. The words roll on hover.
 */
function ArchiveLink({ total }: { total: number }) {
  const reduce = useReducedMotion();
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 180, damping: 14, mass: 0.4 });
  const y = useSpring(my, { stiffness: 180, damping: 14, mass: 0.4 });

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    mx.set(((e.clientX - r.right) / r.width) * 40);
    my.set(((e.clientY - (r.top + r.height / 2)) / r.height) * 30);
  };
  const onLeave = () => {
    mx.set(0);
    my.set(0);
  };

  const roll = (word: string, serif?: boolean) => (
    <span className={cn("relative inline-block overflow-hidden align-bottom leading-[1.1]", serif && "font-serif font-normal italic tracking-[-0.02em]")}>
      <span className="block transition-transform duration-700 ease-out-expo group-hover:-translate-y-full">{word}</span>
      <span aria-hidden className="absolute inset-0 block translate-y-full transition-transform duration-700 ease-out-expo group-hover:translate-y-0">
        {word}
      </span>
    </span>
  );

  return (
    <motion.div
      initial={reduce ? false : { opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "0px 0px -10% 0px" }}
      transition={{ duration: 1.2, ease: ease.outExpo }}
    >
      <Link
        href="/work"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        aria-label={`All projects (${total})`}
        className="group mt-5 flex flex-wrap items-end gap-x-[0.25em] text-display-md font-medium"
      >
        {roll("All")}
        {roll("projects", true)}
        <motion.span
          style={{ x, y }}
          className="relative mb-[0.12em] grid size-[0.62em] place-items-center overflow-hidden rounded-full bg-ink text-paper"
        >
          {/* Signal colour floods up from the bottom */}
          <span className="absolute inset-0 translate-y-full rounded-full bg-signal transition-transform duration-700 ease-out-expo group-hover:translate-y-0" />
          <ArrowUpRight
            aria-hidden
            className="relative size-[0.32em] transition-[rotate,color] duration-700 ease-out-expo group-hover:rotate-45 group-hover:text-ink"
          />
        </motion.span>
        <sup className="label self-start text-graphite tabular">({pad(total)})</sup>
      </Link>
    </motion.div>
  );
}