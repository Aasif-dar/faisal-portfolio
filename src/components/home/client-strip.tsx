"use client";

import { motion, type Variants } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import type { CSSProperties } from "react";

import { ease, revealViewport } from "@/constants/motion";
import { imageLoader } from "@/lib/cloudinary-url";
import type { Client } from "@/types";

const list: Variants = {
  hidden: {},
  shown: { transition: { staggerChildren: 0.045, delayChildren: 0.05 } },
};
const item: Variants = {
  hidden: { opacity: 0, y: 18 },
  shown: { opacity: 1, y: 0, transition: { duration: 1, ease: ease.outExpo } },
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * Optical sizing: every logo covers about the same area. Square-ish marks fill
 * the slot's height; wide wordmarks get shorter as they get wider.
 */
function logoBox(width: number, height: number): CSSProperties {
  const ratio = width / height;
  const h = Math.min(1, 1.1 / Math.sqrt(ratio));
  return { height: `calc(var(--logo-h) * ${h.toFixed(3)})`, width: `calc(var(--logo-h) * ${(h * ratio).toFixed(3)})` };
}

/**
 * "Selected clients": the brands' own logos, cut from Faisal's artwork, in
 * their original colours on a warm-white band. Each sits in its own cell of a
 * hairline grid; a logo with published work opens its project.
 */
export function ClientStrip({ clients }: { clients: Client[] }) {
  return (
    <section aria-labelledby="clients-title" className="border-y border-ink/10 bg-sheet">
      <div className="page-container py-[clamp(3rem,6.5vw,6rem)]">
        <div className="flex items-end justify-between gap-6 border-b border-ink/15 pb-4">
          <h2 id="clients-title" className="wide-label text-[clamp(0.9375rem,1.5vw,1.25rem)] font-bold">
            Selected clients
          </h2>
          <p className="tabular text-[0.8125rem] font-medium tracking-[0.06em] text-graphite">({pad(clients.length)})</p>
        </div>

        {/* The rules sit between cells only: the outer edge of the first row and column is clipped. */}
        <div className="overflow-hidden">
          <motion.ul
            className="-mt-px -ml-px grid grid-cols-2 [--logo-h:2.6rem] min-[22.5rem]:grid-cols-3 min-[22.5rem]:[--logo-h:2.2rem] md:grid-cols-4 md:[--logo-h:2.9rem] lg:grid-cols-6 lg:[--logo-h:clamp(3rem,3.8vw,4rem)]"
            variants={list}
            initial="hidden"
            whileInView="shown"
            viewport={revealViewport}
          >
            {clients.map((client) => (
              <motion.li
                key={client.slug}
                variants={item}
                data-reveal
                className="relative aspect-4/3 border-t border-l border-ink/10 lg:aspect-3/2"
              >
                {client.project ? (
                  <Link
                    href={`/work/${client.project}`}
                    aria-label={`${client.name}: see the work`}
                    className="group absolute inset-0 grid place-items-center outline-offset-[-3px] transition-colors duration-500 ease-out-quart hover:bg-paper/45"
                  >
                    <Logo client={client} alt="" />
                    <ArrowUpRight
                      aria-hidden
                      className="absolute top-3 right-3 size-4 translate-y-1 text-graphite opacity-0 transition-[opacity,translate] duration-500 ease-out-quart group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100 motion-reduce:transition-none"
                    />
                  </Link>
                ) : (
                  <div className="absolute inset-0 grid place-items-center">
                    <Logo client={client} alt={client.name} />
                  </div>
                )}
              </motion.li>
            ))}
          </motion.ul>
        </div>
      </div>
    </section>
  );
}

/** The logo at its optical size; scales up gently when its cell is hovered or focused. */
function Logo({ client, alt }: { client: Client; alt: string }) {
  return (
    <span
      className="relative block transition-transform duration-700 ease-out-quart group-hover:scale-[1.06] group-focus-visible:scale-[1.06] motion-reduce:transition-none motion-reduce:group-hover:scale-100 motion-reduce:group-focus-visible:scale-100"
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
