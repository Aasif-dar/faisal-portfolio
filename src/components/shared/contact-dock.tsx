"use client";

import { useEffect, useState } from "react";

import { useSite } from "@/components/shared/site-context";
import { cn } from "@/lib/utils";

import { ICON_PATHS, iconFor, type IconName } from "./social-icons";

type Item = { name: IconName; label: string; href: string };

/**
 * WhatsApp, Instagram and LinkedIn, fixed to the bottom-right of every public
 * page. Steps aside while the footer (which lists the same links) is on
 * screen, so it never covers the footer's own controls. Renders nothing when
 * none of the three is set.
 */
export function ContactDock() {
  const site = useSite();
  const [hidden, setHidden] = useState(false);

  const whatsapp = site.channels.find((c) => c.kind === "whatsapp");
  const socials = site.socials.flatMap((s): Item[] => {
    const name = iconFor(s);
    return name ? [{ name, label: s.label, href: s.href }] : [];
  });
  const items: Item[] = [
    ...socials,
    ...(whatsapp ? [{ name: "whatsapp" as const, label: "WhatsApp", href: whatsapp.href }] : []),
  ];

  useEffect(() => {
    const footer = document.querySelector("footer");
    if (!footer) return;
    const io = new IntersectionObserver(([e]) => setHidden(e.isIntersecting), { rootMargin: "0px 0px -15% 0px" });
    io.observe(footer);
    return () => io.disconnect();
  }, []);

  if (items.length === 0) return null;

  return (
    <nav
      aria-label="Contact and social"
      inert={hidden}
      className={cn(
        "fixed right-[max(1rem,env(safe-area-inset-right))] bottom-[max(1rem,env(safe-area-inset-bottom))] z-40 transition-[opacity,translate] duration-500 ease-out-expo print:hidden md:right-6 md:bottom-6",
        hidden && "pointer-events-none translate-y-4 opacity-0",
      )}
    >
      <ul className="flex flex-col items-center gap-2.5">
        {items.map((item) => {
          const main = item.name === "whatsapp";
          return (
            <li key={item.name}>
              <a
                href={item.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${main ? "Message on WhatsApp" : `${site.fullName} on ${item.label}`} (opens in a new tab)`}
                className={cn(
                  "grid place-items-center rounded-full shadow-[0_10px_30px_-12px_rgb(17_17_16/0.45)] transition-[background-color,color,translate] duration-500 ease-out-expo hover:-translate-y-0.5 focus-visible:outline-2 focus-visible:outline-offset-3 focus-visible:outline-signal",
                  main
                    ? "size-14 bg-ink text-paper hover:bg-signal"
                    : "size-11 border border-ink/10 bg-paper/90 text-ink backdrop-blur-sm hover:bg-ink hover:text-paper",
                )}
              >
                <svg
                  viewBox="0 0 24 24"
                  aria-hidden
                  className={cn("fill-current", main ? "size-6" : "size-[1.125rem]")}
                >
                  <path d={ICON_PATHS[item.name]} />
                </svg>
              </a>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
