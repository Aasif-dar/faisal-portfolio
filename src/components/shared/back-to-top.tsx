"use client";

import { ArrowUp } from "lucide-react";
import { useLenis } from "lenis/react";

import { cn } from "@/lib/utils";

/** Smooth-scrolls to the top, then moves focus to the skip-link target. */
export function BackToTop({ className }: { className?: string }) {
  const lenis = useLenis();

  const toTop = () => {
    const focusMain = () => document.getElementById("main")?.focus({ preventScroll: true });
    if (lenis) {
      lenis.scrollTo(0, { duration: 1.6, onComplete: focusMain });
    } else {
      window.scrollTo({ top: 0 });
      focusMain();
    }
  };

  return (
    <button
      type="button"
      onClick={toTop}
      className={cn("group inline-flex items-center gap-3 text-left", className)}
    >
      <span className="grid size-12 place-items-center rounded-full border border-current/30 transition-colors duration-300 group-hover:border-current group-hover:bg-paper group-hover:text-ink">
        <ArrowUp aria-hidden className="size-4 transition-transform duration-500 ease-out-expo group-hover:-translate-y-0.5" />
      </span>
      <span className="label">Back to top</span>
    </button>
  );
}
