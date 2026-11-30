"use client";

import { useEffect, useRef, useState } from "react";

/**
 * It compounds. Real bricks, rendered: three to start, three more every Monday.
 * Scroll walks weeks 1 to 3 one at a time, holds on week 3 (9 to 12), then runs to
 * week 26 (78 to 81). The frames are a rendered sequence played on a canvas.
 * Under reduced motion the same two states are shown as stills.
 *
 * This is where the page lands: the top of the stage is still sky, and the plain the wall
 * stands on is the same ivory the rest of the page is set on.
 */
const FRAMES = 93;
const HOLD = 34; // week 3 has landed and settled
/** The run from week 4 on was rendered one frame per week. */
const has = (f: number) => f <= 36 || f % 2 === 0;
const src = (f: number) => `/bricks/f${String(f).padStart(3, "0")}.webp?v=4`;

/** Which frame a scroll position shows. */
function frameAt(p: number) {
  if (p < 0.03) return 0;
  if (p < 0.36) return ((p - 0.03) / 0.33) * HOLD;
  if (p < 0.46) return HOLD;
  if (p < 0.92) return HOLD + ((p - 0.46) / 0.46) * (FRAMES - 1 - HOLD);
  return FRAMES - 1;
}
/** Which week has landed by a frame. Matches the timing the sequence was rendered with. */
function weekAt(f: number) {
  if (f < 10) return 0;
  if (f < 19) return 1;
  if (f < 28) return 2;
  if (f < 41) return 3;
  return Math.min(26, 4 + Math.floor((f - 41) / 2));
}
const sum = (w: number) => (w === 0 ? "3 bricks to start" : `${w * 3} → ${w * 3 + 3} bricks`);

export function Compound({ title, line }: { title: string; line: string }) {
  const track = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [week, setWeek] = useState(26);

  useEffect(() => {
    const el = track.current;
    const cv = canvas.current;
    if (!el || !cv || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const ctx = cv.getContext("2d");
    const imgs: (HTMLImageElement | undefined)[] = [];
    let want = 0;
    let shown = -1;
    let raf = 0;
    let loading = false;
    let dark = document.documentElement.dataset.theme === "dark";
    const themeWatch = new MutationObserver(() => {
      dark = document.documentElement.dataset.theme === "dark";
      shown = -1;
      draw();
    });
    themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });

    const draw = () => {
      // nearest frame that has arrived, looking back first so the stack never jumps ahead
      let f = want;
      while (f > 0 && !imgs[f]?.complete) f--;
      const im = imgs[f];
      if (!ctx || !im?.complete || !im.naturalWidth || f === shown) return;
      if (cv.width !== im.naturalWidth) { cv.width = im.naturalWidth; cv.height = im.naturalHeight; }
      ctx.clearRect(0, 0, cv.width, cv.height);
      ctx.drawImage(im, 0, 0);
      if (dark) {
        // day for night: pull every drawn pixel toward navy. source-atop keeps each pixel's own
        // alpha, so the soft shadow stays a shadow instead of turning into a pale haze.
        ctx.globalCompositeOperation = "source-atop";
        ctx.fillStyle = "rgba(14, 40, 110, 0.42)";
        ctx.fillRect(0, 0, cv.width, cv.height);
        ctx.globalCompositeOperation = "source-over";
      }
      shown = f;
    };
    const load = () => {
      if (loading) return;
      loading = true;
      for (let i = 0; i < FRAMES; i++) {
        if (!has(i)) continue;
        const im = new Image();
        im.decoding = "async";
        im.onload = () => { if (Math.abs(i - want) < 3) { shown = -1; draw(); } };
        im.src = src(i);
        imgs[i] = im;
      }
    };
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      if (r.top < window.innerHeight * 2.5 && r.bottom > -window.innerHeight) load();
      const p = Math.min(1, Math.max(0, -r.top / (r.height - window.innerHeight)));
      want = Math.round(frameAt(p));
      setWeek(weekAt(want));
      draw();
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      themeWatch.disconnect();
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, []);

  return (
    <section className="landing" aria-labelledby="compounds" data-tone="ground">
      <div className="compound-track" ref={track}>
        <div className="compound-pin">
          <div className="plain" aria-hidden="true" />
          <div className="wrap compound-grid">
            <div className="compound-copy">
              <h2 id="compounds" className="t-h2">{title}</h2>
              <p className="t-lead ink-2" style={{ marginTop: "1rem", maxWidth: "24rem" }}>{line}</p>
              <div aria-hidden="true" style={{ marginTop: "clamp(1rem, 5vh, 3rem)" }}>
                <p className="week-count">{week === 0 ? "Start" : `Week ${week}`}</p>
                <p className="week-sum">{sum(week)}</p>
              </div>
              <p className="sr-only">Three bricks to start. Week 3: 9 to 12 bricks. Week 26: 78 to 81 bricks.</p>
            </div>
            <div className="bricks-stage" aria-hidden="true">
              <canvas ref={canvas} width={960} height={768} />
            </div>
          </div>
        </div>
      </div>

      <div className="compound-static" style={{ paddingBlock: "clamp(4rem, 12vh, 8rem)" }}>
        <div className="wrap">
          <div className="center-head">
            <h2 className="t-h2">{title}</h2>
            <p className="t-lead ink-2" style={{ marginTop: "1rem" }}>{line}</p>
          </div>
          <div className="static-pair">
            {[[3, HOLD], [26, FRAMES - 1]].map(([w, f]) => (
              <figure key={w}>
                <div className="bricks-still" role="img" aria-label={`Week ${w}: ${w * 3 + 3} bricks set up`}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={src(f)} alt="" loading="lazy" />
                </div>
                <figcaption style={{ textAlign: "center" }}>
                  <span className="t-h3">Week {w}</span>
                  <span className="week-sum" style={{ display: "block", fontSize: "1.125rem", marginTop: "0.25rem" }}>{sum(w)}</span>
                </figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
