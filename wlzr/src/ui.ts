// Small shared UI pieces: icons, pointer scrubbing, hi-dpi canvases, idle-aware animation loops.

export const ICON = {
  repeat: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 3.5l3 3-3 3M20 6.5H8.5A4.5 4.5 0 0 0 4 11v.5M7 20.5l-3-3 3-3M4 17.5h11.5A4.5 4.5 0 0 0 20 13v-.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  shuffle: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.5 4H20v3.5M3.5 17.5H7c4 0 6-11 10.5-11H20M16.5 20H20v-3.5M3.5 6.5H7c1.8 0 3 2 4.1 4.4M13 13.4c1.1 2.4 2.4 4.1 4.5 4.1H20" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  prev: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5.5h2.2v13H5zM19 5.6v12.8L12.6 12zM12.4 5.6v12.8L6.2 12z" fill="currentColor"/></svg>`,
  next: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M16.8 5.5H19v13h-2.2zM5 5.6v12.8l6.4-6.4zM11.6 5.6v12.8l6.2-6.4z" fill="currentColor"/></svg>`,
  play: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7.5 4.8v14.4L19.5 12z" fill="currentColor"/></svg>`,
  pause: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 5h4v14h-4zM13.5 5h4v14h-4z" fill="currentColor"/></svg>`,
  stop: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6.5 6.5h11v11h-11z" fill="currentColor"/></svg>`,
  min: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5h14" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  max: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5.5 5.5h13v13h-13z" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>`,
  close: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.6" stroke-linecap="round"/></svg>`,
  chev: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevL: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 4l-8 8 8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  chevR: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M9 4l8 8-8 8" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>`,
  shirt: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8.5 3.5L3.5 6.5l2 4 2-1v11h9v-11l2 1 2-4-5-3c-.5 1.6-1.9 2.6-3.5 2.6S9 5.1 8.5 3.5z" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linejoin="round"/></svg>`,
  folder: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 6.5a1.5 1.5 0 0 1 1.5-1.5h5l2 2.2h9a1.5 1.5 0 0 1 1.5 1.5v9.8a1.5 1.5 0 0 1-1.5 1.5H4a1.5 1.5 0 0 1-1.5-1.5z" fill="currentColor"/></svg>`,
  list: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 5.5h2.6v2.6H3zM8 5.6h13v2.4H8zM3 10.7h2.6v2.6H3zM8 10.8h13v2.4H8zM3 15.9h2.6v2.6H3zM8 16h13v2.4H8z" fill="currentColor"/></svg>`,
  screen: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 5.5h17v11h-17zM8 19.5h8" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/><path d="M11 16.5v3" stroke="currentColor" stroke-width="2"/></svg>`,
  vol: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 9h4l5-4v14l-5-4h-4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18 6a8.5 8.5 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>`,
};

/**
 * Desktop layout area for automatic placement: below the page top, above the SHOCK footer bar and left
 * of the desktop icon column (both from the page shell, brand.css). Users may still drag things anywhere.
 */
export function deskArea() {
  const vw = innerWidth, vh = innerHeight;
  const foot = document.querySelector<HTMLElement>(".shock")?.getBoundingClientRect();
  const icons = document.querySelector<HTMLElement>(".icons")?.getBoundingClientRect();
  const r = icons && icons.width && icons.left > vw * 0.5 ? icons.left - 16 : vw - 8;
  const b = foot && foot.height && foot.top > vh * 0.4 ? foot.top - 8 : vh - 8;
  return { l: 8, t: 8, r, b, vw, vh };
}

export const reduced =() => matchMedia("(prefers-reduced-motion: reduce)").matches;
export const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);
export const pad2 = (n: number) => String(n).padStart(2, "0");

/** Pointer drag on a horizontal track -> 0..1. */
export function scrub(track: HTMLElement, set: (f: number) => void, done?: () => void) {
  track.addEventListener("pointerdown", (e) => {
    e.preventDefault();
    e.stopPropagation();
    track.setPointerCapture(e.pointerId);
    track.classList.add("is-drag");
    const at = (x: number) => {
      const r = track.getBoundingClientRect();
      set(Math.max(0, Math.min(1, (x - r.left) / r.width)));
    };
    at(e.clientX);
    const move = (m: PointerEvent) => at(m.clientX);
    const up = () => {
      track.classList.remove("is-drag");
      track.removeEventListener("pointermove", move);
      track.removeEventListener("pointerup", up);
      track.removeEventListener("pointercancel", up);
      done?.();
    };
    track.addEventListener("pointermove", move);
    track.addEventListener("pointerup", up);
    track.addEventListener("pointercancel", up);
  });
}

/** A canvas that keeps a device-pixel backing store for its scaled size. */
export function hiDpi(cv: HTMLCanvasElement, host: HTMLElement) {
  let k = 1;
  const fit = () => {
    const dpr = Math.min(3, devicePixelRatio || 1);
    const w = Math.max(1, Math.round(cv.offsetWidth * k * dpr));
    const h = Math.max(1, Math.round(cv.offsetHeight * k * dpr));
    if (cv.width !== w || cv.height !== h) {
      cv.width = w;
      cv.height = h;
    }
  };
  host.addEventListener("scale", (e) => {
    k = (e as CustomEvent<number>).detail;
    fit();
  });
  return fit;
}

/** requestAnimationFrame loop that idles while the tab is hidden. */
export function loop(fn: (t: number) => void) {
  let raf = 0;
  let alive = true;
  const step = (t: number) => {
    if (!alive) return;
    raf = requestAnimationFrame(step);
    if (!document.hidden) fn(t);
  };
  raf = requestAnimationFrame(step);
  return () => {
    alive = false;
    cancelAnimationFrame(raf);
  };
}
