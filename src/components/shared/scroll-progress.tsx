"use client";

import { motion, useReducedMotion, useScroll, useSpring } from "framer-motion";

/** A 2px signal line along the top edge that fills as the page is read. */
export function ScrollProgress() {
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll();
  const smooth = useSpring(scrollYProgress, { stiffness: 260, damping: 40, restDelta: 0.001 });

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed inset-x-0 top-0 z-[55] h-0.5 origin-left bg-signal"
      style={{ scaleX: reduceMotion ? scrollYProgress : smooth }}
    />
  );
}
