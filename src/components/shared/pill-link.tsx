import { ArrowDown, ArrowUpRight } from "lucide-react";
import Link from "next/link";
import type { ComponentProps } from "react";

import { RollText } from "@/components/navigation/roll-text";
import { cn } from "@/lib/utils";

type Variant = "solid" | "outline";

type PillLinkProps = {
  href: string;
  children: string;
  variant?: Variant;
  /** Small signal dot before the label. */
  dot?: boolean;
  external?: boolean;
  className?: string;
} & Omit<ComponentProps<"a">, "href" | "children" | "className">;

/**
 * The site's one button shape. `solid`: ink pill that floods with signal.
 * `outline`: hairline pill that floods with ink. Both roll their label and
 * turn the arrow on hover/focus.
 */
export function PillLink({ href, children, variant = "solid", dot, external, className, ...rest }: PillLinkProps) {
  const solid = variant === "solid";
  const classes = cn(
    "group relative isolate inline-flex items-center overflow-hidden rounded-full font-medium transition-colors duration-500 ease-out-expo",
    solid
      ? "h-13 gap-3 bg-ink pr-5.5 pl-6.5 text-[0.9375rem] text-paper hover:text-ink focus-visible:text-ink"
      : "h-11 gap-2.5 border border-current pr-4 pl-4 text-[0.9375rem] hover:text-paper focus-visible:text-paper",
    dot && !solid && "pl-3.5",
    className,
  );

  const content = (
    <>
      <span
        aria-hidden
        className={cn(
          "absolute inset-0 -z-10 rounded-full transition-transform duration-600 ease-out-expo",
          solid
            ? "origin-left scale-x-0 bg-signal group-hover:scale-x-100 group-focus-visible:scale-x-100"
            : "translate-y-full bg-ink group-hover:translate-y-0 group-focus-visible:translate-y-0",
        )}
      />
      {dot && <span aria-hidden className="size-2 rounded-full bg-signal" />}
      <RollText>{children}</RollText>
      <ArrowUpRight
        aria-hidden
        className="size-4 transition-transform duration-500 ease-out-expo group-hover:rotate-45 group-focus-visible:rotate-45"
      />
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </>
  );

  if (external || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a
        href={href}
        className={classes}
        {...(external && { target: "_blank", rel: "noopener noreferrer" })}
        {...rest}
      >
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes} {...rest}>
      {content}
    </Link>
  );
}

type ArrowLinkProps = {
  href: string;
  children: string;
  /** `down` for in-page anchors. */
  direction?: "up-right" | "down";
  external?: boolean;
  className?: string;
};

/** Quiet text link with a rolling label and an arrow. */
export function ArrowLink({ href, children, direction = "up-right", external, className }: ArrowLinkProps) {
  const classes = cn("group inline-flex min-h-11 items-center gap-2 font-medium", className);
  const Icon = direction === "down" ? ArrowDown : ArrowUpRight;
  const content = (
    <>
      <RollText>{children}</RollText>
      <Icon
        aria-hidden
        className={cn(
          "size-4 transition-transform duration-500 ease-out-expo",
          direction === "down"
            ? "group-hover:translate-y-0.5 group-focus-visible:translate-y-0.5"
            : "group-hover:rotate-45 group-focus-visible:rotate-45",
        )}
      />
      {external && <span className="sr-only"> (opens in a new tab)</span>}
    </>
  );

  if (external || href.startsWith("#") || href.startsWith("mailto:") || href.startsWith("tel:")) {
    return (
      <a href={href} className={classes} {...(external && { target: "_blank", rel: "noopener noreferrer" })}>
        {content}
      </a>
    );
  }
  return (
    <Link href={href} className={classes}>
      {content}
    </Link>
  );
}
