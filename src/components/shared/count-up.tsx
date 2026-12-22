"use client";

import { animate, useInView, useReducedMotion } from "framer-motion";
import { useEffect, useRef } from "react";

/** A number that counts up from zero, two digits, once it scrolls into view. */
export function CountUp({ value }: { value: number }) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -10% 0px" });
  const reduce = useReducedMotion();
  const text = (n: number) => String(Math.round(n)).padStart(2, "0");

  useEffect(() => {
    const el = ref.current;
    if (!el || !inView || reduce) return;
    const controls = animate(0, value, {
      duration: 1.6,
      ease: [0.16, 1, 0.3, 1],
      onUpdate: (n) => (el.textContent = text(n)),
    });
    return () => controls.stop();
  }, [inView, reduce, value]);

  // The final value is rendered on the server, so it is right without JavaScript.
  return (
    <span ref={ref} className="tabular">
      {text(value)}
    </span>
  );
}
