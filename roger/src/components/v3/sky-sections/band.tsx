import type { CSSProperties, ReactNode } from "react";

export type SkyName = "day" | "day-b" | "noon" | "above" | "golden" | "dawn" | "dusk" | "night" | "night-b" | "night-c";

/**
 * A chapter of the page: a framed window onto its own sky, set on the page with a clean gap
 * around it. Skies are not blended into each other; each stays inside its frame and drifts a
 * little as the page scrolls.
 */
export function Band({
  sky,
  z,
  ink,
  last,
  id,
  className = "",
  children,
}: {
  sky: SkyName;
  z: number;
  ink: "dark" | "light";
  /** the last chapter keeps a gap below it too */
  last?: boolean;
  id?: string;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      id={id}
      className={`band ${className}`}
      data-ink={ink}
      data-tone={ink === "dark" ? "ground" : "night"}
      data-last={last || undefined}
      style={{ zIndex: z, "--sky": `url("/sky2/${sky}.webp")`, "--sky-sm": `url("/sky2/${sky}-sm.webp")` } as CSSProperties}
    >
      {/* the sky and its grain live in their own clipped layer: Safari will not round the
          corners of a moving child through overflow alone, but it honours clip-path */}
      <div className="band-bg" aria-hidden="true">
        <div className="band-sky" data-sky={sky} />
        <div className="band-grain" />
      </div>
      {children}
    </section>
  );
}

/** A window on the sky: a thin pane of frosted glass with a paper card set into it. */
export function Win({ children, className = "", inner = "" }: { children: ReactNode; className?: string; inner?: string }) {
  return (
    <div className={`win ${className}`}>
      <div className={`win-in ${inner}`}>{children}</div>
    </div>
  );
}
