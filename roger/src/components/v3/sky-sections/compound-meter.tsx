"use client";

import { useEffect, useRef, useState, type CSSProperties } from "react";

const WEEKS = 26;
const PER_WEEK = 3;

/**
 * Twenty-six weeks, counted out once as the chapter comes into view: the weeks tick across the
 * bottom and the number of ideas set up climbs to 78 in type cut from the sky. Under reduced
 * motion it shows week 26 straight away.
 */
export function CompoundMeter({ ms = 2600 }: { ms?: number }) {
  const ref = useRef<HTMLDivElement>(null);
  const [p, setP] = useState(1);
  useEffect(() => {
    const el = ref.current;
    if (!el || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setP(0);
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
  }, [ms]);

  const week = Math.max(1, Math.ceil(p * WEEKS));
  const ideas = p === 0 ? 0 : week * PER_WEEK;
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
          <li key={i} data-on={i < week && p > 0 ? "" : undefined} data-mark={i === 0 || i === 1 || i === 2 || i === WEEKS - 1 ? i + 1 : undefined} />
        ))}
      </ol>
    </div>
  );
}
