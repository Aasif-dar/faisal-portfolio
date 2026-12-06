import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";

import { Skeleton } from "@/components/ui/skeleton";
import { cn } from "@/lib/utils";

/** Shown when a list has nothing in it yet, with the action that fills it. */
export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
  className,
}: {
  icon?: LucideIcon;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col items-center justify-center rounded-lg border border-dashed border-ink/15 px-6 py-14 text-center", className)}>
      {Icon && <Icon className="mb-4 size-6 text-graphite" aria-hidden />}
      <p className="text-[1rem] font-semibold">{title}</p>
      {description && <p className="mt-1.5 max-w-sm text-[0.9375rem] text-graphite">{description}</p>}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

export function ErrorState({ message, onRetry }: { message: string; onRetry?: () => void }) {
  return (
    <div role="alert" className="rounded-lg border border-signal/30 bg-[#fff6f3] px-5 py-4 text-[0.9375rem] text-signal-deep">
      <p>{message}</p>
      {onRetry && (
        <button type="button" onClick={onRetry} className="mt-2 font-medium underline underline-offset-4">
          Try again
        </button>
      )}
    </div>
  );
}

/** Placeholder rows while a list loads. */
export function RowsSkeleton({ rows = 6, className }: { rows?: number; className?: string }) {
  return (
    <div className={cn("divide-y divide-ink/8 rounded-lg border border-ink/10 bg-sheet", className)} aria-busy="true" aria-label="Loading">
      {Array.from({ length: rows }, (_, i) => (
        <div key={i} className="flex items-center gap-4 px-4 py-3">
          <Skeleton className="size-12 shrink-0 rounded-md bg-ink/6" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3.5 w-1/3 bg-ink/6" />
            <Skeleton className="h-3 w-1/5 bg-ink/6" />
          </div>
          <Skeleton className="hidden h-6 w-20 rounded-full bg-ink/6 sm:block" />
        </div>
      ))}
    </div>
  );
}

/** Published / Draft / Hidden, with a dot rather than a filled pill. */
export function StatusBadge({ tone, children }: { tone: "live" | "draft" | "muted" | "signal"; children: ReactNode }) {
  const dot = {
    live: "bg-live",
    draft: "bg-ink/30",
    muted: "bg-ink/20",
    signal: "bg-signal",
  }[tone];
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-ink/10 bg-paper/60 px-2.5 py-0.5 text-[0.75rem] font-medium whitespace-nowrap text-ink/80">
      <span aria-hidden className={cn("size-1.5 rounded-full", dot)} />
      {children}
    </span>
  );
}
