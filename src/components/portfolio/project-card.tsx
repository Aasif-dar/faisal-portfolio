import Link from "next/link";

import { ArtworkMount, type MountLayouts } from "@/components/portfolio/artwork-mount";
import { cn } from "@/lib/utils";
import type { Project } from "@/types";

type ProjectCardProps = {
  project: Pick<Project, "slug" | "title" | "gallery">;
  /** Display name of the project's category (resolved by the caller). */
  categoryLabel: string;
  index: number;
  layouts: MountLayouts;
  preload?: boolean;
  parallax?: number;
  className?: string;
};

/** Project tile: the work on its mount, then index · title · category. */
export function ProjectCard({
  project,
  categoryLabel,
  index,
  layouts,
  preload,
  parallax,
  className,
}: ProjectCardProps) {
  return (
    <article className={cn("group", className)}>
      <Link href={`/work/${project.slug}`} data-cursor="View" className="block">
        <ArtworkMount images={project.gallery} layouts={layouts} preload={preload} parallax={parallax} />
        <div className="mt-4 flex items-baseline gap-x-4 border-t border-rule pt-3.5">
          <span className="label w-6 shrink-0 tabular text-graphite">{String(index + 1).padStart(2, "0")}</span>
          <h3 className="min-w-0 flex-1 text-title font-medium">
            <span className="bg-[linear-gradient(currentColor,currentColor)] bg-[length:0%_1px] bg-[position:0_100%] bg-no-repeat pb-0.5 transition-[background-size] duration-700 ease-out-expo group-hover:bg-[length:100%_1px] group-focus-visible:bg-[length:100%_1px]">
              {project.title}
            </span>
          </h3>
          <p className="label shrink-0 text-right text-graphite">{categoryLabel}</p>
        </div>
      </Link>
    </article>
  );
}
