"use client";

import "lenis/dist/lenis.css";

import { MotionConfig } from "framer-motion";
import { ReactLenis } from "lenis/react";
import type { ReactNode } from "react";

/**
 * Client-side providers for the public site.
 * - Lenis: inertial smooth scrolling on the window. Lenis honours
 *   prefers-reduced-motion by default (scroll tracks input 1:1).
 * - MotionConfig: Framer Motion skips transform/layout animation for users
 *   who prefer reduced motion.
 */
export function Providers({ children }: { children: ReactNode }) {
  return (
    <ReactLenis
      root
      options={{
        lerp: 0.11,
        anchors: { offset: -16 },
        stopInertiaOnNavigate: true,
        autoRaf: true,
      }}
    >
      <MotionConfig reducedMotion="user">{children}</MotionConfig>
    </ReactLenis>
  );
}
