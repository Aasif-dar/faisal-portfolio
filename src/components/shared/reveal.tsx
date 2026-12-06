"use client";

import { motion } from "framer-motion";
import type { ComponentProps } from "react";

import { duration, ease, revealViewport } from "@/constants/motion";

type RevealProps = ComponentProps<typeof motion.div> & {
  delay?: number;
  /** Vertical travel in px. Kept small so it reads as a settle, not a slide. */
  distance?: number;
};

/** Fade-and-settle entrance for blocks of supporting content. */
export function Reveal({ delay = 0, distance = 28, children, ...props }: RevealProps) {
  return (
    <motion.div
      data-reveal
      initial={{ opacity: 0, y: distance }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={revealViewport}
      transition={{ duration: duration.slow, ease: ease.outExpo, delay }}
      {...props}
    >
      {children}
    </motion.div>
  );
}
