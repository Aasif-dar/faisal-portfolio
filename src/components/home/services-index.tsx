"use client";

import { motion, useMotionValue, useSpring } from "framer-motion";
import Image from "next/image";
import Link from "next/link";
import { type PointerEvent, useState } from "react";

import { mountColor } from "@/components/portfolio/artwork-mount";
import { ease } from "@/constants/motion";
import { FINE_POINTER, useMediaQuery } from "@/hooks/use-media-query";
import type { MediaImage, Service } from "@/types";

type ServicesIndexProps = {
  services: Service[];
  /** Example image per service, keyed by service slug. */
  previews: Record<string, MediaImage>;
};

/**
 * Numbered service index. On desktop a floating frame follows the pointer and
 * slides between example covers as rows are hovered — the work illustrating
 * each service. The preview is decorative; every row is a plain link.
 */
export function ServicesIndex({ services, previews }: ServicesIndexProps) {
  const finePointer = useMediaQuery(FINE_POINTER);
  const [active, setActive] = useState<number | null>(null);
  const [lastActive, setLastActive] = useState(0);

  const x = useMotionValue(0);
  const y = useMotionValue(0);
  const sx = useSpring(x, { stiffness: 160, damping: 22, mass: 0.7 });
  const sy = useSpring(y, { stiffness: 160, damping: 22, mass: 0.7 });

  const onPointerMove = (event: PointerEvent) => {
    x.set(event.clientX);
    y.set(event.clientY);
  };

  const activate = (i: number) => {
    setActive(i);
    setLastActive(i);
  };

  return (
    <div onPointerMove={finePointer ? onPointerMove : undefined} onPointerLeave={() => setActive(null)}>
      <ol className="border-b border-rule">
        {services.map((service, i) => (
          <li key={service.slug} className="border-t border-rule" onPointerEnter={() => activate(i)}>
            <Link
              href={`/services#${service.slug}`}
              className="group grid-12 items-baseline gap-y-2 py-[clamp(1.1rem,2.2vw,2.1rem)]"
            >
              <span className="label tabular text-muted-surface col-span-4 md:col-span-1">
                {String(i + 1).padStart(2, "0")}
              </span>
              <h3 className="col-span-4 text-display-sm font-medium transition-[translate,color] duration-700 ease-out-expo group-hover:translate-x-[1.2vw] group-hover:text-signal group-focus-visible:text-signal md:col-span-7">
                {service.title}
              </h3>
              <p className="text-muted-surface col-span-4 max-w-[36ch] md:col-span-4 md:col-start-9">
                {service.description}
              </p>
            </Link>
          </li>
        ))}
      </ol>

      {finePointer && (
        <motion.div
          aria-hidden
          className="pointer-events-none fixed top-0 left-0 z-40 hidden lg:block"
          style={{ x: sx, y: sy }}
        >
          <motion.div
            className="relative aspect-4/5 w-[clamp(14rem,17vw,18rem)] -translate-x-1/2 -translate-y-1/2 overflow-hidden bg-ink-soft"
            initial={false}
            animate={{ scale: active === null ? 0 : 1, rotate: active === null ? -6 : 0 }}
            transition={{ duration: 0.6, ease: ease.outExpo }}
          >
            <motion.div
              className="absolute inset-x-0 top-0"
              initial={false}
              animate={{ y: `${-lastActive * 100}%` }}
              transition={{ duration: 0.75, ease: ease.outExpo }}
              style={{ height: "100%" }}
            >
              {services.map((service, i) => {
                const image = previews[service.slug];
                if (!image) return null;
                return (
                  <div
                    key={service.slug}
                    className="absolute inset-x-0 h-full p-[9%]"
                    style={{ top: `${i * 100}%`, backgroundColor: mountColor(image.tone) }}
                  >
                    {/* Whole artwork on its mount: tall bookmarks and covers are never cropped. */}
                    <div className="relative size-full">
                      <Image src={image.src} alt="" fill sizes="18vw" className="object-contain" />
                    </div>
                  </div>
                );
              })}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
    </div>
  );
}
