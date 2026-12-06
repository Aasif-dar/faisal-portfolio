"use client";

import { useEffect } from "react";

/** Total length of the first-visit intro (loader + hero lines), in ms. */
const INTRO_MS = 3200;

/**
 * Once the first-visit intro has played, flip html[data-intro] to "done" so
 * that returning to the homepage (soft navigation) replays the hero reveal
 * without the loader's delay.
 */
export function IntroController() {
  useEffect(() => {
    const root = document.documentElement;
    if (root.dataset.intro !== "play") return;
    const id = window.setTimeout(() => {
      root.dataset.intro = "done";
    }, INTRO_MS);
    return () => window.clearTimeout(id);
  }, []);

  return null;
}
