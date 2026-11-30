"use client";

import { useEffect, useRef } from "react";

/** Lets the floating things in the hero slide at different speeds as the page scrolls.
    It only sets one number on the hero; the CSS does the rest. */
export function HeroParallax() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const hero = ref.current?.parentElement;
    if (!hero || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    let raf = 0;
    const read = () => {
      raf = 0;
      const p = Math.min(1, Math.max(0, window.scrollY / Math.max(1, hero.offsetHeight)));
      hero.style.setProperty("--sy", p.toFixed(4));
    };
    const on = () => (raf ||= requestAnimationFrame(read));
    read();
    window.addEventListener("scroll", on, { passive: true });
    return () => window.removeEventListener("scroll", on);
  }, []);
  return <span ref={ref} hidden />;
}
