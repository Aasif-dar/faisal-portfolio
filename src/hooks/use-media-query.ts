"use client";

import { useCallback, useSyncExternalStore } from "react";

/**
 * Subscribes to a CSS media query. Returns `false` during SSR and hydration,
 * then the live value — so enhancement-only UI (custom cursor, magnetic
 * hover) never causes a hydration mismatch.
 */
export function useMediaQuery(query: string): boolean {
  const subscribe = useCallback(
    (onChange: () => void) => {
      const mql = window.matchMedia(query);
      mql.addEventListener("change", onChange);
      return () => mql.removeEventListener("change", onChange);
    },
    [query],
  );

  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(query).matches,
    () => false,
  );
}

/** Precise pointer that can hover — i.e. a mouse or trackpad. */
export const FINE_POINTER = "(hover: hover) and (pointer: fine)";
