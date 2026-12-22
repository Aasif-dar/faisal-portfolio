"use client";

import { AnimatePresence, LayoutGroup, motion, useReducedMotion } from "framer-motion";
import { useState } from "react";

import { ProjectCard } from "@/components/portfolio/project-card";
import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";
import type { Category, CategorySlug, Project } from "@/types";

export type IndexProject = Pick<Project, "slug" | "title" | "category" | "gallery" | "order"> & {
  categoryLabel: string;
};

/** Filterable grid of every project. Filters are real buttons with pressed state. */
export function WorkIndex({ projects, categories }: { projects: IndexProject[]; categories: Category[] }) {
  const [active, setActive] = useState<CategorySlug | "all">("all");
  const reduce = useReducedMotion();
  const visible = active === "all" ? projects : projects.filter((p) => p.category === active);

  const counts = new Map<string, number>();
  for (const p of projects) counts.set(p.category, (counts.get(p.category) ?? 0) + 1);

  const filters: { slug: CategorySlug | "all"; name: string; count: number }[] = [
    { slug: "all", name: "All", count: projects.length },
    ...categories.map((c) => ({ slug: c.slug, name: c.name, count: counts.get(c.slug) ?? 0 })),
  ];

  return (
    <>
      <LayoutGroup id="work-filter">
        <div role="group" aria-label="Filter by sector" className="flex flex-wrap gap-x-7 gap-y-1 border-b border-rule">
          {filters.map((filter) => {
            const pressed = active === filter.slug;
            return (
              <button
                key={filter.slug}
                type="button"
                aria-pressed={pressed}
                onClick={() => setActive(filter.slug)}
                className={cn(
                  "relative inline-flex h-12 items-start gap-1 pt-3.5 text-[0.9375rem] font-medium transition-colors duration-300",
                  pressed ? "text-ink" : "text-graphite hover:text-ink",
                )}
              >
                {filter.name}
                <span className="label tabular text-[0.625rem]">{String(filter.count).padStart(2, "0")}</span>
                {pressed && (
                  <motion.span
                    layoutId="underline"
                    aria-hidden
                    className="absolute inset-x-0 -bottom-px h-0.5 bg-ink"
                    transition={{ duration: 0.6, ease: ease.outExpo }}
                  />
                )}
              </button>
            );
          })}
        </div>
      </LayoutGroup>

      <p aria-live="polite" className="sr-only">
        Showing {visible.length} {visible.length === 1 ? "project" : "projects"}
      </p>

      <ul className="mt-[clamp(2.5rem,5vw,4.5rem)] grid grid-cols-1 gap-x-(--gutter) gap-y-[clamp(3rem,6vw,5.5rem)] sm:grid-cols-2 lg:grid-cols-3">
        <AnimatePresence mode="popLayout" initial={false}>
          {visible.map((project) => (
            <motion.li
              key={project.slug}
              layout={!reduce}
              initial={{ opacity: 0, y: 24 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.7, ease: ease.outExpo }}
            >
              <ProjectCard project={project} categoryLabel={project.categoryLabel} index={project.order - 1} />
            </motion.li>
          ))}
        </AnimatePresence>
      </ul>
    </>
  );
}
