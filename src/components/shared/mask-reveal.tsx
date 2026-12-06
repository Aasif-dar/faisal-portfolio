"use client";

import { motion, useInView } from "framer-motion";
import { type ElementType, type ReactNode, useRef } from "react";

import { duration, ease, revealViewport, stagger as staggerTokens } from "@/constants/motion";
import { cn } from "@/lib/utils";

type MaskRevealProps = {
  /** Each entry is one masked line. Line breaks are explicit and art-directed. */
  lines: ReactNode[];
  as?: ElementType;
  id?: string;
  className?: string;
  lineClassName?: string;
  delay?: number;
  stagger?: number;
};

/**
 * Line-by-line masked reveal for headings: each line slides up from behind an
 * overflow mask once the block scrolls into view.
 * Adapted from the 21st.dev "Text Reveal (Mask)" pattern (soralabs), using
 * explicit lines instead of runtime measurement.
 */
export function MaskReveal({
  lines,
  as: Tag = "h2",
  id,
  className,
  lineClassName,
  delay = 0,
  stagger = staggerTokens.line,
}: MaskRevealProps) {
  const ref = useRef<HTMLElement>(null);
  const inView = useInView(ref, revealViewport);

  return (
    <Tag ref={ref} id={id} className={className}>
      {lines.map((line, i) => (
        <span
          key={i}
          className={cn(
            "mx-[-0.08em] mb-[-0.12em] block overflow-hidden px-[0.08em] pb-[0.12em]",
            lineClassName,
          )}
        >
          <motion.span
            data-reveal
            className="block will-change-transform"
            initial={{ y: "112%", rotate: 2 }}
            animate={inView ? { y: "0%", rotate: 0 } : undefined}
            transition={{ duration: duration.reveal, ease: ease.outExpo, delay: delay + i * stagger }}
          >
            {line}
          </motion.span>
        </span>
      ))}
    </Tag>
  );
}
