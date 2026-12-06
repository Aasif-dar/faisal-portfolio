import { ArrowUpRight } from "lucide-react";
import Link from "next/link";

import type { MountLayouts } from "@/components/portfolio/artwork-mount";
import { ProjectCard } from "@/components/portfolio/project-card";
import { MaskReveal } from "@/components/shared/mask-reveal";
import { Reveal } from "@/components/shared/reveal";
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
function fit(layouts: MountLayouts, project: Project): MountLayouts {
  const cover = project.cover;
  if (cover.width / cover.height >= 0.45) return layouts;
  const atLeast3 = (l: MountLayouts["base"]) => ({ ...l, count: Math.max(l.count, 3), pad: Math.min(l.pad ?? 0.08, 0.075) });
  return { base: atLeast3(layouts.base), md: layouts.md && atLeast3(layouts.md) };
}

export function SelectedWork({ projects, total }: { projects: Project[]; total: number }) {
  return (
    <section id="work" aria-labelledby="work-title" className="section-y scroll-mt-4">
      <div className="page-container">
        <header className="grid-12 mb-[clamp(3.5rem,8vw,8rem)] items-end gap-y-8">
          <p className="label col-span-4 text-graphite md:col-span-12">(01) — Selected work</p>
          <MaskReveal
            id="work-title"
            as="h2"
            className="col-span-4 text-display-lg font-medium md:col-span-8"
            lines={[
              <span key="selected" className="inline-flex items-start gap-[0.12em]">
                Selected
                <span className="label mt-[1.1em] text-graphite tabular">
                  ({String(projects.length).padStart(2, "0")})
                </span>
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

        <div className="grid-12 gap-y-[clamp(4rem,9vw,10rem)] md:grid-flow-row-dense">
          {projects.map((project, i) => {
            const slot = slots[i % slots.length];
            return (
              <ProjectCard
                key={project.slug}
                project={project}
                categoryLabel={project.categoryName}
                index={i}
                layouts={fit(slot.layouts, project)}
                parallax={2.5}
                className={cn("col-span-4", slot.className)}
              />
            );
          })}

          <div className="col-span-4 self-end md:col-span-5 md:col-start-1">
            <p className="label text-graphite">(Archive)</p>
            <Link
              href="/work"
              className="group mt-5 flex flex-wrap items-end gap-x-[0.25em] text-display-md font-medium"
            >
              <span>All</span>
              <em className="font-serif font-normal tracking-[-0.02em]">projects</em>
              <span className="relative mb-[0.12em] grid size-[0.62em] place-items-center overflow-hidden rounded-full bg-ink text-paper transition-colors duration-500 group-hover:bg-signal group-hover:text-ink">
                <ArrowUpRight
                  aria-hidden
                  className="size-[0.32em] transition-transform duration-500 ease-out-expo group-hover:rotate-45"
                />
              </span>
              <sup className="label self-start text-graphite tabular">({String(total).padStart(2, "0")})</sup>
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
