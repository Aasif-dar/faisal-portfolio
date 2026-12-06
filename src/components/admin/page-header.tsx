import type { ReactNode } from "react";

import { cn } from "@/lib/utils";

/** Title, one line of context and the page's actions, over a hairline. */
export function PageHeader({
  title,
  description,
  actions,
  eyebrow,
  className,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  eyebrow?: ReactNode;
  className?: string;
}) {
  return (
    <header className={cn("mb-8 flex flex-wrap items-end justify-between gap-x-6 gap-y-4 border-b border-ink/10 pb-6", className)}>
      <div className="min-w-0 max-w-2xl">
        {eyebrow && <div className="label mb-3 text-graphite">{eyebrow}</div>}
        <h1 className="font-wide text-[1.375rem] leading-[1.1] font-bold tracking-[-0.02em] uppercase md:text-[1.75rem]">{title}</h1>
        {description && <p className="mt-2.5 text-[0.9375rem] leading-relaxed text-graphite">{description}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </header>
  );
}

/** A titled block within a page. */
export function Section({
  title,
  description,
  actions,
  children,
  className,
  bodyClassName,
  id,
}: {
  title: string;
  description?: ReactNode;
  actions?: ReactNode;
  children: ReactNode;
  className?: string;
  /** For the body, e.g. "p-0 md:p-0" to run a list edge to edge. */
  bodyClassName?: string;
  /** Anchor for in-page links. */
  id?: string;
}) {
  return (
    <section id={id} className={cn("scroll-mt-20 rounded-lg border border-ink/10 bg-sheet lg:scroll-mt-8", className)}>
      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-ink/8 px-5 py-4 md:px-6">
        <div className="min-w-0">
          <h2 className="text-[1rem] font-semibold tracking-[-0.01em]">{title}</h2>
          {description && <p className="mt-1 text-[0.875rem] text-graphite">{description}</p>}
        </div>
        {actions}
      </div>
      <div className={cn("px-5 py-5 md:px-6", bodyClassName)}>{children}</div>
    </section>
  );
}

/** Pinned to the bottom of the page while there are unsaved changes: their status and the save actions. */
export function SaveBar({ status, children }: { status: ReactNode; children: ReactNode }) {
  return (
    <div className="sticky bottom-0 z-30 -mx-4 mt-8 -mb-16 border-t border-ink/10 bg-paper/95 px-4 py-3 backdrop-blur-md sm:-mx-6 sm:px-6 md:-mx-8 md:px-8 lg:-mx-10 lg:px-10">
      <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-2">
        <p role="status" className="mr-auto text-[0.875rem] text-graphite sm:mr-0">
          {status}
        </p>
        <div className="flex gap-2">{children}</div>
      </div>
    </div>
  );
}
