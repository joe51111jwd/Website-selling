import type { ReactNode } from "react";

/**
 * The sky wash. Everything inside it (the Monday list, the bricks, the price) rests on it.
 * `lead` adds a soft horizon above it, for when it follows a stone section.
 */
export function Wash({ children, lead }: { children: ReactNode; lead?: boolean }) {
  return (
    <>
      {lead && <div className="wash-lead" aria-hidden="true" />}
      <div className="wash" data-tone="wash">{children}</div>
    </>
  );
}
