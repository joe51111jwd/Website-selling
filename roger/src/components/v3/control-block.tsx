"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { LiquidGlass } from "@/components/liquid-glass/LiquidGlass";
import { control } from "@/data/v3-copy";
import { Reveal } from "./reveal";

type Part = string | { raw: string; ph: string };

// A made-up week. The names, the address and the amount are invented for this illustration.
const report: { play: string; parts: Part[] }[] = [
  { play: "Play 1 · Prep brief", parts: ["Brief for ", { raw: "the Okafor family", ph: "[client]" }, " before the showing at ", { raw: "48 Linden Avenue", ph: "[address]" }, "."] },
  { play: "Play 2 · Offer summary", parts: ["Three offers compared. The best came in at ", { raw: "1.18 million", ph: "[amount]" }, "."] },
  { play: "Play 3 · Follow-up list", parts: ["Who is waiting on a reply, starting with ", { raw: "Dana Whitfield", ph: "[client]" }, "."] },
];

/**
 * Privacy, shown. On the ground of the page sits one window onto Sunday night, and in it Zack's
 * report on a pane of glass. As it comes up the screen, each private detail gives way to its
 * placeholder, one after another. Every swap keeps its own width, so nothing on the pane moves.
 */
export function ControlBlock() {
  const pane = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = pane.current;
    if (!el) return;
    const tokens = [...el.querySelectorAll<HTMLElement>(".rd")];
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    tokens.forEach((t) => t.classList.remove("done"));
    let raf = 0;
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      const w = Math.min(1, Math.max(0, (vh * 0.9 - el.getBoundingClientRect().top) / (vh * 0.42)));
      tokens.forEach((t, i) => t.classList.toggle("done", w > (i + 0.6) / (tokens.length + 0.2)));
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  return (
    <section className="chapter ground" data-tone="ground" id="privacy">
      <div className="wrap privacy-grid">
        <Reveal>
          <p className="t-eyebrow ink-2">{control.eyebrow}</p>
          <h2 className="t-h2" style={{ marginTop: "0.9rem" }}>{control.title}</h2>
          <ul className="points">
            {control.points.map((p) => (
              <li key={p.lead}>
                <strong>{p.lead}</strong>
                <span className="ink-2">{p.body}</span>
              </li>
            ))}
          </ul>
          <p style={{ marginTop: "1.75rem" }}>
            <Link href="/how-it-works#zack" className="link">{control.link}</Link>
          </p>
        </Reveal>

        <Reveal className="night-window" delay={0.08}>
          <p className="nw-label"><span>Zack&rsquo;s weekly report</span><span>Sunday night</span></p>
          <div ref={pane} role="img" aria-label="A sample of Zack's weekly report. The client's name, the address and the amount are each replaced by a placeholder.">
            <LiquidGlass radius={20} blur={7} saturation={1.3} chroma={0.3} tint="rgba(6, 22, 60, 0.3)">
              <div className="report">
                {report.map((r) => (
                  <p className="play" key={r.play}>
                    <b>{r.play}</b>
                    {r.parts.map((part, i) =>
                      typeof part === "string" ? part : (
                        <span className="rd done" key={i}>
                          <span className="rd-raw">{part.raw}</span>
                          <span className="rd-ph">{part.ph}</span>
                        </span>
                      ),
                    )}
                  </p>
                ))}
              </div>
            </LiquidGlass>
          </div>
          <p className="nw-foot">{control.caption}</p>
        </Reveal>
      </div>
    </section>
  );
}
