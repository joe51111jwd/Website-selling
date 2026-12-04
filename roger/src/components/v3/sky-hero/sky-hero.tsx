import Link from "next/link";
import type { CSSProperties } from "react";
import { preload } from "react-dom";
import { ctaLong } from "@/data/v3-copy";
import { StartLink } from "../start-link";
import { HOUSE, housePath } from "./house";
import { CurationPane, LoopPane, ReportPane, StackPane } from "./pane-content";

/**
 * The hero: the day sky, four glass houses with a little of the product written on them, and a few
 * rendered bricks drifting about. All of it is plain HTML and CSS, laid out by the stylesheet, so it
 * is all there at the first paint, with or without scripts, and costs no JavaScript.
 */
const panes = [CurationPane, LoopPane, StackPane, ReportPane];

// Rendered in Blender, the same bricks as the wall in "It compounds".
const bricks = ["cream", "blue", "cream", "cream", "blue", "cream"];

export function SkyHero({ headline, secondary }: { headline: string; secondary: { href: string; label: string } }) {
  // the sky behind the hero is fetched first, and on a phone only the small one
  preload("/sky2/day.webp", { as: "image", fetchPriority: "high", media: "(min-width: 760px)" });
  preload("/sky2/day-sm.webp", { as: "image", fetchPriority: "high", media: "(max-width: 759px)" });
  const clip = { clipPath: `path("${housePath}")`, WebkitClipPath: `path("${housePath}")` } as CSSProperties;
  return (
    <section className="hero3" data-tone="sky">
      <div className="hero3-poster" aria-hidden="true" />
      <div className="hero3-grain" aria-hidden="true" />
      <div className="hero3-field" aria-hidden="true">
        {bricks.map((c, i) => (
          // eslint-disable-next-line @next/next/no-img-element
          <img key={i} className="hb" data-i={i} src={`/bricks/wall-${c}.webp`} alt="" width={288} height={238} decoding="async" />
        ))}
        {panes.map((Pane, i) => (
          <div key={i} className="pane" data-i={i}>
            <svg className="pane-shadow" viewBox={`-20 -10 ${HOUSE.w + 40} ${HOUSE.h + 50}`} width={HOUSE.w + 40} height={HOUSE.h + 50}>
              <defs>
                <filter id={`hs${i}`} x="-20%" y="-20%" width="140%" height="140%">
                  <feGaussianBlur stdDeviation="9" />
                </filter>
              </defs>
              <path d={housePath} transform="translate(0 16)" filter={`url(#hs${i})`} />
            </svg>
            <div className="pane-glass" style={clip} />
            <svg className="pane-rim" viewBox={`0 0 ${HOUSE.w} ${HOUSE.h}`} width={HOUSE.w} height={HOUSE.h}>
              <defs>
                <linearGradient id={`hr${i}`} x1="0" y1="0" x2="0.35" y2="1">
                  <stop offset="0" stopColor="#fff" stopOpacity="0.95" />
                  <stop offset="0.45" stopColor="#fff" stopOpacity="0.35" />
                  <stop offset="1" stopColor="#fff" stopOpacity="0.7" />
                </linearGradient>
              </defs>
              <path d={housePath} fill="none" stroke={`url(#hr${i})`} strokeWidth="1.5" />
            </svg>
            <div className="pane-body">
              <Pane />
            </div>
          </div>
        ))}
      </div>
      <div className="wrap hero3-copy">
        <h1 className="hero3-h1">{headline}</h1>
        <div className="hero3-actions">
          <StartLink className="btn btn-hero">{ctaLong}</StartLink>
          <Link href={secondary.href} className="hero3-link">
            {secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
