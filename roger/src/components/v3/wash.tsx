"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The sky wash. It floods up the screen from the bottom as the reader arrives, and everything
 * inside it (the Monday list, the bricks, the price) rests on it. `flood={false}` gives the
 * wash already full, for pages that open on it.
 */
export function Wash({ children, flood = true }: { children: ReactNode; flood?: boolean }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el || !flood || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const run = window.innerHeight * 0.55;
      const p = Math.min(1, Math.max(0, -el.getBoundingClientRect().top / run));
      // ease-out: quick at first, then it settles
      el.style.setProperty("--flood", (1 - Math.pow(1 - p, 2.2)).toFixed(4));
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", on, { passive: true });
    window.addEventListener("resize", on);
    return () => {
      window.removeEventListener("scroll", on);
      window.removeEventListener("resize", on);
    };
  }, [flood]);
  return (
    <div className="wash" ref={ref} data-tone="wash">
      {flood && (
        <>
          <div className="flood" aria-hidden="true" style={{ zIndex: 3 }}><i /></div>
          <div className="wash-runway" aria-hidden="true" />
        </>
      )}
      {children}
    </div>
  );
}
