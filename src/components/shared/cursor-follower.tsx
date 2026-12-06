"use client";

import { AnimatePresence, motion, useMotionValue, useSpring } from "framer-motion";
import { useEffect, useState } from "react";

import { ease } from "@/constants/motion";
import { FINE_POINTER, useMediaQuery } from "@/hooks/use-media-query";

/**
 * Contextual cursor label. Any element with `data-cursor="View"` shows a
 * signal-coloured disc carrying that label while hovered. The native cursor
 * stays visible — this is an enhancement, not a replacement. Mouse/trackpad
 * only.
 */
export function CursorFollower() {
  const enabled = useMediaQuery(FINE_POINTER);
  const [label, setLabel] = useState<string | null>(null);

  const x = useMotionValue(-200);
  const y = useMotionValue(-200);
  const sx = useSpring(x, { stiffness: 520, damping: 42, mass: 0.5 });
  const sy = useSpring(y, { stiffness: 520, damping: 42, mass: 0.5 });

  useEffect(() => {
    if (!enabled) return;

    let lastX = -200;
    let lastY = -200;
    let frame = 0;

    const resolve = (target: Element | null) => {
      const host = target?.closest<HTMLElement>("[data-cursor]");
      setLabel(host?.dataset.cursor ?? null);
    };

    const onMove = (event: PointerEvent) => {
      if (event.pointerType !== "mouse") return;
      lastX = event.clientX;
      lastY = event.clientY;
      x.set(lastX);
      y.set(lastY);
      resolve(event.target as Element | null);
    };

    // Content moves under a still pointer while scrolling: re-resolve.
    const onScroll = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => resolve(document.elementFromPoint(lastX, lastY)));
    };

    const onLeave = () => setLabel(null);

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("scroll", onScroll, { passive: true });
    document.documentElement.addEventListener("pointerleave", onLeave);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("scroll", onScroll);
      document.documentElement.removeEventListener("pointerleave", onLeave);
    };
  }, [enabled, x, y]);

  if (!enabled) return null;

  return (
    <motion.div
      aria-hidden
      className="pointer-events-none fixed top-0 left-0 z-[80]"
      style={{ x: sx, y: sy }}
    >
      <AnimatePresence>
        {label && (
          <motion.div
            key="cursor"
            className="grid size-16 -translate-x-1/2 -translate-y-1/2 place-items-center rounded-full bg-signal text-[0.6875rem] font-medium tracking-[0.06em] text-ink uppercase"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ duration: 0.4, ease: ease.outExpo }}
          >
            {label}
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
