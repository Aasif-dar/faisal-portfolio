import { type ReactNode, ViewTransition } from "react";

/**
 * Wrap each page's content so client-side navigations play the page curtain
 * (see ::view-transition rules in globals.css). Wrappers live in pages, not
 * layouts, because layouts persist across navigations.
 */
export function PageTransition({ children }: { children: ReactNode }) {
  return (
    <ViewTransition enter="page-enter" exit="page-exit" default="none">
      <div>{children}</div>
    </ViewTransition>
  );
}
