"use client";

import { useEffect } from "react";

/**
 * Each chapter's sky drifts a little slower than the words on it, so the page has depth as it
 * scrolls. One scroll listener for the whole page; only skies near the screen are touched.
 * Nothing moves under reduced motion.
 */
export function BandParallax({ strength = 0.16 }: { strength?: number }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const skies = Array.from(document.querySelectorAll<HTMLElement>(".band-sky"));
    let raf = 0;
    const update = () => {
      raf = 0;
      const vh = window.innerHeight;
      for (const sky of skies) {
        const band = sky.parentElement;
        if (!band) continue;
        const r = band.getBoundingClientRect();
        if (r.bottom < -vh || r.top > vh * 2) continue;
        let y = (r.top + r.height / 2 - vh / 2) * strength;
        // the last chapter has nothing under it to show, so its sky only ever trails
        if (band.dataset.last !== undefined) y = Math.max(y, 0);
        y = Math.max(Math.min(y, 220), -220);
        sky.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      }
    };
    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };
    update();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      cancelAnimationFrame(raf);
    };
  }, [strength]);
  return null;
}
