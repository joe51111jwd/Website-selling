"use client";

import { useEffect, useRef, type ReactNode } from "react";

/**
 * The first half of the page happens in one sky. A sticky backdrop holds two plates of the same
 * photograph: high cloud to start, then the lower sky toward the horizon as the reader comes down.
 * The page lands on the ground at the end of it.
 */
export function SkyWorld({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const r = el.getBoundingClientRect();
      const p = Math.min(1, Math.max(0, -r.top / Math.max(1, r.height - window.innerHeight)));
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
  return (
    <div className="skyworld" ref={ref}>
      <div className="skyworld-bg" aria-hidden="true">
        <i className="sk a" />
        <i className="sk b" />
      </div>
      {children}
    </div>
  );
}
