"use client";

import { PillLink } from "@/components/shared/pill-link";
import { contactNavItem } from "@/constants/navigation";

/** The header's contact CTA: the contact page. */
export function ContactPill({ className }: { className?: string }) {
  return (
    <PillLink href={contactNavItem.href} variant="outline" dot className={className}>
      Let’s talk
    </PillLink>
  );
}
