"use client";

import { useState } from "react";

import type { MountLayouts } from "@/components/portfolio/artwork-mount";
import { ProjectCard } from "@/components/portfolio/project-card";
import { cn } from "@/lib/utils";
import type { Category, CategorySlug, Project } from "@/types";

export type IndexProject = Pick<Project, "slug" | "title" | "category" | "gallery" | "order"> & {
  categoryLabel: string;
};

/** Uniform 4:5 mounts; slender pieces (bookmarks) sit three to a mount. */
function layoutsFor(project: IndexProject): MountLayouts {
  const cover = project.gallery[0];
  const slender = cover.width / cover.height < 0.45;
  return {
    base: { ratio: 4 / 5, count: slender ? 3 : 1, pad: slender ? 0.08 : 0.09, vw: 90 },
    md: { ratio: 4 / 5, count: slender ? 3 : 1, pad: slender ? 0.08 : 0.09, vw: 30 },
  };
}

/** Filterable grid of every project. Filters are real buttons with pressed state. */
export function WorkIndex({ projects, categories }: { projects: IndexProject[]; categories: Category[] }) {
  const [active, setActive] = useState<CategorySlug | "all">("all");
  const visible = active === "all" ? projects : projects.filter((p) => p.category === active);

  const counts = new Map<string, number>();
  for (const p of projects) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);

  const filters: { slug: CategorySlug | "all"; name: string; count: number }[] = [
    { slug: "all", name: "All", count: projects.length },
    ...categories.map((c) => ({ slug: c.slug, name: c.name, count: counts.get(c.slug) ?? 0 })),
  ];

  return (
    <>
      <div role="group" aria-label="Filter by sector" className="flex flex-wrap gap-x-2 gap-y-2.5 border-y border-rule py-4">
        {filters.map((filter) => {
          const pressed = active === filter.slug;
          return (
            <button
              key={filter.slug}
              type="button"
              aria-pressed={pressed}
              onClick={() => setActive(filter.slug)}
              className={cn(
                "inline-flex h-10 items-center gap-2 rounded-full border px-4 text-[0.875rem] font-medium transition-colors duration-300",
                pressed
                  ? "border-ink bg-ink text-paper"
                  : "border-rule text-ink hover:border-ink",
              )}
            >
              {filter.name}
              <span className={cn("label tabular", pressed ? "text-ash" : "text-graphite")}>
                {String(filter.count).padStart(2, "0")}
              </span>
            </button>
          );
        })}
      </div>

      <p aria-live="polite" className="sr-only">
        Showing {visible.length} {visible.length === 1 ? "project" : "projects"}
      </p>

      <ul className="mt-[clamp(2.5rem,5vw,4.5rem)] grid grid-cols-1 gap-x-(--gutter) gap-y-[clamp(3rem,6vw,5.5rem)] sm:grid-cols-2 lg:grid-cols-3">
        {visible.map((project) => (
          <li key={project.slug}>
            <ProjectCard
              project={project}
              categoryLabel={project.categoryLabel}
              index={project.order - 1}
              layouts={layoutsFor(project)}
            />
          </li>
        ))}
      </ul>
    </>
  );
}
