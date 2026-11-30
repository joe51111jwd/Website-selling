import { radio } from "./radio";

/**
 * The speaker cones on America's head (the music player) pump with whatever is playing.
 *
 * Each cone is a circular window holding the same picture, aligned so it sits exactly over the painted cone.
 * Scaling that window a few percent about its centre reads as the cone moving out towards you; a soft
 * radial mask blends it back into the surround, so the art itself is never redrawn.
 *
 * Geometry: fractions of the art (x and r of its width, y of its height), measured on the full-size crew art.
 * The two big woofers follow the low end; the two small drivers under them follow the low mids.
 */
const CONES: { x: number; y: number; r: number; band: "low" | "mid"; throw: number }[] = [
  { x: 0.1408, y: 0.3981, r: 0.084, band: "low", throw: 0.085 },
  { x: 0.8593, y: 0.3979, r: 0.084, band: "low", throw: 0.085 },
  { x: 0.0924, y: 0.5718, r: 0.029, band: "mid", throw: 0.09 },
  { x: 0.9064, y: 0.573, r: 0.029, band: "mid", throw: 0.09 },
];

const bins = new Uint8Array(1024);

/** Mean of the spectrum between two frequencies, 0..1. */
function band(f0: number, f1: number) {
  const nyq = (radio.ctx?.sampleRate ?? 48000) / 2;
  const a = Math.max(1, Math.floor((f0 / nyq) * bins.length));
  const b = Math.max(a + 1, Math.ceil((f1 / nyq) * bins.length));
  let s = 0;
  for (let i = a; i < b; i++) s += bins[i];
  return s / (b - a) / 255;
}

export function mountSpeakers(host: HTMLElement, art: HTMLImageElement, aspect: number): () => void {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return () => {};
  const box = document.createElement("div");
  box.className = "spk";
  box.setAttribute("aria-hidden", "true");
  const pics: HTMLImageElement[] = [];
  const cones = CONES.map((c) => {
    const el = document.createElement("i");
    el.className = "spk__cone";
    const d = 2 * c.r;
    const top = c.y - c.r * aspect; // the radius is a fraction of the width; in height units it is r * W / H
    Object.assign(el.style, {
      left: `${(c.x - c.r) * 100}%`,
      top: `${top * 100}%`,
      width: `${d * 100}%`,
      height: `${d * aspect * 100}%`,
    });
    el.style.setProperty("--throw", String(c.throw));
    const pic = document.createElement("img");
    pic.alt = "";
    pic.draggable = false;
    pic.decoding = "async";
    Object.assign(pic.style, {
      width: `${100 / d}%`,
      left: `${(-(c.x - c.r) / d) * 100}%`,
      top: `${(-top / (d * aspect)) * 100}%`,
    });
    el.append(pic);
    box.append(el);
    pics.push(pic);
    return { el, c, p: 0, slow: 0 };
  });
  host.append(box);

  // use exactly the file the head is showing (it changes with the head's size)
  const sync = () => {
    const src = art.currentSrc || art.src;
    if (src) pics.forEach((p) => p.src !== src && (p.src = src));
  };
  sync();
  art.addEventListener("load", sync);

  let raf = 0;
  const tick = () => {
    const live = radio.spectrum(bins);
    const low = band(35, 140);
    const mid = band(160, 700);
    let busy = false;
    for (const k of cones) {
      const e = k.c.band === "low" ? low : mid;
      // the kick: how far the band jumps above its own recent level, plus a little of the level itself
      k.slow += (e - k.slow) * 0.06;
      const hit = Math.max(0, e - k.slow) * 3.2 + Math.max(0, e - 0.35) * 0.55;
      const target = live ? Math.min(1, hit) : 0;
      // fast out, slower back in, like a cone under load
      k.p = target > k.p ? k.p + (target - k.p) * 0.65 : k.p * 0.84;
      if (k.p < 0.002) k.p = 0;
      if (k.p > 0) busy = true;
      k.el.style.setProperty("--p", k.p.toFixed(3));
    }
    raf = live || busy ? requestAnimationFrame(tick) : 0;
  };
  const wake = () => {
    if (!raf && radio.playing) raf = requestAnimationFrame(tick);
  };
  const off = radio.on(wake);
  wake();

  return () => {
    off();
    cancelAnimationFrame(raf);
    art.removeEventListener("load", sync);
    box.remove();
  };
}
