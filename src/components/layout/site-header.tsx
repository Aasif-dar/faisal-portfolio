"use client";

import { motion, useMotionValueEvent, useScroll } from "framer-motion";
import Link from "next/link";
import { useCallback, useRef, useState } from "react";

import { ContactPill } from "@/components/navigation/contact-pill";
import { MobileMenu } from "@/components/navigation/mobile-menu";
import { NavLink } from "@/components/navigation/nav-link";
import { LocalTime } from "@/components/shared/local-time";
import { useSite } from "@/components/shared/site-context";
import { primaryNav } from "@/constants/navigation";
import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";

/**
 * Fixed header aligned to the 12-column grid. Transparent at the top of the
 * page, a solid paper bar once scrolled; hides while scrolling down and
 * returns on any upward scroll.
 */
export function SiteHeader() {
  const site = useSite();
  const toggleRef = useRef<HTMLButtonElement>(null);
  // The menu closes itself on navigation (see MobileMenu), so the header never
  // reads the URL: it stays in the shell that every page shares.
  const [menuOpen, setMenuOpen] = useState(false);

  const [scrolled, setScrolled] = useState(false);
  const [hidden, setHidden] = useState(false);
  const { scrollY } = useScroll();

  useMotionValueEvent(scrollY, "change", (y) => {
    const previous = scrollY.getPrevious() ?? 0;
    setScrolled(y > 24);
    setHidden(y > 240 && y > previous + 2);
    if (y < previous - 2) setHidden(false);
  });

  const closeMenu = useCallback(() => setMenuOpen(false), []);

  return (
    <>
      <motion.header
        className="fixed inset-x-0 top-0 z-50"
        style={{ viewTransitionName: "site-header" }}
        animate={{ y: hidden && !menuOpen ? "-100%" : "0%" }}
        transition={{ duration: 0.6, ease: ease.outExpo }}
      >
        <div
          className={cn(
            "absolute inset-0 -z-10 border-b bg-paper transition-[opacity,border-color] duration-500",
            scrolled ? "border-rule opacity-100" : "border-transparent opacity-0",
          )}
        />
        <div className="page-container grid-12 h-(--header-h) items-center">
          <Link
            href="/"
            aria-label={`${site.name}, home`}
            className="col-span-2 inline-flex min-h-11 items-center justify-self-start md:col-span-3"
          >
            <span className="font-wide text-[1.1875rem] leading-none font-bold tracking-[-0.03em]">{site.name}</span>
          </Link>

          <p className="label hidden text-graphite lg:col-span-3 lg:flex lg:items-center lg:gap-2">
            {site.location.short && (
              <>
                <span>{site.location.short}</span>
                <span aria-hidden className="h-px w-5 bg-current/40" />
              </>
            )}
            <LocalTime />
          </p>

          <div className="col-span-2 flex items-center justify-end gap-8 md:col-span-9 lg:col-span-6">
            <nav aria-label="Primary" className="hidden md:block">
              <ul className="flex items-center gap-7">
                {primaryNav.map((item) => (
                  <li key={item.href}>
                    <NavLink item={item} />
                  </li>
                ))}
              </ul>
            </nav>
            <ContactPill className="hidden md:inline-flex" />
            <button
              ref={toggleRef}
              type="button"
              onClick={() => setMenuOpen(true)}
              aria-expanded={menuOpen}
              aria-controls="mobile-menu"
              className="label -mr-3 inline-flex h-11 items-center gap-3 px-3 md:hidden"
            >
              Menu
              <span aria-hidden className="flex w-5 flex-col gap-1.25">
                <span className="h-px w-full bg-current" />
                <span className="h-px w-3/5 self-end bg-current" />
              </span>
            </button>
          </div>
        </div>
      </motion.header>

      <MobileMenu open={menuOpen} onClose={closeMenu} returnFocusRef={toggleRef} />
    </>
  );
}
