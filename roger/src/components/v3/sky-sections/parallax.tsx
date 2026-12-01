"use client";

import { useEffect } from "react";

/**
 * Each chapter's sky drifts a little slower than the words on it, inside its own frame, so the page
 * has depth as it scrolls. One scroll listener for the whole page; only skies near the screen move.
 * Nothing moves under reduced motion.
 */
export function BandParallax({ strength = 0.18 }: { strength?: number }) {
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
        // the sky is 14% taller than its frame at each end, so it may drift that far and no further
        const room = r.height * 0.13;
        const y = Math.max(Math.min((r.top + r.height / 2 - vh / 2) * strength, room), -room);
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
