"use client";

import { type MotionValue, motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { type ElementType, useRef } from "react";

type ScrollWordsProps = {
  text: string;
  as?: ElementType;
  id?: string;
  className?: string;
};

/**
 * Editorial statement whose words ink in as it scrolls through the viewport.
 * The full sentence is always real text in the DOM; only opacity is driven.
 */
export function ScrollWords({ text, as: Tag = "p", id, className }: ScrollWordsProps) {
  const ref = useRef<HTMLElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ["start 0.85", "end 0.45"],
  });
  const words = text.split(" ");

  return (
    <Tag ref={ref} id={id} className={className}>
      {words.map((word, i) => (
        <Word
          key={`${word}-${i}`}
          progress={scrollYProgress}
          range={[i / words.length, (i + 1) / words.length]}
          static={!!reduceMotion}
        >
          {word}
        </Word>
      ))}
    </Tag>
  );
}

function Word({
  children,
  progress,
  range,
  static: isStatic,
}: {
  children: string;
  progress: MotionValue<number>;
  range: [number, number];
  static: boolean;
}) {
  const opacity = useTransform(progress, range, [0.16, 1]);
  return (
    <>
      <motion.span style={{ opacity: isStatic ? 1 : opacity }}>{children}</motion.span>{" "}
    </>
  );
}
