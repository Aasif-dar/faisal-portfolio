"use client";

import {
  motion,
  type MotionValue,
  useAnimationFrame,
  useMotionValue,
  useReducedMotion,
  useSpring,
  useTransform,
} from "framer-motion";
import { Box, BookOpenText, Image as ImageIcon, Megaphone, Palette, Printer, type LucideIcon } from "lucide-react";
import Image from "next/image";
import { type PointerEvent, type ReactNode, useRef } from "react";

import { ease } from "@/constants/motion";

function InstagramGlyph(props: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.75} aria-hidden {...props}>
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4.2" />
      <circle cx="17.4" cy="6.6" r="0.9" fill="currentColor" stroke="none" />
    </svg>
  );
}

type Pill = { label: string; icon: LucideIcon | typeof InstagramGlyph };

const PILLS: Pill[] = [
  { label: "Packaging Design", icon: Box },
  { label: "Social Media Creatives", icon: InstagramGlyph },
  { label: "Poster Design", icon: ImageIcon },
  { label: "Print Design", icon: Printer },
  { label: "Brand Identity", icon: Palette },
  { label: "Banners & Brochures", icon: BookOpenText },
  { label: "Marketing Collateral", icon: Megaphone },
];

/*
 * The orbit, in % of the square stage (cqw): an ellipse around the head,
 * tilted, that the pills ride. Behind the portrait on the far side, in front
 * on the near side.
 */
const ORBIT = { cx: 50, cy: 41, rx: 74, ry: 16 };
const TILT = (-9 * Math.PI) / 180;
/** One lap, in ms. */
const LAP = 52000;
/** Server and browser print long floats differently; rounding keeps hydration in step. */
const round = (v: number) => Math.round(v * 1000) / 1000;

const ROLE = "A Visual Communication Designer from Kashmir.";
const PITCH = "Creating bold visuals, distinctive packaging and impactful designs for digital and print.";

/**
 * About, second screen: the portrait on a signal disc with the disciplines
 * orbiting it, the name in a display serif and a short introduction.
 */
export function AboutHero({ name, headingLevel: Heading = "h2" }: { name: string; headingLevel?: "h1" | "h2" }) {
  const reduce = useReducedMotion() ?? false;

  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 60, damping: 18 });
  const sy = useSpring(py, { stiffness: 60, damping: 18 });
  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const r = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - r.left) / r.width - 0.5);
    py.set((e.clientY - r.top) / r.height - 0.5);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  // The orbit's clock; it stops while a pill is hovered.
  const time = useMotionValue(0);
  const paused = useRef(false);
  useAnimationFrame((_, delta) => {
    if (!reduce && !paused.current) time.set(time.get() + delta);
  });
  const phase = useTransform(time, (t) => (t / LAP) * Math.PI * 2);

  const inView = (delay: number, from: Record<string, number | string> = { opacity: 0, y: 24 }) =>
    reduce
      ? {}
      : {
          initial: { ...from, filter: "blur(8px)" },
          whileInView: { opacity: 1, x: 0, y: 0, scale: 1, rotate: 0, filter: "blur(0px)" },
          viewport: { once: true, amount: 0.3 },
          transition: { duration: 1.3, delay, ease: ease.outExpo },
        };

  return (
    <section
      aria-labelledby="about-title"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative isolate overflow-hidden bg-ink font-body text-paper md:h-svh md:min-h-[46rem]"
    >
      {/* Background shapes */}
      <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
        <div className="absolute -bottom-[20vw] -left-[14vw] size-[42vw] rounded-full bg-ink-soft" />
        <div className="absolute top-[12%] -right-[18vw] size-[44vw] rounded-full bg-ink-soft" />
        <Drift x={sx} y={sy} depth={-30} className="absolute -top-[6vw] right-[8vw]">
          <motion.div className="size-[14vw] rounded-full bg-signal" {...inView(0.2, { opacity: 0, scale: 0.3 })} />
        </Drift>
        <Drift x={sx} y={sy} depth={-24} className="absolute top-[16%] left-[6vw] w-[3vw] min-w-7">
          <motion.svg
            viewBox="0 0 175 178"
            className="w-full text-signal"
            {...inView(0.4, { opacity: 0, scale: 0.3, rotate: -120 })}
          >
            <motion.polygon
              points="44,0 175,107 0,178"
              fill="currentColor"
              animate={reduce ? undefined : { y: [0, -12, 0], rotate: [0, 8, 0] }}
              transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1.7 }}
            />
          </motion.svg>
        </Drift>
        {/* Warm glow behind the portrait */}
        <div className="absolute bottom-0 left-1/2 hidden h-[70%] w-[60vw] -translate-x-1/2 bg-[radial-gradient(closest-side,color-mix(in_oklab,var(--color-signal)_22%,transparent),transparent)] md:block" />
      </div>

      {/* Corner label */}
      <motion.p
        className="page-x absolute top-[calc(var(--header-h)+1.5rem)] left-0 hidden items-center gap-4 text-[0.8125rem] font-medium tracking-[0.18em] text-paper/70 uppercase md:flex"
        {...inView(0.3, { opacity: 0, x: -12 })}
      >
        <span className="size-2 rounded-full bg-signal text-signal motion-safe:animate-pulse-dot" />
        About
        <span className="h-px w-16 bg-paper/30" />
        Who I am
      </motion.p>

      {/* Stage: disc, portrait and the orbit */}
      <div className="@container relative mx-auto aspect-square w-[min(100%,34rem)] md:absolute md:bottom-0 md:left-1/2 md:h-[88%] md:w-auto md:-translate-x-1/2">
        <Drift x={sx} y={sy} depth={10} className="absolute inset-0">
          <motion.div
            className="absolute top-[33%] left-[11%] size-[78%] rounded-full bg-linear-to-br from-signal to-signal-deep"
            {...inView(0.1, { opacity: 0, scale: 0.4 })}
          />
        </Drift>

        <OrbitLine side="back" reduce={reduce} />

        <Drift x={sx} y={sy} depth={16} className="absolute inset-0 z-10">
          <motion.div
            className="absolute inset-0 [mask-image:linear-gradient(to_bottom,#000_72%,transparent_99%)]"
            {...inView(0.35, { opacity: 0, y: "8%" })}
          >
            <Image
              src="/images/about/faisal-cutout.png"
              alt={`Portrait of ${name}`}
              width={1400}
              height={1401}
              sizes="(min-width: 768px) 46vw, 92vw"
              className="size-full object-contain object-bottom"
            />
          </motion.div>
        </Drift>

        <OrbitLine side="front" reduce={reduce} />

        <ul
          aria-label="What I design"
          className="hidden md:block"
          onPointerEnter={() => (paused.current = true)}
          onPointerLeave={() => (paused.current = false)}
        >
          {PILLS.map((pill, i) => (
            <OrbitPill key={pill.label} pill={pill} index={i} phase={phase} reduce={reduce} />
          ))}
        </ul>
      </div>

      {/* Name */}
      <Heading
        id="about-title"
        className="page-container relative z-20 mt-2 font-editorial leading-[0.92] md:absolute md:bottom-[9svh] md:left-0 md:mt-0 md:w-auto md:max-w-none"
      >
        {/* Triggered here: the masked lines themselves start fully clipped, so never "in view". */}
        <motion.span className="block" initial={reduce ? false : "hidden"} whileInView="show" viewport={{ once: true }}>
          <Mask delay={0.6}>
            <span className="block text-[clamp(2.75rem,min(5.6vw,10svh),6.5rem)]">I’m</span>
          </Mask>
          <span className="sr-only"> </span>
          <span className="block text-[clamp(4rem,min(9.4vw,17svh),11rem)] text-signal">
            <Letters text={name} delay={0.75} />
          </span>
        </motion.span>
      </Heading>

      {/* Introduction */}
      <div className="page-container relative z-20 pt-6 pb-14 md:absolute md:right-0 md:bottom-[10svh] md:w-[min(34vw,32rem)] md:max-w-none md:p-0 md:pr-(--page-x)">
        <motion.p className="text-[clamp(1.0625rem,1.15vw,1.3125rem)] leading-[1.6] text-paper/85" {...inView(0.9)}>
          {ROLE} {PITCH}
        </motion.p>
        <motion.p
          className="mt-7 flex items-center gap-4 text-[clamp(1.125rem,1.25vw,1.4375rem)] font-semibold"
          {...inView(1.05, { opacity: 0, x: -12 })}
        >
          <span aria-hidden className="h-10 w-0.75 shrink-0 bg-signal" />
          <span>
            Let’s make something <span className="text-signal">memorable.</span>
          </span>
        </motion.p>

        {/* Phones: the disciplines as a grid */}
        <ul aria-label="What I design" className="mt-10 grid grid-cols-2 gap-3 md:hidden">
          {PILLS.map(({ label, icon: Icon }) => (
            <li
              key={label}
              className="flex min-h-14 items-center gap-3 rounded-full border border-signal px-4 text-[0.875rem] leading-tight"
            >
              <Icon aria-hidden className="size-5 shrink-0 text-signal" />
              <span>{label}</span>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

/** Half of the orbit's hairline: the far half behind the portrait, the near half over it. */
function OrbitLine({ side, reduce }: { side: "back" | "front"; reduce: boolean }) {
  const { cx, cy, rx, ry } = ORBIT;
  const tilt = (TILT * 180) / Math.PI;
  return (
    <svg
      aria-hidden
      viewBox="0 0 100 100"
      className={`pointer-events-none absolute inset-0 hidden size-full overflow-visible md:block ${side === "front" ? "z-[15]" : "z-[5]"}`}
    >
      <g transform={`rotate(${tilt} ${cx} ${cy})`}>
        <clipPath id={`orbit-${side}`}>
          <rect x={-100} width={300} y={side === "front" ? cy : cy - 100} height={100} />
        </clipPath>
        <motion.ellipse
          cx={cx}
          cy={cy}
          rx={rx}
          ry={ry}
          fill="none"
          stroke="currentColor"
          strokeWidth={1}
          vectorEffect="non-scaling-stroke"
          className={side === "front" ? "text-paper/40" : "text-paper/20"}
          clipPath={`url(#orbit-${side})`}
          initial={reduce ? false : { pathLength: 0 }}
          whileInView={{ pathLength: 1 }}
          viewport={{ once: true }}
          transition={{ duration: 2.4, delay: 0.2, ease: ease.outExpo }}
        />
      </g>
    </svg>
  );
}

function OrbitPill({
  pill,
  index,
  phase,
  reduce,
}: {
  pill: Pill;
  index: number;
  phase: MotionValue<number>;
  reduce: boolean;
}) {
  const offset = (index / PILLS.length) * Math.PI * 2 + 0.35;
  const angle = useTransform(phase, (p) => p + offset);
  // Point on the ellipse, then tilted with it.
  const ex = useTransform(angle, (a) => Math.cos(a) * ORBIT.rx);
  const ey = useTransform(angle, (a) => Math.sin(a) * ORBIT.ry);
  const x = useTransform([ex, ey], ([a, b]: number[]) => `${round(a * Math.cos(TILT) - b * Math.sin(TILT))}cqw`);
  const y = useTransform([ex, ey], ([a, b]: number[]) => `${round(a * Math.sin(TILT) + b * Math.cos(TILT))}cqw`);
  // Near side (bottom of the ellipse) is bigger, brighter and over the portrait.
  const near = useTransform(angle, (a) => (Math.sin(a) + 1) / 2);
  const scale = useTransform(near, (n) => round(0.8 + 0.22 * n));
  const opacity = useTransform(near, (n) => round(0.35 + 0.65 * n));
  const zIndex = useTransform(near, (n) => (n > 0.5 ? 20 : 4));
  const Icon = pill.icon;

  return (
    <motion.li className="absolute" style={{ left: `${ORBIT.cx}%`, top: `${ORBIT.cy}%`, x, y, scale, opacity, zIndex }}>
      <motion.div
        className="group flex -translate-x-1/2 -translate-y-1/2 items-center gap-3 rounded-full border border-signal/80 bg-ink/85 py-3 pr-6 pl-4 text-[clamp(0.8125rem,0.9vw,1.0625rem)] whitespace-nowrap shadow-[0_10px_40px_-12px_rgba(0,0,0,0.8)] backdrop-blur-sm transition-colors duration-500 hover:border-signal hover:bg-signal"
        initial={reduce ? false : { opacity: 0, scale: 0.5 }}
        whileInView={{ opacity: 1, scale: 1 }}
        viewport={{ once: true }}
        transition={{ duration: 1.1, delay: 0.5 + index * 0.08, ease: ease.outExpo }}
      >
        <Icon
          aria-hidden
          className="size-[1.4em] shrink-0 text-signal transition-[color,rotate] duration-500 ease-out-expo group-hover:-rotate-12 group-hover:text-paper"
        />
        {pill.label}
      </motion.div>
    </motion.li>
  );
}

/** Moves its children a little with the pointer; negative depth moves against it. */
function Drift({
  x,
  y,
  depth,
  className,
  children,
}: {
  x: MotionValue<number>;
  y: MotionValue<number>;
  depth: number;
  className?: string;
  children: ReactNode;
}) {
  const tx = useTransform(x, (v) => v * depth);
  const ty = useTransform(y, (v) => v * depth);
  return (
    <motion.div style={{ x: tx, y: ty }} className={className}>
      {children}
    </motion.div>
  );
}

function Mask({ delay, children }: { delay: number; children: ReactNode }) {
  return (
    <span className="block overflow-hidden pb-[0.08em]">
      <motion.span
        className="block"
        variants={{ hidden: { y: "110%" }, show: { y: "0%" } }}
        transition={{ duration: 1.2, delay, ease: ease.outExpo }}
      >
        {children}
      </motion.span>
    </span>
  );
}

function Letters({ text, delay }: { text: string; delay: number }) {
  return (
    <span className="inline-flex overflow-hidden pb-[0.1em]">
      <span className="sr-only">{text}</span>
      {Array.from(text).map((ch, i) => (
        <motion.span
          key={i}
          aria-hidden
          className="inline-block"
          variants={{ hidden: { y: "105%", rotate: 8 }, show: { y: "0%", rotate: 0 } }}
          transition={{ duration: 1.1, delay: delay + i * 0.06, ease: ease.outExpo }}
        >
          {ch}
        </motion.span>
      ))}
    </span>
  );
}
