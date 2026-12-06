"use client";

import { motion, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { imageLoader } from "@/lib/cloudinary-url";
import type { MediaImage } from "@/types";

export type FanCard = {
  href: string;
  label: string;
  image: MediaImage;
};

/** Degrees between neighbouring cards on the wheel. */
const STEP = 17;

/**
 * The hero's wheel of cards: real covers dealt in an arc around a dial, with
 * the middle card (Faisal's portrait) sitting above the "Me" pointer. The
 * cards deal out once on arrival; afterwards the wheel only turns with the
 * page's scroll, so nothing moves while the visitor is still.
 *
 * The wheel repeats work shown in full further down the page, so it is a
 * pointer shortcut only: hidden from assistive tech and the tab order.
 * Without a portrait (`me` false) the pointer goes unlabelled.
 */
export function CardFan({ cards, me = true }: { cards: FanCard[]; me?: boolean }) {
  const reduceMotion = useReducedMotion();
  const { scrollY } = useScroll();
  const smooth = useSpring(scrollY, { stiffness: 120, damping: 28, mass: 0.5 });
  const wheel = useTransform(smooth, [0, 1000], [0, -14]);
  const ring = useTransform(smooth, [0, 1000], [0, 36]);
  const centre = Math.floor(cards.length / 2);

  return (
    <div
      aria-hidden
      className="relative h-[calc(var(--r)+var(--cw)*0.625+2.25rem)] overflow-hidden [--cw:31vw] [--r:calc(var(--cw)*2.25)] md:[--cw:clamp(8.5rem,14.5vw,15rem)] md:[--r:calc(var(--cw)*2.5)]"
    >
      {/* Dial: a dashed ring with the word running round it, and the pointer. */}
      <motion.svg
        viewBox="-100 -100 200 200"
        className="absolute top-full left-1/2 size-[calc(var(--r)*1.02)] -translate-1/2 overflow-visible md:size-[calc(var(--r)*1.2)]"
        style={{ rotate: reduceMotion ? 0 : ring }}
      >
        <defs>
          <path id="fan-ring" d="M 0 -82 A 82 82 0 1 1 -0.01 -82" />
        </defs>
        <circle r="93" fill="none" stroke="currentColor" strokeOpacity="0.35" strokeWidth="0.5" strokeDasharray="2 3" />
        <text className="fill-ink/55 font-wide text-[6.2px] font-semibold tracking-[0.14em] uppercase">
          <textPath href="#fan-ring" textLength={2 * Math.PI * 82 - 4} lengthAdjust="spacing">
            {"Portfolio • ".repeat(6)}
          </textPath>
        </text>
      </motion.svg>
      <p className="absolute bottom-[calc(var(--r)*0.5)] left-1/2 flex -translate-x-1/2 flex-col items-center gap-1.5 md:bottom-[calc(var(--r)*0.6)]">
        <svg viewBox="0 0 10 8" className="h-2 w-2.5 fill-ink">
          <path d="M5 0 10 8H0Z" />
        </svg>
        {me && <span className="wide-label text-[0.8125rem] font-bold md:text-[0.9375rem]">Me</span>}
      </p>

      {/* The wheel: centred on the dial, turned by scroll. */}
      <motion.ul className="absolute top-full left-1/2 size-0" style={{ rotate: reduceMotion ? 0 : wheel }}>
        {cards.map((card, i) => (
          <li
            key={card.href}
            className="fan-card absolute top-[calc(var(--cw)*-0.625)] left-[calc(var(--cw)/-2)] aspect-4/5 w-(--cw) hover:z-50!"
            style={
              {
                "--angle": `${(i - centre) * STEP}deg`,
                "--d": Math.abs(i - centre),
                // Like a held hand of cards: the middle card on top, each further one beneath.
                zIndex: cards.length - Math.abs(i - centre),
              } as CSSProperties
            }
          >
            <Link href={card.href} tabIndex={-1} data-cursor="View" className="group block size-full">
              <span className="relative block size-full overflow-hidden rounded-[calc(var(--cw)*0.065)] bg-paper-deep shadow-[0_2px_4px_rgb(17_17_16/0.08),0_26px_46px_-22px_rgb(17_17_16/0.55)] transition-transform duration-700 ease-out-expo group-hover:translate-y-[-6%] group-hover:scale-[1.03]">
                <Image
                  src={card.image.src}
                  alt=""
                  fill
                  sizes="(min-width: 768px) 15vw, 31vw"
                  loader={imageLoader(card.image.src)}
                  className="object-cover object-top"
                />
              </span>
              <span className="sr-only">{card.label}</span>
            </Link>
          </li>
        ))}
      </motion.ul>
    </div>
  );
}
