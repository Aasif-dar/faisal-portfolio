"use client";

import { useReducedMotion } from "framer-motion";
import { type CSSProperties, useEffect, useRef } from "react";

import { useSite } from "@/components/shared/site-context";
import { cn } from "@/lib/utils";

/**
 * The hero's title plate: "Welcome to my / PORTFOLIO" set in wide caps over a
 * vermilion bar, framed by crop marks, with the name and role on the bottom
 * line. The title is Faisal's own animation (public/video/portfolio-title.mp4,
 * cropped from "faisal white bg.mp4"); multiply blending drops its white
 * background so the plate and bar show through.
 */
export function HeroPlate({ intro }: { intro: string }) {
  const site = useSite();
  const reduceMotion = useReducedMotion();
  const title = useRef<HTMLVideoElement>(null);

  // Reduced motion: hold the poster frame.
  useEffect(() => {
    if (reduceMotion) title.current?.pause();
  }, [reduceMotion]);

  return (
    <div className="@container relative">
      <h1 className="sr-only">
        Welcome to my portfolio. {site.name}, {site.role.toLowerCase()}
        {site.location.short && ` in ${site.location.short}`}.
      </h1>

      <div aria-hidden className="intro-fold relative">
        {/* Crop marks on the top and bottom lines: plate corners, and either side of the bar. */}
        {(["top-0", "top-full"] as const).map((edge, row) =>
          ["0%", "36.5%", "63.5%", "100%"].map((x, k) => (
            <CropMark
              key={`${edge}-${x}`}
              className={cn(edge, (k === 1 || k === 2) && "max-md:hidden")}
              style={{ left: x, "--i": row * 4 + k } as CSSProperties}
            />
          )),
        )}

        {/* The bar: centred, the full height of the plate, behind the title. */}
        <div className="intro-bar absolute inset-y-0 left-1/2 w-[18%] -translate-x-1/2 bg-signal md:w-[15.5%]" />

        <div className="relative flex min-h-[61cqi] flex-col justify-between px-[4%] md:min-h-[33cqi] md:px-[13.5%]">
          {/* Top line */}
          <p
            className="intro-row wide-label self-start text-[max(0.8125rem,1.55cqi)] leading-[1.08] font-bold"
            style={{ "--from": "-1.5rem" } as CSSProperties}
          >
            Welcome
            <br />
            to my
          </p>

          {/* Title: the animated wordmark, at its own 1920 × 362 aspect. */}
          <div className="relative">
            <div
              className="intro-row mix-blend-multiply"
              style={{ "--from": "-8%", "--i": 1 } as CSSProperties}
            >
              <video
                ref={title}
                src="/video/portfolio-title.mp4"
                poster="/video/portfolio-title.jpg"
                width={1920}
                height={362}
                autoPlay
                muted
                loop
                playsInline
                preload="auto"
                className="block h-auto w-full"
              />
            </div>
            {/* Inward pointers on the plate edges (13.5% of the plate = 18.5% of this column), level with the title. */}
            <span className="absolute top-1/2 left-[-18.5%] hidden -translate-1/2 md:block">
              <Pointer />
            </span>
            <span className="absolute top-1/2 right-[-18.5%] hidden translate-x-1/2 -translate-y-1/2 rotate-180 md:block">
              <Pointer />
            </span>
          </div>

          {/* Bottom line */}
          <div
            className="intro-row flex items-end justify-between gap-6 pb-[0.15em]"
            style={{ "--from": "0", "--i": 3 } as CSSProperties}
          >
            <p className="wide-label text-[max(0.6875rem,1.05cqi)]">{site.name}</p>
            <p className="wide-label max-w-[32%] text-right text-[max(0.6875rem,1.05cqi)] leading-[1.15] md:max-w-none">
              {site.role}
            </p>
          </div>
        </div>
      </div>

      {/* Introduction: top right, opposite the welcome, on wide screens (in the space
          between the bar and the edge); under the plate on phones and tablets. */}
      {intro && (
        <p className="intro-fade mt-7 max-w-[34ch] text-[0.9375rem] leading-[1.45] text-graphite lg:absolute lg:top-[1.6cqi] lg:right-[13.5%] lg:mt-0 lg:max-w-[25%] lg:text-right lg:text-[max(0.875rem,1.08cqi)]">
          {intro}
        </p>
      )}
    </div>
  );
}

function CropMark({ className, style }: { className?: string; style?: CSSProperties }) {
  return (
    <span className={cn("absolute size-3.5 -translate-1/2", className)} style={style}>
      <span className="intro-mark block size-full">
        <span className="absolute top-1/2 left-0 h-px w-full bg-ink/45" />
        <span className="absolute top-0 left-1/2 h-full w-px bg-ink/45" />
      </span>
    </span>
  );
}

function Pointer() {
  return (
    <svg viewBox="0 0 8 10" className="h-2.5 w-2 fill-ink">
      <path d="M0 0 8 5 0 10Z" />
    </svg>
  );
}
