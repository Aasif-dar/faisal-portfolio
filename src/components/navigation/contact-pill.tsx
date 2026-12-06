"use client";

import { PillLink } from "@/components/shared/pill-link";
import { useSite } from "@/components/shared/site-context";
import { contactNavItem } from "@/constants/navigation";

/** The header's contact CTA. Renders only once real contact details exist. */
export function ContactPill({ className }: { className?: string }) {
  const contactNav = contactNavItem(useSite().primaryContact);
  if (!contactNav) return null;
  return (
    <PillLink href={contactNav.href} external={contactNav.external} variant="outline" dot className={className}>
      Let’s talk
    </PillLink>
  );
}
