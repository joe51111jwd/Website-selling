"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import { control } from "@/data/v3-copy";
import { Reveal } from "./reveal";

type Part = string | { raw: string; ph: string };

// A made-up week. The names, the address and the amount are invented for this illustration.
const report: { play: string; parts: Part[] }[] = [
  {
    play: "Play 1 · Prep brief",
    parts: ["Built a one-page brief for ", { raw: "the Okafor family", ph: "[client]" }, " before the showing at ", { raw: "48 Linden Avenue", ph: "[address]" }, "."],
  },
  {
    play: "Play 2 · Offer summary",
    parts: ["Compared three offers on ", { raw: "48 Linden Avenue", ph: "[address]" }, ". The best came in at ", { raw: "1.18 million", ph: "[amount]" }, "."],
  },
  {
    play: "Play 3 · Follow-up list",
    parts: ["Listed who is waiting on a reply, starting with ", { raw: "Dana Whitfield", ph: "[client]" }, "."],
  },
];

/**
 * Privacy, shown rather than told: one sheet of paper, and a line that crosses it as you
 * scroll. Every private detail the line passes turns into a placeholder. Without motion
 * the sheet simply shows what leaves: placeholders only.
 */
export function ControlBlock() {
  const paper = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = paper.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tokens = [...el.querySelectorAll<HTMLElement>(".redact")];
    let xs: number[] = [];
    let raf = 0;
    const measure = () => {
      // measure with the real words showing, so every detail has a fixed place on the sheet
      tokens.forEach((t) => t.classList.remove("done"));
      xs = tokens.map((t) => (t.offsetLeft + Math.min(t.offsetWidth, el.clientWidth) / 2) / el.clientWidth);
    };
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      const w = Math.min(1, Math.max(0, (vh * 0.84 - el.getBoundingClientRect().top) / (vh * 0.6)));
      el.style.setProperty("--w", w.toFixed(4));
      tokens.forEach((t, i) => t.classList.toggle("done", w > xs[i]));
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    const onResize = () => { measure(); read(); };
    measure();
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", onResize);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", onResize);
    };
  }, []);

  return (
    <section className="vault" data-tone="vault">
      <div className="wrap vault-grid">
        <Reveal>
          <p className="t-eyebrow ink-2">{control.eyebrow}</p>
          <h2 className="t-h2" style={{ marginTop: "1rem" }}>{control.title}</h2>
          <ul className="vault-points">
            {control.points.map((p) => (
              <li key={p.lead}>
                <strong>{p.lead}</strong>
                <span className="ink-2">{p.body}</span>
              </li>
            ))}
          </ul>
          <p style={{ marginTop: "2rem" }}>
            <Link href="/how-it-works#zack" className="link">{control.link}</Link>
          </p>
        </Reveal>

        <div className="paper-wrap">
          <div className="sheet-paper" ref={paper} role="img" aria-label="A sample of Zack's weekly report. The client's name, the address and the amount are each replaced by a placeholder.">
            <span className="scan" />
            <p className="paper-head"><span>Zack&rsquo;s weekly report</span><span>Sunday</span></p>
            {report.map((r) => (
              <p className="paper-play" key={r.play}>
                <b>{r.play}</b>
                {r.parts.map((part, i) =>
                  typeof part === "string" ? part : (
                    <span className="redact done" key={i}>
                      <span className="raw">{part.raw}</span>
                      <span className="ph">{part.ph}</span>
                    </span>
                  ),
                )}
              </p>
            ))}
          </div>
          <p className="t-small ink-2 paper-cap">{control.caption}</p>
        </div>
      </div>
    </section>
  );
}
