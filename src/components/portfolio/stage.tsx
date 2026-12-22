"use client";

import { motion, useInView, useReducedMotion } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";

import { imageLoader } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";
import type { MediaImage } from "@/types";

const EXPO = [0.16, 1, 0.3, 1] as const;

/** Size, in % of a 4:5 frame, of a piece with aspect `a` fitted inside maxW × maxH (fractions of the frame width). */
function fit(a: number, maxW: number, maxH: number) {
  const h = Math.min(maxH, maxW / a);
  return { width: `${h * a * 100}%`, height: `${(h / 1.25) * 100}%` };
}

const isSlender = (image: MediaImage) => image.width / image.height < 0.45;

/** Three different full-length pieces, spread through the series (first, middle, last). */
function pickThree(all: MediaImage[]) {
  const gallery = all.filter(isSlender);
  const n = gallery.length;
  return [...new Set([0, Math.round((n - 1) / 2), n - 1])].map((i) => gallery[i]);
}

/**
 * Artwork arranged on its stage, in a 4:5 box (the parent: relative, 4:5). Slender pieces (bookmarks) stand in a row
 * of three different designs; everything else is a stack of up to three
 * prints, the cover in front and two more pieces fanned out behind it. The
 * arrangement opens out when the project is active.
 */
export function Stage({
  images,
  on,
  sizes,
  eager,
}: {
  images: MediaImage[];
  on: boolean;
  sizes: string;
  eager?: boolean;
}) {
  const cover = images[0];
  const slender = isSlender(cover);
  const ease = { duration: 1.1, ease: EXPO };

  if (slender) {
    return pickThree(images).map((image, k, all) => {
      const offset = k - (all.length - 1) / 2;
      return (
        <Piece
          key={image.src}
          image={image}
          box={fit(image.width / image.height, 0.24, 0.8)}
          left={50 + offset * 27}
          top={50 + (offset === 0 ? -1.5 : 1.5)}
          animate={on ? { rotate: offset * 4, y: "0%", opacity: 1 } : { rotate: 0, y: "6%", opacity: 0.6 }}
          transition={{ ...ease, delay: on ? 0.08 * k : 0 }}
          sizes={sizes}
          eager={eager}
        />
      );
    });
  }

  const back = images.slice(1, 3);
  return (
    <>
      {back.map((image, k) => {
        const side = k === 0 ? -1 : 1;
        return (
          <Piece
            key={image.src}
            image={image}
            box={fit(image.width / image.height, 0.5, 0.64)}
            left={50 + side * 15}
            top={side < 0 ? 47 : 53}
            animate={on ? { rotate: side * 6, x: "0%", opacity: 1 } : { rotate: 0, x: `${-side * 22}%`, opacity: 0 }}
            transition={{ ...ease, delay: on ? 0.12 : 0 }}
            sizes={sizes}
            eager={eager}
          />
        );
      })}
      <Piece
        image={cover}
        box={fit(cover.width / cover.height, 0.6, 0.74)}
        left={50}
        top={50}
        animate={on ? { scale: 1, y: "0%" } : { scale: 0.96, y: "2%" }}
        transition={ease}
        sizes={sizes}
        eager={eager}
      />
    </>
  );
}

/** One print: the piece at its own proportions, edge lit, with a layered contact shadow. */
function Piece({
  image,
  box,
  left,
  top,
  animate,
  transition,
  sizes,
  eager,
}: {
  image: MediaImage;
  box: { width: string; height: string };
  left: number;
  top: number;
  animate: Record<string, number | string>;
  transition: object;
  sizes: string;
  eager?: boolean;
}) {
  return (
    <motion.div
      className={cn(
        "absolute -translate-1/2 overflow-hidden",
        !image.transparent &&
          "rounded-[2px] shadow-[0_1px_2px_rgb(17_17_16/0.12),0_10px_20px_-8px_rgb(17_17_16/0.22),0_38px_64px_-24px_rgb(17_17_16/0.45)] ring-1 ring-white/40 ring-inset",
      )}
      style={{ left: `${left}%`, top: `${top}%`, ...box }}
      initial={false}
      animate={animate}
      transition={transition}
    >
      <Image
        src={image.src}
        alt=""
        fill
        sizes={sizes}
        loading={eager ? "eager" : undefined}
        loader={imageLoader(image.src)}
        className="object-cover"
      />
    </motion.div>
  );
}

/** A 4:5 stage whose work opens out once it scrolls into view. */
export function StageReveal({ images, sizes, className }: { images: MediaImage[]; sizes: string; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "0px 0px -15% 0px" });
  const reduce = useReducedMotion();
  return (
    <div ref={ref} className={cn("relative aspect-4/5", className)}>
      <Stage images={images} on={inView || Boolean(reduce)} sizes={sizes} />
    </div>
  );
}
