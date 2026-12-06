"use client";

import { type ReactNode, useEffect, useState } from "react";

import { ProjectCards } from "@/components/home/project-cards";
import type { SelectedWorkItem } from "@/lib/admin-types";
import { toCardProject } from "@/lib/project-view";

/**
 * The homepage's Selected work section, rendered by the homepage's own
 * component and scaled down from this screen's width, so it shows exactly
 * what visitors on a screen like this one will see.
 */
export function HomepagePreview({ projects, total }: { projects: SelectedWorkItem[]; total: number }) {
  if (!projects.length) {
    return (
      <div className="grid aspect-4/3 place-items-center rounded-md border border-dashed border-ink/15 bg-paper px-8 text-center">
        <p className="max-w-xs text-[0.875rem] text-graphite">Nothing is selected, so the homepage leaves out its Selected work section.</p>
      </div>
    );
  }

  const boards = projects.map((p) =>
    toCardProject({
      slug: p.slug,
      title: p.title,
      format: p.projectType,
      summary: p.summary,
      pieces: p.pieces,
      categoryName: p.category?.name,
    }),
  );

  return (
    <ScaledFrame>
      <ProjectCards projects={boards} total={total} />
    </ScaledFrame>
  );
}

/**
 * Lays its content out at the full window width, then scales it to fit.
 * The content is inert (no links or focus) and its entrance animations are
 * settled, so the preview reads as a still picture.
 */
function ScaledFrame({ children }: { children: ReactNode }) {
  const [frame, setFrame] = useState<HTMLDivElement | null>(null);
  const [content, setContent] = useState<HTMLDivElement | null>(null);
  const [size, setSize] = useState({ frame: 0, page: 0, height: 0 });

  useEffect(() => {
    if (!frame || !content) return;
    const measure = () =>
      setSize({ frame: frame.clientWidth, page: document.documentElement.clientWidth, height: content.offsetHeight });
    // Reports once on observe, then on every change of either box.
    const observer = new ResizeObserver(measure);
    observer.observe(frame);
    observer.observe(content);
    window.addEventListener("resize", measure);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, [frame, content]);

  const scale = size.page ? size.frame / size.page : 0;

  return (
    <div
      ref={setFrame}
      className="relative overflow-hidden rounded-md border border-ink/8 bg-paper"
      style={{ height: scale ? Math.ceil(size.height * scale) : 320 }}
    >
      <div
        ref={setContent}
        inert
        className="absolute top-0 left-0 origin-top-left [&_[data-reveal]]:transform-none! [&_[data-reveal]]:opacity-100! [&_[data-reveal]]:[clip-path:none]!"
        style={{ width: size.page || undefined, transform: `scale(${scale})`, visibility: scale ? undefined : "hidden" }}
      >
        {children}
      </div>
    </div>
  );
}
