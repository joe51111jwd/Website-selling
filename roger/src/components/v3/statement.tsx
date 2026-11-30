"use client";

import { useEffect, useRef, type CSSProperties } from "react";

/** Two short lines, set large on the sky. The words fill in as they come up the screen. */
export function Statement({ lines }: { lines: string[] }) {
  const ref = useRef<HTMLDivElement>(null);
  const total = lines.join(" ").split(" ").length;

  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const vh = window.innerHeight;
      const p = Math.min(1, Math.max(0, (vh * 0.95 - el.getBoundingClientRect().top) / (vh * 0.6)));
      el.style.setProperty("--p", p.toFixed(4));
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

  let i = 0;
  return (
    <section className="say" data-tone="sky" ref={ref} style={{ "--n": total } as CSSProperties}>
      <div className="wrap">
        {lines.map((line) => (
          <p key={line} aria-label={line}>
            {line.split(" ").map((w) => (
              <span key={i} aria-hidden="true">
                <span className="sw" style={{ "--i": i++ } as CSSProperties}>{w}</span>{" "}
              </span>
            ))}
          </p>
        ))}
      </div>
    </section>
  );
}
