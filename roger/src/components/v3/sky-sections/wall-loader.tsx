"use client";

import { useEffect, useRef } from "react";

/**
 * Loads the brick wall's behaviour only as "It compounds" comes near the screen, so none of it is
 * in the page's first download. Renders nothing itself.
 */
export function WallLoader() {
  const ref = useRef<HTMLSpanElement>(null);
  useEffect(() => {
    const cmp = ref.current?.closest<HTMLElement>(".cmp");
    if (!cmp) return;
    let detach: (() => void) | undefined;
    let gone = false;
    let started = false;
    const start = () => {
      if (started) return;
      started = true;
      io.disconnect();
      import("./wall-live").then((m) => {
        if (!gone) detach = m.attachWall(cmp);
      });
    };
    // as the chapter comes within a screen or so, or once the browser is idle, whichever is first
    const io = new IntersectionObserver(([e]) => e.isIntersecting && start(), { rootMargin: "120% 0px" });
    io.observe(cmp);
    const ric = typeof requestIdleCallback === "function";
    const idle = ric ? requestIdleCallback(start, { timeout: 4000 }) : setTimeout(start, 2500);
    // until the script arrives the wall waits empty (html.js .cmp:not([data-live])); without scripts it is whole
    return () => {
      gone = true;
      io.disconnect();
      if (ric) cancelIdleCallback(idle as number);
      else clearTimeout(idle);
      detach?.();
    };
  }, []);
  return <span ref={ref} hidden />;
}
