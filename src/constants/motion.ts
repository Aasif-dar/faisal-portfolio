/**
 * Motion tokens. Mirrors the CSS custom properties in globals.css so that
 * Framer Motion and CSS transitions share one rhythm.
 */
export const ease = {
  /** Arrivals: reveals, entrances. Fast start, long settle. */
  outExpo: [0.19, 1, 0.22, 1],
  /** Hovers and small state changes. */
  outQuart: [0.25, 1, 0.5, 1],
  /** Surfaces that cover the screen: menus, curtains. */
  inOutQuart: [0.76, 0, 0.24, 1],
} as const;

export const duration = {
  fast: 0.25,
  base: 0.55,
  slow: 0.9,
  reveal: 1.2,
} as const;

/** Per-item delay for staggered lists and lines. */
export const stagger = {
  line: 0.08,
  item: 0.06,
} as const;

/** Viewport margin used by scroll reveals: trigger once 12% into view. */
export const revealViewport = { once: true, margin: "0px 0px -12% 0px" } as const;
