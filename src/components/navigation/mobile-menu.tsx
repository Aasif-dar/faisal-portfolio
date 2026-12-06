"use client";

import { AnimatePresence, motion } from "framer-motion";
import { useLenis } from "lenis/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { type RefObject, useEffect, useRef, useState } from "react";

import { isActivePath } from "@/components/navigation/nav-link";
import { LocalTime } from "@/components/shared/local-time";
import { useSite } from "@/components/shared/site-context";
import { contactNavItem, primaryNav } from "@/constants/navigation";
import { ease } from "@/constants/motion";
import { cn } from "@/lib/utils";

type MobileMenuProps = {
  open: boolean;
  onClose: () => void;
  /** Focus returns here when the menu closes. */
  returnFocusRef: RefObject<HTMLButtonElement | null>;
};

type MenuItem = { label: string; href: string; external?: boolean };

export function MobileMenu({ open, onClose, returnFocusRef }: MobileMenuProps) {
  const site = useSite();
  const contactChannels = site.channels;
  const contactNav = contactNavItem(site.primaryContact);
  const items: MenuItem[] = [{ label: "Home", href: "/" }, ...primaryNav, ...(contactNav ? [contactNav] : [])];
  const lenis = useLenis();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeRef = useRef<HTMLButtonElement>(null);

  // Lock scroll, move focus in, trap Tab, close on Escape.
  useEffect(() => {
    if (!open) return;
    const returnTo = returnFocusRef.current;
    lenis?.stop();
    const prevOverflow = document.documentElement.style.overflow;
    document.documentElement.style.overflow = "hidden";
    closeRef.current?.focus();

    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key !== "Tab" || !panelRef.current) return;
      const focusables = panelRef.current.querySelectorAll<HTMLElement>(
        'a[href], button:not([disabled]), [tabindex]:not([tabindex="-1"])',
      );
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        last?.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first?.focus();
      }
    };

    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.documentElement.style.overflow = prevOverflow;
      lenis?.start();
      returnTo?.focus({ preventScroll: true });
    };
  }, [open, lenis, onClose, returnFocusRef]);

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          ref={panelRef}
          id="mobile-menu"
          role="dialog"
          aria-modal="true"
          aria-label="Site menu"
          data-surface="ink"
          className="fixed inset-0 z-60 flex flex-col overflow-y-auto"
          initial={{ clipPath: "inset(0% 0% 100% 0%)" }}
          animate={{ clipPath: "inset(0% 0% 0% 0%)" }}
          exit={{ clipPath: "inset(0% 0% 100% 0%)", transition: { duration: 0.55, ease: ease.inOutQuart } }}
          transition={{ duration: 0.8, ease: ease.inOutQuart }}
        >
          <div className="page-x flex h-(--header-h) shrink-0 items-center justify-between">
            <span className="font-wide text-[1.1875rem] leading-none font-bold tracking-[-0.03em]">{site.name}</span>
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="label -mr-3 inline-flex h-11 items-center gap-3 px-3"
            >
              Close
              <span aria-hidden className="relative block size-4">
                <span className="absolute top-1/2 left-0 h-px w-4 rotate-45 bg-current" />
                <span className="absolute top-1/2 left-0 h-px w-4 -rotate-45 bg-current" />
              </span>
            </button>
          </div>

          <nav aria-label="Mobile" className="page-x flex flex-1 flex-col justify-center py-10">
            <MenuLinks items={items} onClose={onClose} />
          </nav>

          <motion.div
            className="page-x grid shrink-0 gap-6 pt-4 pb-8 sm:grid-cols-2"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.6, delay: 0.55 }}
          >
            <div className="space-y-2">
              <p className="label flex items-center gap-2 text-ash">
                {site.location.short && (
                  <>
                    {site.location.short}
                    <span aria-hidden className="h-px w-5 bg-current/40" />
                  </>
                )}
                <LocalTime />
              </p>
              {contactChannels.map((channel) => (
                <a
                  key={channel.kind}
                  href={channel.href}
                  {...(channel.external && { target: "_blank", rel: "noopener noreferrer" })}
                  className="block text-lg font-medium break-all underline-offset-4 hover:underline"
                >
                  {channel.display}
                  {channel.external && <span className="sr-only"> (opens in a new tab)</span>}
                </a>
              ))}
            </div>
            <ul className="flex flex-wrap gap-x-5 gap-y-2 sm:justify-end">
              {site.socials.map((social) => (
                <li key={social.label}>
                  <a
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="label inline-flex min-h-11 items-center text-ash transition-colors hover:text-paper"
                  >
                    {social.label}
                  </a>
                </li>
              ))}
            </ul>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

/**
 * The menu's links, with the current page marked. Mounted only while the
 * menu is open, so the URL is never read while a page is prerendered. Any
 * navigation while open (a link, the back button) closes the menu.
 */
function MenuLinks({ items, onClose }: { items: MenuItem[]; onClose: () => void }) {
  const pathname = usePathname();
  const [openedOn] = useState(pathname);
  useEffect(() => {
    if (pathname !== openedOn) onClose();
  }, [pathname, openedOn, onClose]);

  return (
    <ul>
      {items.map((item, i) => {
        const internal = item.href.startsWith("/");
        const active = internal && isActivePath(pathname, item.href);
        const content = (
          <>
            <span
              className={cn(
                "text-[clamp(2.75rem,13vw,5.5rem)] leading-[1.02] font-medium tracking-[-0.045em] transition-colors duration-300",
                active ? "text-signal" : "group-hover:text-signal",
              )}
            >
              {item.label}
            </span>
            <span className="label tabular text-ash">0{i + 1}</span>
            {item.external && <span className="sr-only"> (opens in a new tab)</span>}
          </>
        );
        const linkClass = "group flex items-baseline justify-between gap-4 py-3";
        return (
          <li key={item.href} className="overflow-hidden border-b border-rule">
            <motion.div
              initial={{ y: "100%" }}
              animate={{ y: "0%" }}
              transition={{ duration: 0.9, ease: ease.outExpo, delay: 0.25 + i * 0.06 }}
            >
              {internal ? (
                <Link href={item.href} onClick={onClose} aria-current={active ? "page" : undefined} className={linkClass}>
                  {content}
                </Link>
              ) : (
                <a
                  href={item.href}
                  onClick={onClose}
                  {...(item.external && { target: "_blank", rel: "noopener noreferrer" })}
                  className={linkClass}
                >
                  {content}
                </a>
              )}
            </motion.div>
          </li>
        );
      })}
    </ul>
  );
}
