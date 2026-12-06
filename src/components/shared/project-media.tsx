"use client";

import { motion, useReducedMotion, useScroll, useTransform } from "framer-motion";
import Image from "next/image";
import { useRef } from "react";

import { ease, revealViewport } from "@/constants/motion";
import { imageLoader } from "@/lib/cloudinary-url";
import { cn } from "@/lib/utils";
import type { MediaImage } from "@/types";

type ProjectMediaProps = {
  image: MediaImage;
  sizes: string;
  preload?: boolean;
  className?: string;
  /** Classes for the image frame itself (e.g. a print shadow). */
  frameClassName?: string;
  /** Scroll drift of the whole frame, in % of its height. 0 disables. */
  parallax?: number;
};

/**
 * An image shown whole at its own aspect ratio (nothing is cropped or
 * overscanned). Wipes in with a clip-path as it enters the viewport; the
 * frame itself can drift gently on scroll.
 */
export function ProjectMedia({
  image,
  sizes,
  preload = false,
  className,
  frameClassName,
  parallax = 0,
}: ProjectMediaProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const reduceMotion = useReducedMotion();
  const { scrollYProgress } = useScroll({ target: frameRef, offset: ["start end", "end start"] });
  const y = useTransform(scrollYProgress, [0, 1], [`${parallax}%`, `${-parallax}%`]);

  return (
    <motion.div ref={frameRef} className={className} style={{ y: reduceMotion || !parallax ? 0 : y }}>
      <motion.div
        data-reveal
        className={cn("relative", frameClassName)}
        style={{
          aspectRatio: `${image.width} / ${image.height}`,
          backgroundColor: image.transparent ? undefined : image.tone,
        }}
        // Ends on a negative inset so the frame's own shadow is not clipped.
        initial={{ clipPath: "inset(12% 5% 0% 5%)" }}
        whileInView={{ clipPath: "inset(-12% -12% -12% -12%)" }}
        viewport={revealViewport}
        transition={{ duration: 1.3, ease: ease.outExpo }}
      >
        <Image
          src={image.src}
          alt={image.alt}
          fill
          sizes={sizes}
          preload={preload}
          loader={imageLoader(image.src)}
          className="object-cover"
        />
      </motion.div>
    </motion.div>
  );
}
