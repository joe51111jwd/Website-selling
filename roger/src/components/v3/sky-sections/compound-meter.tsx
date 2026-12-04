import type { CSSProperties } from "react";
import { wallIdeas } from "@/data/home-v1";
import { WallLoader } from "./wall-loader";
import { PER_WEEK, TOTAL, WEEKS } from "./wall-size";

/**
 * "It compounds", made physical: a wall of 78 bricks, three a week for 26 weeks, each holding one
 * AI agent use case. Point at a brick, or tap it, and its idea shows in an ink highlight.
 *
 * The wall is drawn on the server, finished, and the highlight is pure CSS (hover and focus), so it
 * reads with scripts off. With scripts on, the wall starts empty and the visitor's own scrolling lays
 * it, three bricks a week; that part, a second tap to close, tapping outside to close, the arrow keys
 * and the lean of nearby bricks are added by a small script loaded only as the chapter comes near.
 *
 * Two layouts are drawn, 13 bricks to a row on a desk and 8 on a phone, so the held chapter fits
 * a phone screen; the stylesheet shows one.
 */
function Wall({ cols, layout }: { cols: number; layout: "wide" | "narrow" }) {
  const rows = Math.ceil(TOTAL / cols);
  return (
    <div className="wall" data-layout={layout} style={{ "--cols": cols } as CSSProperties}>
      {Array.from({ length: rows }, (_, r) => {
        // bricks are laid from the bottom row up, left to right, three to a week
        const fromBottom = rows - 1 - r;
        return (
          <div className="wall-row" key={r} data-odd={r % 2 === 1 || undefined} style={{ "--z": rows - r } as CSSProperties}>
            {Array.from({ length: cols }, (_, c) => {
              const i = fromBottom * cols + c;
              if (i >= TOTAL) return <span key={c} className="brk" aria-hidden="true" />;
              const side = c < cols * 0.3 ? "l" : c >= cols * 0.7 ? "r" : "c";
              return (
                <span key={c} className="brk" data-i={i} data-on="" data-blue={Math.floor(i / PER_WEEK) % 5 === 4 || undefined} tabIndex={-1} style={{ "--c": c } as CSSProperties}>
                  <span className="brk-tip" data-side={side}>
                    <mark>{wallIdeas[i]}</mark>{" "}
                    <small className="num">
                      Week {Math.floor(i / PER_WEEK) + 1}, idea {(i % PER_WEEK) + 1}
                    </small>
                  </span>
                </span>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

export function CompoundMeter() {
  return (
    <div className="cmp">
      <div className="cmp-count">
        <p className="cmp-num num" aria-hidden="true">
          {TOTAL}
        </p>
        <p className="cmp-unit">
          ideas set up by <span className="num">week {WEEKS}</span>
        </p>
      </div>
      <div className="wall-box" role="group" aria-label={`A wall of ${TOTAL} ideas, three a week for ${WEEKS} weeks. Point at a brick, tap one, or use the arrow keys to read them.`} tabIndex={0}>
        <Wall cols={13} layout="wide" />
        <Wall cols={8} layout="narrow" />
        <p className="wall-hint">Point at a brick, or tap one, to see an idea.</p>
      </div>
      <WallLoader />
    </div>
  );
}
