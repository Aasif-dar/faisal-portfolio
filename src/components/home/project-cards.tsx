import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import { ArtworkMount, type MountLayouts } from "@/components/portfolio/artwork-mount";
import { Reveal } from "@/components/shared/reveal";
import type { Project } from "@/types";

export type CardProject = Pick<Project, "slug" | "title" | "format" | "summary" | "gallery"> & {
  categoryLabel: string;
};

const pad = (n: number) => String(n).padStart(2, "0");

/** The artwork half: one whole piece, or a line-up of slender pieces like bookmarks. */
function layoutsFor(project: CardProject): MountLayouts {
  const cover = project.gallery[0];
  const slender = cover.width / cover.height < 0.45;
  return {
    base: slender
      ? { ratio: 1.1, count: Math.min(project.gallery.length, 4), pad: 0.1, gap: 0.04, vw: 90 }
      : { ratio: 1, count: 1, pad: 0.075, vw: 90 },
    md: slender
      ? { ratio: 1.118, count: Math.min(project.gallery.length, 5), pad: 0.13, gap: 0.035, vw: 44 }
      : { ratio: 1.118, count: 1, pad: 0.085, vw: 44 },
  };
}

/** Approximate lightness (0–1) of a #rrggbb colour. */
function lightness(hex: string) {
  const n = Number.parseInt(hex.slice(1), 16);
  return (0.2126 * ((n >> 16) & 255) + 0.7152 * ((n >> 8) & 255) + 0.0722 * (n & 255)) / 255;
}

/**
 * Field behind the artwork, in the work's own colour but always set apart
 * from it: light pieces sit on a deep wash, dark pieces on a pale one.
 */
function fieldColor(tone?: string) {
  if (!tone) return "var(--color-paper-deep)";
  return lightness(tone) > 0.55
    ? `color-mix(in oklab, ${tone} 58%, var(--color-ink))`
    : `color-mix(in oklab, ${tone} 34%, var(--color-plate))`;
}

/**
 * Homepage section two: the selected projects as presentation boards. Each
 * card is split in half, like a portfolio spread: the name in wide caps and
 * its format and sector on the grey panel, the work itself on the right.
 * The whole card opens the project.
 */
export function ProjectCards({ projects, total }: { projects: CardProject[]; total: number }) {
  return (
    <section aria-labelledby="selected-work-title" className="page-container py-[clamp(3.5rem,8vw,7.5rem)]">
      <div className="flex items-end justify-between gap-6 border-b border-ink/15 pb-4">
        <h2 id="selected-work-title" className="wide-label text-[clamp(0.9375rem,1.5vw,1.25rem)] font-bold">
          Selected work
        </h2>
        <p className="tabular text-[0.8125rem] font-medium tracking-[0.06em] text-graphite">
          ({pad(projects.length)}/{pad(total)})
        </p>
      </div>

      <ol className="mt-[clamp(1.25rem,2.5vw,2.25rem)] space-y-[clamp(1rem,2vw,1.75rem)]">
        {projects.map((project, i) => (
          <li key={project.slug}>
            <ProjectCard project={project} index={i} />
          </li>
        ))}
      </ol>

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

function ProjectCard({ project, index }: { project: CardProject; index: number }) {
  const cover = project.gallery[0];
  const pieces = project.gallery.length;

  return (
    <Link
      href={`/work/${project.slug}`}
      data-cursor="View"
      className="group @container grid overflow-hidden bg-plate md:grid-cols-2 md:grid-rows-[1fr_auto]"
    >
      <Reveal
        distance={20}
        className="px-5 pt-6 pb-6 md:col-start-1 md:row-start-1 md:px-[5.7cqi] md:pt-[7.2cqi] md:pb-0"
      >
        <h3 className="font-wide text-[clamp(1.5rem,7cqi,2rem)] leading-[1.04] font-extrabold tracking-[-0.015em] uppercase md:text-[max(1.375rem,2.4cqi)]">
          {project.title}
        </h3>
        {project.format && (
          <p className="wide-label mt-[0.85em] text-[0.75rem] leading-[1.35] font-bold md:text-[max(0.75rem,1.45cqi)]">
            {project.format}
          </p>
        )}
      </Reveal>

      <ArtworkMount
        images={project.gallery}
        layouts={layoutsFor(project)}
        surface={fieldColor(cover.tone)}
        parallax={3}
        preload={index === 0}
        className="md:col-start-2 md:row-span-2 md:row-start-1"
      />

      <Reveal
        delay={0.06}
        distance={20}
        className="px-5 pt-5 pb-6 md:col-start-1 md:row-start-2 md:px-[5.7cqi] md:pt-0 md:pb-[5.8cqi]"
      >
        {project.summary && (
          <p className="mb-6 max-w-[44ch] text-[0.9375rem] leading-normal md:mb-[2.4cqi] md:text-[max(0.9375rem,1.25cqi)]">
            {project.summary}
          </p>
        )}
        <div className="flex items-center justify-between gap-4 border-t border-ink/15 pt-4 text-[0.875rem] md:text-[max(0.875rem,1cqi)]">
          <span className="flex min-w-0 flex-col text-graphite md:flex-row md:flex-wrap md:items-baseline">
            {project.categoryLabel && (
              <>
                {project.categoryLabel}
                <span aria-hidden className="mx-2 hidden md:inline">
                  ·
                </span>
                <span className="sr-only">, </span>
              </>
            )}
            <span className="tabular">
              {pad(pieces)} {pieces === 1 ? "piece" : "pieces"}
            </span>
          </span>
          <span className="inline-flex shrink-0 items-center gap-2 font-medium whitespace-nowrap">
            View project
            <ArrowUpRight
              aria-hidden
              className="size-4 transition-transform duration-500 ease-out-expo group-hover:rotate-45"
            />
          </span>
        </div>
      </Reveal>
    </Link>
  );
}
