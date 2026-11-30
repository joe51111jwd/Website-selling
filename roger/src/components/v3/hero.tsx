import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { StartPath } from "@/data/config";
import { sampleIdeas } from "@/data/sample-ideas";
import { cardLine, ctaLong } from "@/data/v3-copy";
import { HeroParallax } from "./hero-parallax";
import { Score } from "./idea-card";
import { StartLink } from "./start-link";

type V = Record<string, string | number>;
const v = (o: V) => Object.fromEntries(Object.entries(o).map(([k, val]) => [`--${k}`, val])) as CSSProperties;

/**
 * Where each floating thing sits. Desktop keeps them in a band above the words and a band
 * below, so they never cross the headline. On a phone they gather under the button.
 * l/rt/t/b/wd place it on desktop, ml/mr/mt/mw on a phone (md: "none" hides it there).
 */
const cards: V[] = [
  { l: "5%", t: "7rem", wd: "17rem", tw: "14.5rem", r: "-4deg", depth: 1.2, dx: "12px", dy: "-16px", dur: "21s", ml: "0", mt: "0.5rem", mw: "min(17rem, 80%)" },
  { rt: "5%", t: "8.25rem", wd: "17rem", tw: "14.5rem", r: "3deg", depth: 0.8, dx: "-14px", dy: "-12px", dur: "24s", mr: "0", mt: "7.6rem", mw: "min(17rem, 80%)" },
  { l: "11%", b: "3.5rem", wd: "17rem", tw: "14.5rem", r: "2.5deg", depth: 1.5, dx: "14px", dy: "-10px", dur: "19s", ml: "5%", mt: "14.8rem", mw: "min(17rem, 80%)" },
];
const bricks: V[] = [
  { l: "29%", t: "5.25rem", wd: "5.25rem", r: "-8deg", dr: "5deg", depth: 2, dx: "16px", dy: "-22px", dur: "17s", mr: "3%", mt: "0", mw: "4rem" },
  { rt: "31%", t: "7.5rem", wd: "3.4rem", r: "12deg", dr: "4deg", depth: 0.5, dx: "-10px", dy: "-12px", dur: "26s", md: "none", far: 1 },
  { l: "2.5%", t: "46%", wd: "6.5rem", r: "6deg", dr: "6deg", depth: 2.4, dx: "18px", dy: "-26px", dur: "18s", ml: "1%", mt: "8.4rem", mw: "3.6rem" },
  { rt: "3.5%", t: "50%", wd: "4.6rem", r: "-10deg", dr: "5deg", depth: 1.6, dx: "-14px", dy: "-18px", dur: "22s", mr: "8%", mt: "22.5rem", mw: "3rem" },
  { l: "40%", b: "3rem", wd: "3.9rem", r: "14deg", dr: "4deg", depth: 0.6, dx: "12px", dy: "-10px", dur: "28s", ml: "30%", mt: "23rem", mw: "3.4rem", far: 1 },
  { rt: "36%", b: "5.5rem", wd: "6rem", r: "-5deg", dr: "6deg", depth: 2.2, dx: "-18px", dy: "-20px", dur: "16s", mr: "2%", mt: "15.5rem", mw: "4.2rem" },
];

/** The sky holds the page. The words sit in the middle of it; a Monday list and a few
    loose bricks drift around them, slowly and all the time. */
export function Hero({
  headline,
  sub,
  path,
  secondary,
  children,
}: {
  headline: string;
  sub: string;
  path: StartPath;
  secondary: { href: string; label: string };
  children?: ReactNode;
}) {
  return (
    <section className="hero sky sky-fade" data-tone="sky">
      <HeroParallax />
      <div className="hero-sky" aria-hidden="true" />
      <div className="hero-scrim" aria-hidden="true" />

      <div className="wrap hero-center">
        <h1 className="t-display" aria-label={headline}>
          {headline.split(" ").map((w, i) => (
            <span key={i} aria-hidden="true">
              <span className="w" style={{ "--i": i } as CSSProperties}>{w}</span>{" "}
            </span>
          ))}
        </h1>
        <p className="t-lead hero-sub rise" style={{ "--d": "0.5s" } as CSSProperties}>{sub}</p>
        <div className="hero-actions rise" style={{ "--d": "0.62s" } as CSSProperties}>
          <StartLink path={path}>{ctaLong}</StartLink>
          <Link href={secondary.href} className="link">{secondary.label}</Link>
        </div>
        <p className="t-meta ink-2 rise" style={{ marginTop: "1rem", "--d": "0.72s" } as CSSProperties}>{cardLine}</p>
        {children}
      </div>

      <div className="float-field" aria-hidden="true">
        {cards.map((c, n) => {
          const idea = sampleIdeas[n];
          return (
            <div className="fl" key={idea.id} style={v(c)}>
              <div className="fl-in" style={v({ n })}>
                <div className="fl-d float-card" style={v({ n, r: c.r, dx: c.dx, dy: c.dy, dur: c.dur })}>
                  <div>
                    <p className="t-meta">{idea.category}</p>
                    <h3>{idea.title}</h3>
                  </div>
                  <Score value={idea.score} />
                </div>
              </div>
            </div>
          );
        })}
        <div className="fl" style={v({ rt: "9%", b: "4rem", wd: "15rem", tw: "13rem", depth: 1, md: "none" })}>
          <div className="fl-in" style={v({ n: 3 })}>
            <div className="fl-d float-note" style={v({ n: 3, r: "-3deg", dx: "-12px", dy: "-14px", dur: "23s" })}>
              <b>Zack&rsquo;s report · Sunday</b>
              Prep brief for <span className="tok">[client]</span> before the showing at <span className="tok">[address]</span>
            </div>
          </div>
        </div>
        {bricks.map(({ far, ...b }, n) => (
          <div className={`fl fl-brick${far ? " far" : ""}`} key={n} style={v(b)}>
            <div className="fl-in" style={v({ n: n + 4 })}>
              <div className="fl-d" style={v({ n: n + 4, r: b.r, dr: b.dr, dx: b.dx, dy: b.dy, dur: b.dur })}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={`/bricks/sprite/brick${n}.webp`} alt="" width={280} height={280} />
              </div>
            </div>
          </div>
        ))}
      </div>
    </section>
  );
}
