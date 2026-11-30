"use client";

import { useEffect } from "react";

/**
 * Each chapter's sky drifts a little slower than the words on it, so the page has depth as it
 * scrolls. One scroll listener for the whole page; only skies near the screen are touched.
 * Nothing moves under reduced motion.
 */
export function BandParallax({ strength = 0.24, clouds = 0.42 }: { strength?: number; clouds?: number }) {
  useEffect(() => {
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const skies = Array.from(document.querySelectorAll<HTMLElement>(".band-sky"));
    const seams = Array.from(document.querySelectorAll<HTMLElement>(".seam"));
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
        y = Math.max(Math.min(y, 260), -260);
        sky.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
      }
      // the clouds at each join are nearer than the page, so they pass faster than it does
      for (const seam of seams) {
        const band = seam.parentElement;
        if (!band) continue;
        const r = band.getBoundingClientRect();
        const at = r.bottom; // the join, on screen
        if (at < -vh || at > vh * 2) continue;
        const y = (at - vh / 2) * clouds;
        seam.style.transform = `translate3d(0, ${y.toFixed(1)}px, 0)`;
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
  }, [strength, clouds]);
  return null;
}
