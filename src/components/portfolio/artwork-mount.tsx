"use client";

import {
  type MotionValue,
  motion,
  useReducedMotion,
  useScroll,
  useTransform,
  type Variants,
} from "framer-motion";
import Image from "next/image";
import { type CSSProperties, useRef } from "react";

import { ease, revealViewport } from "@/constants/motion";
import { imageLoader } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";
import type { MediaImage } from "@/types";

/**
 * How pieces sit on a mount at one breakpoint. Artwork is never cropped:
 * proportion comes from the mount, and the pieces are sized to fit inside it.
 */
export type MountLayout = {
  /** Mount aspect ratio, width / height. */
  ratio: number;
  /** How many pieces sit side by side. */
  count: number;
  /** Margin around the pieces, as a fraction of the mount's height. */
  pad?: number;
  /** Space between pieces, as a fraction of the mount's height. */
  gap?: number;
  /** Rendered mount width in vw, used to build `sizes`. */
  vw: number;
};

/** `base` applies below 768px, `md` from 768px up. */
export type MountLayouts = { base: MountLayout; md?: MountLayout };

type Solved = {
  gap: string;
  pieces: { h: string; w: string; vw: number }[];
};

/** Largest common height at which `count` pieces fit inside the mount. */
function solve(images: MediaImage[], layout: MountLayout): Solved {
  const pad = layout.pad ?? 0.08;
  const gap = layout.gap ?? 0.035;
  const pieces = images.slice(0, layout.count);
  const sumRatio = pieces.reduce((sum, im) => sum + im.width / im.height, 0);
  const height = Math.min(1 - 2 * pad, (layout.ratio - 2 * pad - gap * (pieces.length - 1)) / sumRatio);

  return {
    gap: `${((gap / layout.ratio) * 100).toFixed(3)}%`,
    pieces: pieces.map((im) => {
      const width = (height * (im.width / im.height)) / layout.ratio;
      return {
        h: `${(height * 100).toFixed(3)}%`,
        w: `${(width * 100).toFixed(3)}%`,
        vw: Math.max(8, Math.ceil(width * layout.vw)),
      };
    }),
  };
}

/** Soft tint of the artwork's own colour over the paper, so every mount belongs to the page. */
export const mountColor = (tone?: string) =>
  tone ? `color-mix(in oklab, ${tone} 24%, var(--color-paper-deep))` : "var(--color-paper-deep)";

const frameVariants: Variants = {
  hidden: { clipPath: "inset(12% 5% 0% 5%)" },
  shown: { clipPath: "inset(0% 0% 0% 0%)", transition: { duration: 1.4, ease: ease.outExpo } },
};

const pieceVariants: Variants = {
  hidden: { opacity: 0, y: "7%" },
  shown: (i: number) => ({
    opacity: 1,
    y: "0%",
    transition: { duration: 1.3, ease: ease.outExpo, delay: 0.2 + i * 0.09 },
  }),
};

type ArtworkMountProps = {
  images: MediaImage[];
  layouts: MountLayouts;
  /** Override the mount colour (defaults to a tint of the first piece). */
  tone?: string;
  /** Use this exact background instead of the tinted mount colour. */
  surface?: string;
  preload?: boolean;
  /** Scroll parallax of the pieces inside the mount, in % of a piece's height. 0 disables. */
  parallax?: number;
  className?: string;
};

/**
 * A tinted mount holding one or more whole pieces of artwork side by side.
 * Reveals with a clip-path wipe, then the pieces rise in sequence; on scroll
 * they drift at slightly different depths; on hover (inside a `.group`) they
 * lift. Layout is solved per breakpoint and applied through CSS variables,
 * so there is a single set of images in the DOM.
 */
export function ArtworkMount({
  images,
  layouts,
  tone,
  surface,
  preload = false,
  parallax = 0,
  className,
}: ArtworkMountProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ["start end", "end start"] });

  const md = layouts.md ?? layouts.base;
  const base = solve(images, layouts.base);
  const wide = solve(images, md);
  const shown = images.slice(0, Math.max(layouts.base.count, md.count));

  return (
    <motion.div
      ref={frameRef}
      data-reveal
      className={cn("relative aspect-(--r) overflow-hidden md:aspect-(--r-md)", className)}
      style={
        {
          "--r": layouts.base.ratio,
          "--r-md": md.ratio,
          backgroundColor: surface ?? mountColor(tone ?? images[0]?.tone),
        } as CSSProperties
      }
      variants={frameVariants}
      initial="hidden"
      whileInView="shown"
      viewport={revealViewport}
    >
      <div
        className="absolute inset-0 flex items-center justify-center gap-(--g) md:gap-(--g-md)"
        style={{ "--g": base.gap, "--g-md": wide.gap } as CSSProperties}
      >
        {shown.map((image, i) => {
          const a = base.pieces[i];
          const b = wide.pieces[i];
          return (
            <Piece
              key={image.src}
              image={image}
              index={i}
              progress={scrollYProgress}
              depth={reduceMotion ? 0 : parallax * (1 + (i % 2) * 0.7)}
              preload={preload && i === 0}
              sizes={`(min-width: 768px) ${b?.vw ?? 8}vw, ${a?.vw ?? 8}vw`}
              className={cn(!a && "max-md:hidden", !b && "md:hidden")}
              style={
                {
                  "--h": a?.h,
                  "--w": a?.w,
                  "--h-md": b?.h,
                  "--w-md": b?.w,
                } as CSSProperties
              }
            />
          );
        })}
      </div>
    </motion.div>
  );
}

type PieceProps = {
  image: MediaImage;
  index: number;
  progress: MotionValue<number>;
  depth: number;
  preload: boolean;
  sizes: string;
  className?: string;
  style: CSSProperties;
};

function Piece({ image, index, progress, depth, preload, sizes, className, style }: PieceProps) {
  const y = useTransform(progress, [0, 1], [`${depth}%`, `${-depth}%`]);

  return (
    <motion.div
      className={cn("relative h-(--h) w-(--w) shrink-0 md:h-(--h-md) md:w-(--w-md)", className)}
      style={{ ...style, y: depth ? y : 0 }}
    >
      <motion.div data-reveal className="size-full" variants={pieceVariants} custom={index}>
        <div
          className="relative size-full transition-transform duration-[1.1s] ease-out-expo group-hover:translate-y-[-1.6%] group-hover:scale-[1.012]"
          style={{ transitionDelay: `${index * 50}ms` }}
        >
          <Image
            src={image.src}
            alt={image.alt}
            fill
            sizes={sizes}
            preload={preload}
            loader={imageLoader(image.src)}
            className={cn(
              "object-contain",
              image.transparent
                ? "drop-shadow-[0_14px_18px_rgb(17_17_16/0.18)]"
                : "shadow-[0_1px_2px_rgb(17_17_16/0.08),0_22px_40px_-18px_rgb(17_17_16/0.4)] transition-shadow duration-700 group-hover:shadow-[0_1px_2px_rgb(17_17_16/0.08),0_30px_50px_-18px_rgb(17_17_16/0.45)]",
            )}
          />
        </div>
      </motion.div>
    </motion.div>
  );
}
