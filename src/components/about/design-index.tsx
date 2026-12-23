"use client";

import { AnimatePresence, motion, useMotionValue, useReducedMotion, useSpring } from "framer-motion";
import { ArrowUpRight } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { type PointerEvent, useState } from "react";

import { ease } from "@/constants/motion";
import { imageLoader } from "@/lib/cloudinary-url";
import type { MediaImage } from "@/types";

type DesignItem = {
  slug: string;
  title: string;
  description: string;
  href: string;
  image?: MediaImage;
};

const pad = (n: number) => String(n).padStart(2, "0");

/**
 * What Faisal designs, as a large index. On desktop, hovering a row floats
 * its example project beside the cursor; on phones the image sits in the row.
 */
export function DesignIndex({ items }: { items: DesignItem[] }) {
  const reduce = useReducedMotion() ?? false;
  const [active, setActive] = useState<number | null>(null);
  const mx = useMotionValue(0);
  const my = useMotionValue(0);
  const x = useSpring(mx, { stiffness: 160, damping: 22, mass: 0.6 });
  const y = useSpring(my, { stiffness: 160, damping: 22, mass: 0.6 });

  const onMove = (e: PointerEvent<HTMLElement>) => {
    const b = e.currentTarget.getBoundingClientRect();
    mx.set(e.clientX - b.left);
    my.set(e.clientY - b.top);
  };
  const current = active === null ? undefined : items[active];

  return (
    <section aria-labelledby="design-title" className="relative bg-paper py-[clamp(5rem,11vw,10rem)] text-ink">
      <div className="page-x">
        <div className="flex flex-wrap items-end justify-between gap-6">
          <div>
            <motion.p
              className="flex items-center gap-3 text-[0.8125rem] font-medium tracking-[0.18em] text-graphite uppercase"
              initial={reduce ? false : { opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 1, ease: ease.outExpo }}
            >
              <span className="size-2 rounded-full bg-signal" />
              Services ({pad(items.length)})
            </motion.p>
            <h2
              id="design-title"
              className="mt-5 overflow-hidden pr-[0.12em] pb-[0.1em] font-editorial text-[clamp(3rem,8vw,9rem)] leading-[0.95] tracking-[-0.02em]"
            >
              <motion.span
                className="block"
                initial={reduce ? false : { y: "105%" }}
                whileInView={{ y: "0%" }}
                viewport={{ once: true }}
                transition={{ duration: 1.3, ease: ease.outExpo }}
              >
                What I <span className="text-signal italic">design</span>
              </motion.span>
            </h2>
          </div>
          <Link
            href="/services"
            className="group mb-4 inline-flex items-center gap-2 border-b border-ink pb-1 font-semibold"
          >
            All services
            <ArrowUpRight
              aria-hidden
              className="size-4 transition-transform duration-500 ease-out-expo group-hover:rotate-45"
            />
          </Link>
        </div>

        <div
          className="relative mt-[clamp(3rem,6vw,5rem)]"
          onPointerMove={onMove}
          onPointerLeave={() => setActive(null)}
        >
          <ol className="border-t border-ink">
            {items.map((item, i) => (
              <motion.li
                key={item.slug}
                className="border-b border-ink/20"
                initial={reduce ? false : { opacity: 0, y: 40 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: "0px 0px -10% 0px" }}
                transition={{ duration: 1.1, delay: i * 0.07, ease: ease.outExpo }}
              >
                <Link
                  href={item.href}
                  onPointerEnter={() => setActive(i)}
                  onFocus={() => setActive(i)}
                  onBlur={() => setActive(null)}
                  className="group relative isolate grid grid-cols-[2.5rem_1fr_auto] items-center gap-x-4 gap-y-3 py-[clamp(1.5rem,2.6vw,2.5rem)] md:grid-cols-[5rem_minmax(0,1.3fr)_minmax(0,1fr)_auto] md:gap-x-8"
                >
                  {/* Ink fill that rises behind the row on hover */}
                  <span
                    aria-hidden
                    className="absolute inset-x-[calc(var(--page-x)*-1)] inset-y-0 -z-10 origin-bottom scale-y-0 bg-ink transition-transform duration-700 ease-out-expo group-hover:scale-y-100 group-focus-visible:scale-y-100"
                  />
                  <span className="text-[0.875rem] font-medium tabular-nums text-graphite transition-colors duration-500 group-hover:text-signal">
                    {pad(i + 1)}
                  </span>
                  <span className="font-editorial text-[clamp(1.875rem,4.4vw,4.75rem)] leading-[1.02] tracking-[-0.015em] transition-[color,translate] duration-700 ease-out-expo group-hover:translate-x-3 group-hover:text-paper">
                    {item.title}
                  </span>
                  <span className="col-span-full row-start-2 text-[1rem] leading-relaxed text-graphite transition-colors duration-500 group-hover:text-paper/70 md:col-span-1 md:col-start-3 md:row-start-1 md:max-w-[34ch] md:text-[clamp(1rem,1.1vw,1.1875rem)]">
                    {item.description}
                  </span>
                  <span className="col-start-3 row-start-1 grid size-12 place-items-center rounded-full border border-ink/25 transition-[background-color,border-color,color] duration-500 group-hover:border-signal group-hover:bg-signal group-hover:text-paper md:col-start-4 md:size-16">
                    <ArrowUpRight
                      aria-hidden
                      className="size-5 transition-transform duration-500 ease-out-expo group-hover:rotate-45"
                    />
                  </span>
                  {item.image && (
                    <span className="relative col-span-full row-start-3 block aspect-[4/3] overflow-hidden rounded-2xl md:hidden">
                      <Image
                        src={item.image.src}
                        alt={item.image.alt}
                        fill
                        sizes="92vw"
                        loader={imageLoader(item.image.src)}
                        className="object-cover"
                      />
                    </span>
                  )}
                </Link>
              </motion.li>
            ))}
          </ol>

          {/* Floating preview, desktop */}
          <motion.div
            aria-hidden
            className="pointer-events-none absolute top-0 left-0 z-20 hidden md:block"
            style={{ x, y }}
          >
            <AnimatePresence>
              {current?.image && (
                <motion.div
                  key={current.slug}
                  className="absolute -top-[9vw] left-[3vw] w-[clamp(12rem,17vw,19rem)] overflow-hidden rounded-2xl shadow-[0_30px_80px_-20px_rgba(17,17,16,0.55)]"
                  style={{ aspectRatio: `${current.image.width} / ${current.image.height}`, maxHeight: "50svh" }}
                  initial={{ opacity: 0, scale: 0.7, rotate: -6, clipPath: "inset(50% 0 50% 0)" }}
                  animate={{ opacity: 1, scale: 1, rotate: 3, clipPath: "inset(0% 0 0% 0)" }}
                  exit={{ opacity: 0, scale: 0.85, rotate: 8 }}
                  transition={{ duration: 0.7, ease: ease.outExpo }}
                >
                  <Image
                    src={current.image.src}
                    alt=""
                    fill
                    sizes="24vw"
                    loader={imageLoader(current.image.src)}
                    className="object-cover"
                  />
                </motion.div>
              )}
            </AnimatePresence>
          </motion.div>
        </div>
      </div>
    </section>
  );
}
