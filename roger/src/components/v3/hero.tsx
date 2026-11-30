import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import type { StartPath } from "@/data/config";
import { sampleIdeas, sampleWeek } from "@/data/sample-ideas";
import { cardLine, ctaLong } from "@/data/v3-copy";
import { Brick } from "./bricks";
import { Score } from "./idea-card";
import { StartLink } from "./start-link";

/** The sky holds the page. A short headline in the open blue, one copper button,
    and a Monday list resting on the clouds. */
export function Hero({
  headline,
  sub,
  path,
  secondary,
  noun = "ideas",
  children,
}: {
  headline: string;
  sub: string;
  path: StartPath;
  secondary: { href: string; label: string };
  noun?: string;
  children?: ReactNode;
}) {
  return (
    <section className="hero sky sky-fade" data-tone="sky">
      <div className="wrap">
        <div className="hero-grid">
          <div>
            <h1 className="t-display" aria-label={headline}>
              {headline.split(" ").map((w, i) => (
                <span key={i} aria-hidden="true">
                  <span className="w" style={{ "--i": i } as CSSProperties}>{w}</span>{" "}
                </span>
              ))}
            </h1>
            <p className="t-lead rise" style={{ marginTop: "1.5rem", maxWidth: "30rem", "--d": "0.5s" } as CSSProperties}>{sub}</p>
            <div className="hero-actions rise" style={{ "--d": "0.62s" } as CSSProperties}>
              <StartLink path={path}>{ctaLong}</StartLink>
              <Link href={secondary.href} className="link">{secondary.label}</Link>
            </div>
            <p className="t-meta ink-2 rise" style={{ marginTop: "1rem", "--d": "0.72s" } as CSSProperties}>{cardLine}</p>
          </div>

          <div className="float-stack" aria-hidden="true">
            <p className="float-head">
              <span style={{ display: "flex", gap: 3 }}>{[1, 2, 3].map((l) => <Brick key={l} level={l} style={{ width: 12 }} />)}</span>
              {sampleWeek} · Your three {noun}
            </p>
            {sampleIdeas.map((idea, n) => (
              <div className="float-card paper" key={idea.id} style={{ "--n": n } as CSSProperties}>
                <div>
                  <p className="t-meta">{idea.category}</p>
                  <h3>{idea.title}</h3>
                </div>
                <Score value={idea.score} />
              </div>
            ))}
          </div>
        </div>
        {children}
      </div>
    </section>
  );
}
