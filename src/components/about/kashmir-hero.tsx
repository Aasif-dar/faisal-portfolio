"use client";

import {
  type MotionValue,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import { Amiri } from "next/font/google";
import Link from "next/link";
import { type PointerEvent, useId, useRef } from "react";

import { ease } from "@/constants/motion";

import { MAP_DISTRICTS, MAP_OUTLINE, MAP_VIEWBOX } from "./kashmir-map-paths";

const naskh = Amiri({ subsets: ["arabic"], weight: "700", display: "swap" });

/** How far the map's and the word's sides drop: the extrusion, in map units. */
const DEPTH = { x: -5, y: 17 };
const WORD_DEPTH = { x: -6, y: 11 };
const LAYERS = 10;
/** The word: size and baseline in map units, tuned to the concept. */
const WORD_SIZE = 250;
const WORD_Y = 470;

const SUB = "Social media, posters and print for brands that want to be remembered.";

/**
 * About opening, full bleed: the headline on the left, a tilted, extruded map
 * of Kashmir on the right with کشمیر raised on it, and the brand's paper
 * shapes around them. Built entirely in SVG and type.
 */
export function KashmirHero({ headline }: { headline: [string, string, string] }) {
  const reduce = useReducedMotion() ?? false;
  const ref = useRef<HTMLElement>(null);

  // Pointer: the map tilts and the shapes drift against it.
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const sx = useSpring(px, { stiffness: 50, damping: 16 });
  const sy = useSpring(py, { stiffness: 50, damping: 16 });
  const tiltX = useTransform(sy, (v) => v * -8);
  const tiltY = useTransform(sx, (v) => v * 10);
  const shiftX = useTransform(sx, (v) => v * -40);
  const shiftY = useTransform(sy, (v) => v * -26);
  const counterX = useTransform(sx, (v) => v * 24);
  const counterY = useTransform(sy, (v) => v * 18);

  // Scroll: the copy lifts away faster than the map, which sinks a little.
  const { scrollYProgress } = useScroll({ target: ref, offset: ["start start", "end start"] });
  const copyY = useTransform(scrollYProgress, [0, 1], [0, -140]);
  const copyFade = useTransform(scrollYProgress, [0, 0.7], [1, 0]);
  const mapY = useTransform(scrollYProgress, [0, 1], [0, 120]);
  const mapScale = useTransform(scrollYProgress, [0, 1], [1, 0.92]);

  const onPointerMove = (e: PointerEvent<HTMLElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    px.set((e.clientX - b.left) / b.width - 0.5);
    py.set((e.clientY - b.top) / b.height - 0.5);
  };
  const onPointerLeave = () => {
    px.set(0);
    py.set(0);
  };

  const fade = (delay: number) =>
    reduce
      ? {}
      : {
          initial: { opacity: 0, y: 24, filter: "blur(8px)" },
          animate: { opacity: 1, y: 0, filter: "blur(0px)" },
          transition: { duration: 1.2, delay, ease: ease.outExpo },
        };

  return (
    <section
      ref={ref}
      aria-labelledby="about-intro-title"
      onPointerMove={onPointerMove}
      onPointerLeave={onPointerLeave}
      className="relative isolate overflow-hidden bg-paper font-body text-ink md:h-svh md:min-h-[44rem]"
    >
      <Shapes reduce={reduce} shift={[shiftX, shiftY]} counter={[counterX, counterY]} />

      <div className="page-x relative grid h-full items-center gap-12 pt-[calc(var(--header-h)+2.5rem)] pb-20 md:grid-cols-[minmax(0,0.85fr)_minmax(0,1.15fr)] md:gap-[4vw] md:pt-(--header-h) md:pb-0">
        {/* Copy */}
        <motion.div style={reduce ? undefined : { y: copyY, opacity: copyFade }} className="md:pl-[3vw]">
          <motion.p
            className="flex items-center gap-3 text-[0.8125rem] font-medium tracking-[0.18em] text-graphite uppercase"
            {...fade(0.1)}
          >
            <span className="relative flex size-2 rounded-full bg-signal text-signal motion-safe:animate-pulse-dot" />
            About
            <motion.span
              aria-hidden
              className="h-px w-14 origin-left bg-current"
              initial={reduce ? false : { scaleX: 0 }}
              animate={{ scaleX: 1 }}
              transition={{ duration: 1.4, delay: 0.5, ease: ease.outExpo }}
            />
            Srinagar
          </motion.p>

          <h1
            id="about-intro-title"
            className="mt-7 font-editorial leading-[1.02] tracking-[-0.015em] text-[clamp(3.25rem,min(6.6vw,12.5svh),9.5rem)]"
          >
            <span className="sr-only">{headline.join(" ")}</span>
            {headline.map((line, i) => (
              <span key={line} aria-hidden className="relative block w-fit">
                <span className="block overflow-hidden pb-[0.14em] -mb-[0.14em] [perspective:600px]">
                  <SplitLine text={line} delay={0.25 + i * 0.14} reduce={reduce} />
                </span>
                {i === headline.length - 1 && <Swash reduce={reduce} />}
              </span>
            ))}
          </h1>

          <motion.p
            className="mt-8 max-w-[34ch] text-[clamp(1.0625rem,1.15vw,1.375rem)] leading-[1.6] font-medium text-ink/80"
            {...fade(0.95)}
          >
            {SUB}
          </motion.p>

          <motion.div className="mt-10" {...fade(1.1)}>
            <MagneticButton reduce={reduce} />
          </motion.div>
        </motion.div>

        {/* Map */}
        <motion.div
          style={reduce ? undefined : { y: mapY, scale: mapScale }}
          className="relative w-full md:ml-auto md:max-w-[calc((100svh-var(--header-h)-3rem)*1120/720)] md:-mr-[2vw]"
        >
          <div className="aspect-[1120/720] [perspective:1600px]">
            <motion.div className="size-full" style={reduce ? undefined : { rotateX: tiltX, rotateY: tiltY }}>
              <motion.div
                className="size-full"
                animate={reduce ? undefined : { y: [0, -12, 0] }}
                transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 2.4 }}
              >
                <KashmirMap reduce={reduce} />
              </motion.div>
            </motion.div>
          </div>
        </motion.div>
      </div>

      {/* Scroll cue */}
      <motion.div
        aria-hidden
        className="absolute bottom-8 left-1/2 hidden -translate-x-1/2 flex-col items-center gap-3 text-[0.6875rem] tracking-[0.3em] text-graphite uppercase md:flex"
        {...(reduce ? {} : { initial: { opacity: 0 }, animate: { opacity: 1 }, transition: { delay: 2, duration: 1 } })}
      >
        Scroll
        <span className="relative h-12 w-px overflow-hidden bg-ink/15">
          <motion.span
            className="absolute inset-x-0 top-0 h-1/2 bg-ink"
            animate={reduce ? undefined : { y: ["-100%", "200%"] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: ease.inOutQuart }}
          />
        </span>
      </motion.div>
    </section>
  );
}

/** One headline line, letter by letter: each rises and turns up out of a mask. */
function SplitLine({ text, delay, reduce }: { text: string; delay: number; reduce: boolean }) {
  let n = 0;
  return (
    <span className="block">
      {text.split(" ").map((word, w) => (
        <span key={w} className="inline-block whitespace-nowrap">
          {Array.from(word).map((ch) => {
            const d = delay + n++ * 0.028;
            return (
              <motion.span
                key={n}
                className="inline-block origin-bottom will-change-transform"
                initial={reduce ? false : { y: "110%", rotateX: -70, opacity: 0 }}
                animate={{ y: "0%", rotateX: 0, opacity: 1 }}
                transition={{ duration: 1.1, delay: d, ease: ease.outExpo }}
              >
                {ch}
              </motion.span>
            );
          })}
          {w < text.split(" ").length - 1 && "\u00a0"}
        </span>
      ))}
    </span>
  );
}

/** A brush stroke drawn under the last line. */
function Swash({ reduce }: { reduce: boolean }) {
  return (
    <svg
      viewBox="0 0 400 24"
      preserveAspectRatio="none"
      className="absolute -bottom-[0.06em] left-0 h-[0.16em] w-full text-signal"
    >
      <motion.path
        d="M3 17 C 90 6, 210 3, 397 9"
        fill="none"
        stroke="currentColor"
        strokeWidth={5}
        strokeLinecap="round"
        vectorEffect="non-scaling-stroke"
        initial={reduce ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 1.3, delay: 1.25, ease: ease.outExpo }}
      />
    </svg>
  );
}

/** Ink pill that leans toward the cursor; the signal fill wipes in on hover. */
function MagneticButton({ reduce }: { reduce: boolean }) {
  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 220, damping: 14, mass: 0.6 });
  const sy = useSpring(y, { stiffness: 220, damping: 14, mass: 0.6 });

  const onMove = (e: PointerEvent<HTMLAnchorElement>) => {
    if (reduce || e.pointerType !== "mouse") return;
    const b = e.currentTarget.getBoundingClientRect();
    x.set((e.clientX - b.left - b.width / 2) * 0.3);
    y.set((e.clientY - b.top - b.height / 2) * 0.3);
  };
  const onLeave = () => {
    x.set(0);
    y.set(0);
  };

  return (
    <motion.span className="inline-block" style={{ x: sx, y: sy }}>
      <Link
        href="/work"
        onPointerMove={onMove}
        onPointerLeave={onLeave}
        className="group relative isolate inline-flex h-[clamp(3.5rem,4.2vw,4.75rem)] items-center gap-4 overflow-hidden rounded-full bg-ink pr-2 pl-8 text-[clamp(1.0625rem,1.2vw,1.375rem)] font-semibold text-paper"
      >
        <span
          aria-hidden
          className="absolute inset-0 -z-10 origin-left scale-x-0 rounded-full bg-signal transition-transform duration-700 ease-out-expo group-hover:scale-x-100 group-focus-visible:scale-x-100"
        />
        See my work
        <span className="grid aspect-square h-[calc(100%-1rem)] place-items-center overflow-hidden rounded-full bg-paper text-ink">
          <ArrowUpRight
            aria-hidden
            className="size-[45%] transition-transform duration-500 ease-out-expo group-hover:rotate-45"
          />
        </span>
      </Link>
    </motion.span>
  );
}

/** The paper shapes behind the hero, each on its own slow loop. */
function Shapes({
  reduce,
  shift,
  counter,
}: {
  reduce: boolean;
  shift: [MotionValue<number>, MotionValue<number>];
  counter: [MotionValue<number>, MotionValue<number>];
}) {
  const enter = (delay: number, from: Record<string, number>) =>
    reduce
      ? {}
      : {
          initial: from,
          animate: { opacity: 1, scale: 1, rotate: 0, y: 0 },
          transition: { duration: 1.6, delay, ease: ease.outExpo },
        };

  return (
    <div aria-hidden className="pointer-events-none absolute inset-0 -z-10">
      {/* Pale disc, top right, breathing */}
      <motion.div className="absolute -top-[22vw] right-[6vw] md:-top-[16vw]" style={{ x: shift[0], y: shift[1] }}>
        <motion.div
          className="size-[62vw] rounded-full bg-paper-deep md:size-[34vw]"
          {...enter(0, { opacity: 0, scale: 0.6 })}
        >
          <motion.div
            className="size-full rounded-full ring-1 ring-ink/5"
            animate={reduce ? undefined : { scale: [1, 1.035, 1] }}
            transition={{ duration: 9, repeat: Infinity, ease: "easeInOut" }}
          />
        </motion.div>
      </motion.div>

      {/* Signal half-disc, bottom left */}
      <motion.div
        className="absolute -bottom-[9vw] -left-[5vw] size-[30vw] md:-bottom-[6.5vw] md:-left-[3vw] md:size-[11vw]"
        style={{ x: counter[0], y: counter[1] }}
      >
        <motion.div className="size-full rounded-full bg-signal" {...enter(0.9, { opacity: 0, y: 120 })} />
      </motion.div>

      {/* Triangle, floating */}
      <motion.div
        className="absolute top-[58%] right-[10%] w-6 md:top-[16%] md:right-auto md:left-[46%] md:w-[2.6vw]"
        {...enter(0.6, { opacity: 0, scale: 0.2, rotate: -140 })}
      >
        <motion.svg
          viewBox="0 0 116 162"
          className="w-full text-signal"
          animate={reduce ? undefined : { y: [0, -16, 0], rotate: [0, 12, 0] }}
          transition={{ duration: 7, repeat: Infinity, ease: "easeInOut", delay: 1.8 }}
        >
          <polygon points="94,0 116,135 0,97" fill="currentColor" />
        </motion.svg>
      </motion.div>

      {/* Two diamonds, drawn then turning slowly */}
      <div className="absolute right-[13vw] bottom-[5vh] hidden w-[8vw] md:block">
        <motion.svg
          viewBox="0 0 330 200"
          className="w-full overflow-visible"
          animate={reduce ? undefined : { rotate: [0, 4, 0, -4, 0] }}
          transition={{ duration: 16, repeat: Infinity, ease: "easeInOut" }}
        >
          {[100, 230].map((cx, i) => (
            <motion.rect
              key={cx}
              x={cx - 66}
              y={34}
              width={132}
              height={132}
              fill="none"
              stroke="currentColor"
              strokeWidth={3}
              transform={`rotate(45 ${cx} 100)`}
              initial={reduce ? false : { pathLength: 0, opacity: 0 }}
              animate={{ pathLength: 1, opacity: 1 }}
              transition={{ duration: 1.8, delay: 1.2 + i * 0.25, ease: ease.outExpo }}
            />
          ))}
        </motion.svg>
      </div>
    </div>
  );
}

/** The extruded map with its districts and the raised word. */
function KashmirMap({ reduce }: { reduce: boolean }) {
  const { width, height } = MAP_VIEWBOX;
  const layers = Array.from({ length: LAYERS }, (_, i) => (i + 1) / LAYERS).reverse();
  const id = useId().replace(/:/g, "");
  const shadow = `map-shadow-${id}`;
  const face = `word-face-${id}`;
  const sheen = `word-sheen-${id}`;
  const clip = `districts-clip-${id}`;

  return (
    <motion.svg
      viewBox={`0 0 ${width} ${height}`}
      className="size-full overflow-visible"
      role="img"
      aria-label="Map of Kashmir with the word Kashmir written in Urdu"
      initial={reduce ? false : { opacity: 0, y: 60, scale: 0.94 }}
      animate={{ opacity: 1, y: 0, scale: 1 }}
      transition={{ duration: 1.6, delay: 0.2, ease: ease.outExpo }}
    >
      <defs>
        <filter id={shadow} x="-10%" y="-10%" width="125%" height="135%">
          <feDropShadow dx="-14" dy="26" stdDeviation="20" floodColor="#111110" floodOpacity="0.24" />
        </filter>
        <linearGradient id={face} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#fbf6ec" />
          <stop offset="1" stopColor="#ecdcc2" />
        </linearGradient>
        {/* A band of light that sweeps across the word now and then */}
        <linearGradient id={sheen} gradientUnits="userSpaceOnUse" x1={0} y1={0} x2={260} y2={-120}>
          <stop offset="0" stopColor="#fff" stopOpacity="0" />
          <stop offset="0.5" stopColor="#fff" stopOpacity="0.85" />
          <stop offset="1" stopColor="#fff" stopOpacity="0" />
          {!reduce && (
            <animateTransform
              attributeName="gradientTransform"
              type="translate"
              values="-300 0; 1200 0; 1200 0"
              keyTimes="0; 0.4; 1"
              dur="6s"
              begin="3s"
              repeatCount="indefinite"
            />
          )}
        </linearGradient>
        <clipPath id={clip}>
          <motion.rect
            x={0}
            y={0}
            height={height}
            initial={reduce ? false : { width: 0 }}
            animate={{ width }}
            transition={{ duration: 2.2, delay: 0.9, ease: ease.outExpo }}
          />
        </clipPath>
      </defs>

      <g filter={`url(#${shadow})`}>
        {/* The side: copies stepping down to full depth once the map has landed */}
        {layers.map((t) => (
          <motion.path
            key={t}
            d={MAP_OUTLINE}
            fill="color-mix(in oklab, var(--color-signal) 55%, var(--color-signal-deep))"
            initial={reduce ? false : { x: 0, y: 0 }}
            animate={{ x: DEPTH.x * t, y: DEPTH.y * t }}
            transition={{ duration: 1.2, delay: 0.75, ease: ease.outExpo }}
          />
        ))}
        <path d={MAP_OUTLINE} className="fill-ink-soft" />
      </g>
      <g clipPath={`url(#${clip})`}>
        <path d={MAP_DISTRICTS} fillRule="evenodd" className="fill-paper/30" />
      </g>

      {/* کشمیر, raised */}
      <motion.g
        style={{ transformBox: "fill-box", transformOrigin: "center" }}
        initial={reduce ? false : { opacity: 0, scale: 0.6, rotate: -18 }}
        animate={{ opacity: 1, scale: 1, rotate: 0 }}
        transition={{ duration: 1.4, delay: 1.05, ease: ease.outExpo }}
      >
        <g transform="rotate(-6 541 405)" className={naskh.className}>
          {layers.map((t) => (
            <motion.g
              key={t}
              initial={reduce ? false : { x: 0, y: 0 }}
              animate={{ x: WORD_DEPTH.x * t, y: WORD_DEPTH.y * t }}
              transition={{ duration: 1, delay: 1.5, ease: ease.outExpo }}
            >
              <text
                x={541}
                y={WORD_Y}
                textAnchor="middle"
                fontSize={WORD_SIZE}
                fill={t > 0.5 ? "var(--color-signal-deep)" : "var(--color-signal)"}
                aria-hidden
              >
                کشمیر
              </text>
            </motion.g>
          ))}
          <text x={541} y={WORD_Y} textAnchor="middle" fontSize={WORD_SIZE} fill={`url(#${face})`} aria-hidden>
            کشمیر
          </text>
          <text x={541} y={WORD_Y} textAnchor="middle" fontSize={WORD_SIZE} fill={`url(#${sheen})`} aria-hidden>
            کشمیر
          </text>
        </g>
      </motion.g>
    </motion.svg>
  );
}
