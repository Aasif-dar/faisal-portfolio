/**
 * Text that rolls up to a duplicate of itself when its parent link or button
 * is hovered or focused (see `.roll` in globals.css). The duplicate is a CSS
 * pseudo-element, so assistive tech reads the label once.
 */
export function RollText({ children }: { children: string }) {
  return (
    <span className="roll">
      <span data-text={children}>{children}</span>
    </span>
  );
}
