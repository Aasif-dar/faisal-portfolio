import type { SiteProfile } from "@/lib/site-profile";

export type NavItem = {
  label: string;
  href: string;
};

export const primaryNav: NavItem[] = [
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
];

/**
 * Goes straight to the main contact channel (email first, then WhatsApp,
 * phone, a social profile). Null, and so hidden, until real details are set.
 */
export function contactNavItem(primary: SiteProfile["primaryContact"]): (NavItem & { external: boolean }) | null {
  return primary ? { label: "Contact", href: primary.href, external: primary.external } : null;
}

export const footerNav: NavItem[] = [{ label: "Home", href: "/" }, ...primaryNav];
