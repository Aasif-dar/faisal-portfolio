"use client";

import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useSite } from "./site-context";

function subscribe(onTick: () => void) {
  const id = window.setInterval(onTick, 15_000);
  return () => window.clearInterval(id);
}

function formatterFor(timeZone: string) {
  const options: Intl.DateTimeFormatOptions = { hour: "2-digit", minute: "2-digit", hour12: false };
  try {
    return new Intl.DateTimeFormat("en-GB", { ...options, timeZone });
  } catch {
    return new Intl.DateTimeFormat("en-GB", options);
  }
}

/**
 * The designer's local time, in the time zone from the site settings.
 * Rendered only on the client (the server snapshot is a placeholder) so
 * prerendering stays static and hydration never mismatches.
 */
export function LocalTime({ className }: { className?: string }) {
  const { timeZone } = useSite().location;
  const formatter = useMemo(() => formatterFor(timeZone), [timeZone]);
  const getTime = useCallback(() => formatter.format(Date.now()), [formatter]);
  const time = useSyncExternalStore(subscribe, getTime, () => "--:--");

  return (
    <time className={className} suppressHydrationWarning>
      <span className="tabular">{time}</span>
    </time>
  );
}
