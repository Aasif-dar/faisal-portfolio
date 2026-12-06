"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Suspense } from "react";

import { RollText } from "@/components/navigation/roll-text";
import type { NavItem } from "@/constants/navigation";
import { cn } from "@/lib/utils";

export function isActivePath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

type NavLinkProps = { item: NavItem; className?: string };

/**
 * A header link with its active dot. The current URL is read inside Suspense,
 * so pages that share one prerendered shell (every project page) still get
 * the link in that shell; the active state fills in once the URL is known.
 */
export function NavLink(props: NavLinkProps) {
  return (
    <Suspense fallback={<NavLinkView {...props} active={false} />}>
      <CurrentNavLink {...props} />
    </Suspense>
  );
}

function CurrentNavLink(props: NavLinkProps) {
  const pathname = usePathname();
  return <NavLinkView {...props} active={isActivePath(pathname, props.item.href)} />;
}

function NavLinkView({ item, className, active }: NavLinkProps & { active: boolean }) {
  return (
    <Link
      href={item.href}
      aria-current={active ? "page" : undefined}
      className={cn("group relative inline-flex items-center gap-2 py-2 text-[0.9375rem] font-medium", className)}
    >
      <span
        aria-hidden
        className={cn(
          "size-1.5 rounded-full bg-signal transition-transform duration-500 ease-out-expo",
          active ? "scale-100" : "scale-0 group-hover:scale-100",
        )}
      />
      <RollText>{item.label}</RollText>
    </Link>
  );
}
