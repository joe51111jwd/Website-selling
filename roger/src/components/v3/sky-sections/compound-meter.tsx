"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const WEEKS = 26;
const PER_WEEK = 3;

/**
 * Twenty-six weeks, counted out: the weeks tick across the bottom and the number of ideas set up
 * climbs to 78 in type cut from the sky. With `scrub`, the chapter holds still on screen and the
 * visitor's own scrolling drives the count, so nobody passes it without watching it build. Without
 * it, the count runs once on its own. Under reduced motion it shows week 26 straight away.
 */
export function CompoundMeter({ ms = 2600, scrub = false }: { ms?: number; scrub?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setP(0);
    if (scrub) {
      const pin = el.closest<HTMLElement>(".band-pin");
      if (!pin) return setP(1);
      let raf = 0;
      const update = () => {
        raf = 0;
        const r = pin.getBoundingClientRect();
        const run = r.height - window.innerHeight;
        // count over the first 80% of the hold, then rest on 78 before letting go
        const k = run > 0 ? Math.min(Math.max(-r.top / run, 0), 1) : 1;
        setP(Math.min(k / 0.8, 1));
      };
      const on = () => {
        if (!raf) raf = requestAnimationFrame(update);
      };
      update();
      window.addEventListener("scroll", on, { passive: true });
      window.addEventListener("resize", on);
      return () => {
        window.removeEventListener("scroll", on);
        window.removeEventListener("resize", on);
        cancelAnimationFrame(raf);
      };
    }
    let raf = 0;
    const io = new IntersectionObserver(
      ([e]) => {
        if (!e.isIntersecting) return;
        io.disconnect();
        const t0 = performance.now() + 250;
        const tick = (t: number) => {
          const k = Math.min(Math.max((t - t0) / ms, 0), 1);
          // slow at first, quickening, then settling: the way a habit builds
          setP(k < 0.5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2);
          if (k < 1) raf = requestAnimationFrame(tick);
        };
        raf = requestAnimationFrame(tick);
      },
      { rootMargin: "0px 0px -20% 0px" },
    );
    io.observe(el);
    return () => {
      io.disconnect();
      cancelAnimationFrame(raf);
    };
  }, [ms, scrub]);

  const week = Math.max(1, Math.ceil(p * WEEKS));
  const started = scrub || p > 0;
  const ideas = started ? week * PER_WEEK : 0;
  return (
    <div ref={ref} className="cmp" style={{ "--p": p } as CSSProperties}>
      <p className="cmp-num num" aria-label={`${WEEKS * PER_WEEK} ideas set up by week ${WEEKS}`}>
        <span aria-hidden="true">{ideas}</span>
      </p>
      <p className="cmp-unit">
        ideas set up by <span className="num">week {week}</span>
      </p>
      <ol className="cmp-weeks" aria-hidden="true">
        {Array.from({ length: WEEKS }, (_, i) => (
          <li key={i} data-on={i < week && started ? "" : undefined} data-mark={i === 0 || i === 1 || i === 2 || i === WEEKS - 1 ? i + 1 : undefined} />
        ))}
      </ol>
    </div>
  );
}
