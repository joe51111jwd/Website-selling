import type { CSSProperties, ReactNode } from "react";

export type SkyName = "day" | "day-b" | "noon" | "above" | "golden" | "dawn" | "dusk" | "night";

/**
 * A chapter of the page on its own sky. The sky scrolls with the page (nothing is pinned).
 * Its top reaches up under the chapter before it, and each chapter's sky dissolves away at its
 * bottom, so one photograph turns into the next instead of meeting it at a line. Earlier
 * chapters sit above later ones (z), which is what lets the dissolve show through.
 */
export function Band({
  sky,
  z,
  ink,
  from,
  last,
  seam = "day",
  id,
  className = "",
  children,
}: {
  sky: SkyName;
  z: number;
  ink: "dark" | "light";
  /** a flat colour to start from at the top, when the thing above is not a sky band */
  from?: string;
  /** the last band does not dissolve away at its bottom */
  last?: boolean;
  /** the light on the clouds that drift across the join into the next chapter */
  seam?: "day" | "warm" | "dusk" | "night";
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
      style={{ zIndex: z, "--sky": `url("/sky2/${sky}.webp")`, "--sky-sm": `url("/sky2/${sky}-sm.webp")`, "--from": from } as CSSProperties}
    >
      <div className="band-sky" data-sky={sky} aria-hidden="true" />
      {from ? <div className="band-from" aria-hidden="true" /> : null}
      <div className="band-grain" aria-hidden="true" />
      {children}
      {last ? null : (
        <div className="seam" data-light={seam} aria-hidden="true">
          <i className="seam-mist" />
          <i className="seam-bank" />
        </div>
      )}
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
