"use client";

import { motion, type MotionValue, useReducedMotion, useScroll, useTransform } from "framer-motion";
import { Children, cloneElement, isValidElement, type ReactElement, type ReactNode, useRef } from "react";

import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";

/**
 * Opening of the inner pages, in the homepage's voice: a small label and
 * count, the title in wide caps rising word by word out of a soft blur, a
 * hairline drawn across the page, and the introduction fading in under it.
 * On scroll the title lines drift apart and the block eases away.
 */
export function PageHero({
  id,
  label,
  meta,
  lines,
  intro,
  size = "lg",
}: {
  id: string;
  label: string;
  /** Small text on the right of the label line, e.g. a count. */
  meta?: ReactNode;
  lines: ReactNode[];
  intro?: ReactNode;
  /** "md" for long titles such as a name. */
  size?: "lg" | "md";
}) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLElement>(null);
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const titleY = useTransform(scrollYProgress, [0, 1], ["0%", "-18%"]);
  const titleOpacity = useTransform(scrollYProgress, [0, 0.9], [1, 0.25]);
  const introY = useTransform(scrollYProgress, [0, 1], ["0%", "-40%"]);

  const fade = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 12 },
          animate: { opacity: 1, y: 0 },
          transition: { duration: 1, delay, ease: ease.outExpo },
        };

  // One running word count across lines, so the stagger flows through the title.
  const counter = { n: 0 };

  return (
    <header ref={ref} className="page-container pt-[calc(var(--header-h)+clamp(2.5rem,6vw,5.5rem))]">
      <motion.div {...fade(0.1)} className="label flex items-baseline justify-between gap-6 text-graphite">
        <p className="flex items-center gap-2.5">
          <span aria-hidden className="relative flex size-1.5">
            {!reduce && (
              <span className="absolute inset-0 animate-ping rounded-full bg-signal opacity-60 [animation-duration:2.4s]" />
            )}
            <span className="relative size-1.5 rounded-full bg-signal" />
          </span>
          ({label})
        </p>
        {meta && <p className="tabular">{meta}</p>}
      </motion.div>

      <motion.h1
        id={id}
        style={reduce ? undefined : { y: titleY, opacity: titleOpacity }}
        className={cn(
          "mt-[clamp(1.5rem,3vw,2.75rem)] font-wide font-extrabold tracking-[-0.035em] uppercase",
          size === "lg" ? "text-[clamp(2.75rem,10.4vw,10.5rem)]" : "text-[clamp(2rem,5.6vw,5.75rem)]",
          // After the size: merging a font size would otherwise drop it.
          "leading-[0.92]",
        )}
      >
        {lines.map((line, i) => (
          <Line key={i} index={i} progress={scrollYProgress} reduce={reduce}>
            {words(line, counter, reduce)}
          </Line>
        ))}
      </motion.h1>

      <motion.span
        aria-hidden
        className="mt-[clamp(2rem,4.5vw,4rem)] block h-px origin-left bg-ink"
        initial={reduce ? false : { scaleX: 0 }}
        animate={{ scaleX: 1 }}
        transition={{ duration: 1.6, delay: 0.45, ease: ease.outExpo }}
      />

      {intro && (
        <motion.div style={reduce ? undefined : { y: introY }} className="grid-12 mt-5">
          <motion.div
            {...fade(0.8)}
            className="col-span-4 max-w-[46ch] text-lead text-graphite md:col-span-5 md:col-start-8"
          >
            {intro}
          </motion.div>
        </motion.div>
      )}
    </header>
  );
}

/** One title line; on scroll, even lines drift left and odd lines right. */
function Line({
  index,
  progress,
  reduce,
  children,
}: {
  index: number;
  progress: MotionValue<number>;
  reduce: boolean;
  children: ReactNode;
}) {
  const x = useTransform(progress, [0, 1], ["0%", index % 2 === 0 ? "-6%" : "6%"]);
  return (
    <motion.span className="block" style={reduce ? undefined : { x }}>
      {children}
    </motion.span>
  );
}

/** Split a line's text into words that each rise from a mask, out of a blur. */
function words(node: ReactNode, counter: { n: number }, reduce: boolean): ReactNode {
  if (typeof node === "string") {
    const parts = node.split(" ");
    return parts.map((word, i) => {
      const n = counter.n++;
      return (
        <span key={`${n}-${word}`}>
          <span className="-mx-[0.06em] -mb-[0.12em] inline-block overflow-hidden px-[0.06em] pb-[0.12em] align-bottom">
            <motion.span
              className="inline-block will-change-transform"
              initial={reduce ? false : { y: "105%", rotate: 4, filter: "blur(10px)", opacity: 0 }}
              animate={{ y: "0%", rotate: 0, filter: "blur(0px)", opacity: 1 }}
              transition={{ duration: 1.3, delay: 0.2 + n * 0.07, ease: ease.outExpo }}
            >
              {word}
            </motion.span>
          </span>
          {i < parts.length - 1 && " "}
        </span>
      );
    });
  }
  if (isValidElement<{ children?: ReactNode }>(node)) {
    const kids = Children.map(node.props.children, (child) => words(child, counter, reduce));
    return cloneElement(node as ReactElement<{ children?: ReactNode }>, undefined, kids);
  }
  return node;
}
