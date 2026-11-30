import Link from "next/link";
import type { CSSProperties, ReactNode } from "react";
import { LiquidGlass } from "@/components/liquid-glass/LiquidGlass";
import type { StartPath } from "@/data/config";
import { sampleIdeas, sampleWeek } from "@/data/sample-ideas";
import { cardLine, ctaLong } from "@/data/v3-copy";
import { Score } from "./idea-card";
import { StartLink } from "./start-link";

const n = (i: number) => ({ "--n": i }) as CSSProperties;

/** The words sit in the open sky with one button. Under them, this Monday's three ideas
    as three panes of glass, level and evenly spaced, rising and falling very slowly. */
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
    <section className="hero2" data-tone="sky">
      <div className="wrap">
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
        <p className="t-meta on-sky-small rise" style={{ marginTop: "1rem", "--d": "0.72s" } as CSSProperties}>{cardLine}</p>
        {children}

        <div className="tags" aria-hidden="true">
          <p className="tags-label rise" style={{ "--d": "0.8s" } as CSSProperties}>{sampleWeek} · Your three {noun}</p>
          <div className="tags-row">
            {sampleIdeas.map((idea, i) => (
              <div className="tag-bob" key={idea.id} style={n(i)}>
                <LiquidGlass className="tag-glass" radius={20} blur={5} saturation={1.35} chroma={0.3} tint="rgba(26, 58, 140, 0.16)" style={n(i)}>
                  <div className="tag">
                    <div>
                      <p className="t-meta">Idea {i + 1} · {idea.category}</p>
                      <h3>{idea.title}</h3>
                    </div>
                    <Score value={idea.score} />
                  </div>
                </LiquidGlass>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
