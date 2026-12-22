export type NavItem = {
  label: string;
  href: string;
};

export const primaryNav: NavItem[] = [
  { label: "Work", href: "/work" },
  { label: "About", href: "/about" },
  { label: "Services", href: "/services" },
];

/** The contact page, which shows whichever real details are set in the dashboard. */
export const contactNavItem: NavItem = { label: "Contact", href: "/contact" };

export const footerNav: NavItem[] = [{ label: "Home", href: "/" }, ...primaryNav, contactNavItem];
