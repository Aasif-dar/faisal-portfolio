"use client";

import {
  motion,
  useAnimationFrame,
  useInView,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  useVelocity,
  type Variants,
} from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useMemo, useRef, type CSSProperties, type PointerEvent } from "react";

import { ease, revealViewport } from "@/constants/motion";
import { imageLoader } from "@/lib/cloudinary-url";
import type { Client } from "@/types";

/* ───────────────────────── helpers ───────────────────────── */

const pad = (n: number) => String(n).padStart(2, "0");

/** Wraps v into [min, max) so the marquee loops forever without a jump. */
const wrap = (min: number, max: number, v: number) => {
  const range = max - min;
  return ((((v - min) % range) + range) % range) + min;
};

/**
 * Optical sizing: every logo covers about the same area. Square-ish marks fill
 * the slot's height; wide wordmarks get shorter as they get wider.
 */
function logoBox(width: number, height: number): CSSProperties {
  const ratio = width / height;
  const h = Math.min(1, 1.1 / Math.sqrt(ratio));
  return {
    height: `calc(var(--logo-h) * ${h.toFixed(3)})`,
    width: `calc(var(--logo-h) * ${(h * ratio).toFixed(3)})`,
  };
}

/** Soft fade on both edges so logos glide in and out instead of being cut off. */
const edgeMask: CSSProperties = {
  maskImage: "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)",
  WebkitMaskImage: "linear-gradient(to right, transparent, #000 10%, #000 90%, transparent)",
};

/* ───────────────────────── motion ───────────────────────── */

const header: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.08 } },
};
const rise: Variants = {
  hidden: { opacity: 0, y: 24, filter: "blur(6px)" },
  shown: { opacity: 1, y: 0, filter: "blur(0px)", transition: { duration: 1.1, ease: ease.outExpo } },
};
const rule: Variants = {
  hidden: { scaleX: 0 },
  shown: { scaleX: 1, transition: { duration: 1.4, ease: ease.outExpo } },
};
const rowReveal: Variants = {
  hidden: { opacity: 0, x: 60 },
  shown: (i: number) => ({
    opacity: 1,
    x: 0,
    transition: { duration: 1.4, delay: 0.15 + i * 0.12, ease: ease.outExpo },
  }),
};

/* ───────────────────────── section ───────────────────────── */

/**
 * "Selected clients": the brands' own logos, cut from Faisal's artwork, in
 * their original colours on a warm-white band. They drift past in two
 * counter-moving rows that speed up with scroll and ease to a stop on hover.
 * A logo with published work opens its project.
 */
export function ClientStrip({ clients }: { clients: Client[] }) {
  const reduce = useReducedMotion();

  // Two counter-moving rows once there are enough logos; one row otherwise.
  const rows = useMemo(() => {
    if (clients.length < 8) return [clients];
    const mid = Math.ceil(clients.length / 2);
    return [clients.slice(0, mid), clients.slice(mid)];
  }, [clients]);

  return (
    <section
      aria-labelledby="clients-title"
      className="relative overflow-hidden border-y border-ink/10 bg-sheet [--logo-h:2.4rem] md:[--logo-h:2.8rem] lg:[--logo-h:clamp(3rem,3.4vw,3.75rem)]"
    >
      {/* Faint warm glow behind the band for depth */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-x-0 top-1/2 h-[70%] -translate-y-1/2 bg-[radial-gradient(60%_60%_at_50%_50%,rgba(255,255,255,0.7),transparent_70%)]"
      />

      <div className="relative py-[clamp(3.5rem,7vw,7rem)]">
        <motion.div
          className="page-container"
          variants={header}
          initial="hidden"
          whileInView="shown"
          viewport={revealViewport}
        >
          <div className="flex items-end justify-between gap-6 pb-4">
            <div className="flex flex-col gap-2">
              <motion.p
                variants={rise}
                className="text-[0.75rem] font-medium tracking-[0.18em] text-graphite uppercase"
              >
                Trusted by
              </motion.p>
              <motion.h2
                id="clients-title"
                variants={rise}
                className="wide-label text-[clamp(1rem,1.6vw,1.375rem)] font-bold"
              >
                Selected clients
              </motion.h2>
            </div>
            <motion.p
              variants={rise}
              className="tabular text-[0.8125rem] font-medium tracking-[0.06em] text-graphite"
            >
              ({pad(clients.length)})
            </motion.p>
          </div>
          <motion.div variants={rule} className="h-px origin-left bg-ink/15" />
        </motion.div>

        {reduce ? (
          <StaticGrid clients={clients} />
        ) : (
          <motion.div
            className="mt-[clamp(2rem,4vw,3.5rem)] flex flex-col gap-[clamp(0.75rem,1.4vw,1.25rem)]"
            initial="hidden"
            whileInView="shown"
            viewport={revealViewport}
          >
            {rows.map((row, i) => (
              <motion.div key={i} custom={i} variants={rowReveal}>
                <MarqueeRow
                  clients={row}
                  direction={i % 2 === 0 ? -1 : 1}
                  speed={i % 2 === 0 ? 2.6 : 2.1}
                  // Only the first row is exposed to assistive tech; the rest are decorative repeats.
                  primary={i === 0}
                  allClients={clients}
                />
              </motion.div>
            ))}
          </motion.div>
        )}
      </div>
    </section>
  );
}

/* ───────────────────────── marquee row ───────────────────────── */

/**
 * One endlessly looping row. Speed is driven per-frame so it can:
 * - ease smoothly to a stop on hover / keyboard focus (spring, not a hard pause)
 * - surge with page scroll velocity, then settle back
 * - sleep while off-screen
 */
function MarqueeRow({
  clients,
  direction,
  speed,
  primary,
  allClients,
}: {
  clients: Client[];
  direction: 1 | -1;
  /** Percent of one loop per second. */
  speed: number;
  primary: boolean;
  allClients: Client[];
}) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { margin: "200px 0px" });

  // Repeat the set until one copy is comfortably wider than any screen.
  const set = useMemo(() => {
    const reps = Math.max(1, Math.ceil(10 / Math.max(clients.length, 1)));
    return Array.from({ length: reps }).flatMap(() => clients);
  }, [clients]);

  const baseX = useMotionValue(0);
  const x = useTransform(baseX, (v) => `${wrap(-50, 0, v)}%`);

  // Hover / focus: glide down to a halt and back up again.
  const throttle = useSpring(1, { stiffness: 55, damping: 18 });

  // Scroll velocity gives the rows a little momentum.
  const { scrollY } = useScroll();
  const scrollVelocity = useVelocity(scrollY);
  const smoothVelocity = useSpring(scrollVelocity, { damping: 50, stiffness: 400 });
  const boost = useTransform(smoothVelocity, [0, 1000], [0, 3], { clamp: false });

  useAnimationFrame((_, delta) => {
    if (!inView) return;
    const dt = Math.min(delta, 64) / 1000; // guard against tab-switch jumps
    const factor = throttle.get() * (1 + Math.abs(boost.get()));
    baseX.set(baseX.get() + direction * speed * factor * dt);
  });

  return (
    <div
      ref={ref}
      style={edgeMask}
      className="relative overflow-hidden"
      onPointerEnter={() => throttle.set(0)}
      onPointerLeave={() => throttle.set(1)}
      onFocusCapture={() => throttle.set(0)}
      onBlurCapture={() => throttle.set(1)}
    >
      {primary && (
        <ul className="sr-only">
          {allClients.map((c) => (
            <li key={c.slug}>{c.name}</li>
          ))}
        </ul>
      )}

      <motion.ul aria-hidden className="flex w-max will-change-transform" style={{ x }}>
        {[0, 1].map((copy) =>
          set.map((client, i) => (
            <li key={`${copy}-${i}-${client.slug}`} className="mr-[clamp(0.75rem,1.4vw,1.25rem)] shrink-0">
              {/* Real links live only in the first copy, so tab order isn't doubled. */}
              <LogoCard client={client} focusable={primary && copy === 0 && i < clients.length} />
            </li>
          )),
        )}
      </motion.ul>
    </div>
  );
}

/* ───────────────────────── card ───────────────────────── */

/** Tracks the pointer so a soft spotlight follows it across the card. */
function trackPointer(e: PointerEvent<HTMLElement>) {
  const r = e.currentTarget.getBoundingClientRect();
  e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
  e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
}

const cardBase =
  "group relative grid h-[clamp(5.75rem,8.5vw,8rem)] w-[clamp(9.5rem,16vw,14.5rem)] place-items-center overflow-hidden rounded-[1.25rem] border border-ink/10 bg-paper/35 shadow-[inset_0_1px_0_rgba(255,255,255,0.8),0_1px_2px_rgba(0,0,0,0.03)] transition-[border-color,background-color,box-shadow,translate] duration-700 ease-out-quart";

const cardHover =
  "hover:-translate-y-1 hover:border-ink/20 hover:bg-paper/70 hover:shadow-[inset_0_1px_0_rgba(255,255,255,0.9),0_18px_40px_-18px_rgba(0,0,0,0.18)] focus-visible:-translate-y-1 focus-visible:border-ink/25 outline-offset-2";

function LogoCard({ client, focusable }: { client: Client; focusable: boolean }) {
  const inner = (
    <>
      {/* Cursor spotlight */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-500 group-hover:opacity-100 bg-[radial-gradient(12rem_circle_at_var(--mx,50%)_var(--my,50%),rgba(255,255,255,0.85),transparent_65%)]"
      />
      {/* Sheen that sweeps across on hover */}
      <span
        aria-hidden
        className="pointer-events-none absolute inset-y-0 -left-1/2 w-1/2 -skew-x-12 bg-linear-to-r from-transparent via-white/50 to-transparent opacity-0 transition-[left,opacity] duration-1000 ease-out-quart group-hover:left-[120%] group-hover:opacity-100"
      />
      <Logo client={client} />
      {client.project && (
        <ArrowUpRight
          aria-hidden
          className="absolute top-3 right-3 size-4 translate-x-[-4px] translate-y-1 text-graphite opacity-0 transition-[opacity,translate] duration-500 ease-out-quart group-hover:translate-x-0 group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-x-0 group-focus-visible:translate-y-0 group-focus-visible:opacity-100"
        />
      )}
    </>
  );

  if (client.project) {
    return (
      <Link
        href={`/work/${client.project}`}
        aria-label={`${client.name}: see the work`}
        tabIndex={focusable ? 0 : -1}
        onPointerMove={trackPointer}
        className={`${cardBase} ${cardHover}`}
      >
        {inner}
      </Link>
    );
  }

  return (
    <div onPointerMove={trackPointer} className={`${cardBase} hover:border-ink/15 hover:bg-paper/55`}>
      {inner}
    </div>
  );
}

/** The logo at its optical size; lifts to full strength and scales gently on hover. */
function Logo({ client, alt = "" }: { client: Client; alt?: string }) {
  return (
    <span
      className="relative block opacity-80 saturate-[0.85] transition-[opacity,filter,scale] duration-700 ease-out-quart group-hover:scale-[1.08] group-hover:opacity-100 group-hover:saturate-100 group-focus-visible:scale-[1.08] group-focus-visible:opacity-100"
      style={logoBox(client.logo.width, client.logo.height)}
    >
      <Image
        src={client.logo.src}
        alt={alt}
        fill
        sizes="(min-width: 1024px) 12rem, (min-width: 768px) 9rem, 7rem"
        loader={imageLoader(client.logo.src)}
        className="object-contain"
      />
    </span>
  );
}

/* ───────────────────────── reduced motion ───────────────────────── */

/** For visitors who prefer reduced motion: the same cards, still, in a grid. */
function StaticGrid({ clients }: { clients: Client[] }) {
  return (
    <ul className="page-container mt-[clamp(2rem,4vw,3.5rem)] grid grid-cols-2 gap-3 min-[22.5rem]:grid-cols-3 md:grid-cols-4 lg:grid-cols-6">
      {clients.map((client) => (
        <li key={client.slug} className="[&>*]:w-full">
          {client.project ? (
            <LogoCard client={client} focusable />
          ) : (
            <div className={`${cardBase} w-full`}>
              <Logo client={client} alt={client.name} />
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}