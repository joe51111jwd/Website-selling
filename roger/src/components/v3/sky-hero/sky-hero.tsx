"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { ctaLong } from "@/data/v3-copy";
import { StartLink } from "../start-link";
import { CurationPane, LoopPane, ReportPane, StackPane } from "./pane-content";
import { EAVE, roofFor } from "./house";
import type { BrickInput, HeroScene, Place } from "./scene";

const FOV = 30;
const distFor = (h: number) => h / 2 / Math.tan(((FOV / 2) * Math.PI) / 180);
const deg = (d: number) => (d * Math.PI) / 180;

type Box = { x: number; y: number; w: number; h: number };
type Layout = { panes: Place[]; bricks: Place[]; brickSpec: Omit<BrickInput, "place">[]; mode?: "side" | "band" | "phone" };
const sideRoom = (W: number, words: Box) => Math.min(words.x, W - words.x - words.w);

const CREAM = "#eedcbd";
const BLUE = "#5b7fca";

/** Push a box sideways (or up and down) until it clears the words. */
function clear(p: Place, w: number, h: number, words: Box, W: number, H: number, top: number, prefer: "x" | "y") {
  const pad = 28;
  const hit = () =>
    p.sx + w / 2 > words.x - pad && p.sx - w / 2 < words.x + words.w + pad && p.sy + h / 2 > words.y - pad && p.sy - h / 2 < words.y + words.h + pad;
  const cx = words.x + words.w / 2;
  const cy = words.y + words.h / 2;
  for (let n = 0; n < 200 && hit(); n++) {
    if (prefer === "x") p.sx += p.sx < cx ? -6 : 6;
    else p.sy += p.sy < cy ? -6 : 6;
  }
  p.sx = Math.min(Math.max(p.sx, w / 2 + 28), W - w / 2 - 28);
  p.sy = Math.min(Math.max(p.sy, top + h / 2), H - h / 2 - 16);
  return p;
}

function layoutFor(W: number, H: number, words: Box, paneSizes: { w: number; h: number }[]): Layout {
  const top = 76;
  const P = (sx: number, sy: number, z: number, rx: number, ry: number, rz: number): Place => ({ sx, sy, z, rx, ry, rz });
  if (W < 760) {
    const ft = words.y + words.h + 28;
    // stack the two houses by their real heights, roofs included, so they never overlap
    const roofOf = (i: number) => roofFor((paneSizes[i]?.w ?? 290) - 2 * EAVE);
    const bodyOf = (i: number) => (paneSizes[i]?.h ?? 190) - roofOf(i);
    const y0 = ft + roofOf(0) + bodyOf(0) / 2 + 4;
    const y1 = y0 + bodyOf(0) / 2 + 24 + roofOf(1) + bodyOf(1) / 2;
    const panes = [P(W * 0.42, y0, 40, deg(-2), deg(6), deg(2.5)), P(W * 0.58, y1, 70, deg(2), deg(-6), deg(-2))];
    const bricks = [
      P(W * 0.9, ft + 24, 120, deg(14), 0, deg(-9)),
      P(W * 0.08, ft + 200, -220, deg(10), 0, deg(12)),
      P(W * 0.88, ft + 318, 150, deg(12), 0, deg(-6)),
    ];
    const brickSpec = [
      { cols: 2, rows: 2, unit: 22, color: CREAM, spin: [0.11, 0.09, 0.07] as [number, number, number] },
      { cols: 2, rows: 2, unit: 18, color: BLUE, spin: [0.08, -0.07, 0.1] as [number, number, number] },
      { cols: 2, rows: 1, unit: 22, color: CREAM, spin: [0.09, 0.1, 0.06] as [number, number, number] },
    ];
    return { panes, bricks, brickSpec, mode: "phone" };
  }
  const pw = paneSizes[0]?.w ?? 280;
  const wide = W >= 1100;
  const u = wide ? 30 : 25;
  const brickSpec = [
    { cols: 2, rows: 2, unit: u, color: CREAM, spin: [0.09, 0.08, 0.06] as [number, number, number] },
    { cols: 2, rows: 2, unit: u * 0.8, color: BLUE, spin: [0.07, -0.06, 0.09] as [number, number, number] },
    { cols: 4, rows: 2, unit: u, color: CREAM, spin: [0.06, 0.05, 0.08] as [number, number, number] },
    { cols: 2, rows: 2, unit: u * 0.9, color: CREAM, spin: [0.1, -0.07, 0.05] as [number, number, number] },
    { cols: 2, rows: 1, unit: u * 0.8, color: BLUE, spin: [0.08, 0.09, 0.07] as [number, number, number] },
    { cols: 2, rows: 2, unit: u, color: CREAM, spin: [0.07, -0.08, 0.1] as [number, number, number] },
  ];
  if (sideRoom(W, words) < pw + 40) {
    // not enough room beside the words: two panes in a band above them, two in a band below
    const tb = (top + words.y) / 2;
    const bb = (words.y + words.h + H) / 2 - 8;
    const panes = [
      P(W * 0.27, tb, 60, deg(-3), deg(8), deg(2.5)),
      P(W * 0.73, tb + 12, 20, deg(-2), deg(-8), deg(-2)),
      P(W * 0.27, bb, 90, deg(3), deg(8), deg(-2)),
      P(W * 0.73, bb + 10, 40, deg(2.5), deg(-8), deg(2.5)),
    ];
    const bricks = [
      P(W * 0.5, tb - 18, 120, deg(14), 0, deg(-8)),
      P(W * 0.955, top + 18, -340, deg(12), 0, deg(10)),
      P(W * 0.03, H * 0.5, 170, deg(18), 0, deg(9)),
      P(W * 0.97, H * 0.53, 90, deg(15), 0, deg(-11)),
      P(W * 0.045, top + 22, -300, deg(10), 0, deg(14)),
      P(W * 0.5, bb + 28, 190, deg(14), 0, deg(-6)),
    ];
    return { panes, bricks, brickSpec, mode: "band" };
  }
  const panes = [
    P(W * (wide ? 0.16 : 0.2), H * 0.235, 70, deg(-3), deg(9), deg(3)),
    P(W * (wide ? 0.845 : 0.8), H * 0.265, 30, deg(-2), deg(-9), deg(-2.5)),
    P(W * (wide ? 0.2 : 0.24), H * 0.8, 110, deg(3), deg(8), deg(-2)),
    P(W * (wide ? 0.8 : 0.76), H * 0.78, 50, deg(2.5), deg(-8), deg(2.5)),
  ].map((p, i) => clear(p, paneSizes[i]?.w ?? 280, paneSizes[i]?.h ?? 110, words, W, H, top, "x"));
  const bricks = [
    clear(P(W * 0.33, H * 0.14, 140, deg(16), 0, deg(-8)), u * 2.4, u * 2.4, words, W, H, top, "y"),
    clear(P(W * 0.655, H * 0.16, -380, deg(12), 0, deg(10)), u * 1.8, u * 1.8, words, W, H, top, "y"),
    clear(P(W * 0.055, H * 0.52, 180, deg(18), 0, deg(9)), u * 4, u * 2.6, words, W, H, top, "x"),
    clear(P(W * 0.95, H * 0.53, 80, deg(15), 0, deg(-11)), u * 2.4, u * 2.4, words, W, H, top, "x"),
    clear(P(W * 0.43, H * 0.91, -320, deg(10), 0, deg(14)), u * 1.6, u * 1.6, words, W, H, top, "y"),
    clear(P(W * 0.6, H * 0.875, 200, deg(14), 0, deg(-6)), u * 2.4, u * 2.4, words, W, H, top, "y"),
  ];
  return { panes, bricks, brickSpec, mode: "side" };
}

/** Light text over blue sky, dark text over bright cloud: read from the plate itself. */
function tonesFor(img: HTMLImageElement | null, W: number, H: number, panes: Place[], sizes: { w: number; h: number }[]) {
  if (!img) return panes.map((p) => (p.sy > H * 0.6 ? "dark" : "light")) as ("light" | "dark")[];
  const c = document.createElement("canvas");
  const cw = 192;
  const ch = Math.round((cw * img.naturalHeight) / img.naturalWidth);
  c.width = cw;
  c.height = ch;
  const g = c.getContext("2d", { willReadFrequently: true });
  if (!g) return panes.map(() => "light") as ("light" | "dark")[];
  g.drawImage(img, 0, 0, cw, ch);
  // the plate covers the hero, anchored at the top
  const s = Math.max(W / cw, H / ch);
  const ox = (W - cw * s) / 2;
  return panes.map((p, i) => {
    const w = sizes[i]?.w ?? 280;
    const h = sizes[i]?.h ?? 110;
    const x0 = Math.max(0, Math.floor((p.sx - w / 2 - ox) / s));
    const y0 = Math.max(0, Math.floor((p.sy - h / 2) / s));
    const x1 = Math.min(cw - 1, Math.ceil((p.sx + w / 2 - ox) / s));
    const y1 = Math.min(ch - 1, Math.ceil((p.sy + h / 2) / s));
    if (x1 <= x0 || y1 <= y0) return "light";
    const d = g.getImageData(x0, y0, x1 - x0, y1 - y0).data;
    let L = 0;
    for (let k = 0; k < d.length; k += 4) L += 0.2126 * d[k] + 0.7152 * d[k + 1] + 0.0722 * d[k + 2];
    L /= (d.length / 4) * 255;
    return L > 0.56 ? "dark" : "light";
  }) as ("light" | "dark")[];
}

export function SkyHero({ headline, secondary }: { headline: string; secondary: { href: string; label: string } }) {
  const section = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const field = useRef<HTMLDivElement>(null);
  const copy = useRef<HTMLDivElement>(null);
  const paneEls = useRef<(HTMLDivElement | null)[]>([]);
  const [on, setOn] = useState(false);
  const [still, setStill] = useState(false);
  const [tones, setTones] = useState<("light" | "dark")[]>(["light", "light", "dark", "dark"]);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const read = () => setTheme(document.documentElement.dataset.theme === "dark" ? "dark" : "light");
    read();
    const mo = new MutationObserver(read);
    mo.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    setStill(mq.matches);
    const onMq = () => setStill(mq.matches);
    mq.addEventListener("change", onMq);
    return () => {
      mo.disconnect();
      mq.removeEventListener("change", onMq);
    };
  }, []);

  useEffect(() => {
    const sec = section.current;
    const cv = canvas.current;
    const fd = field.current;
    const cp = copy.current;
    if (!sec || !cv || !fd || !cp) return;
    let disposed = false;
    let scene: HeroScene | null = null;
    let io: IntersectionObserver | null = null;
    let ro: ResizeObserver | null = null;
    let lastW = 0;
    let lastH = 0;
    const plate = theme === "dark" ? "/sky2/night" : "/sky2/day";
    const els = () => paneEls.current.filter(Boolean) as HTMLDivElement[];

    // the words' own extent, not their column: text ranges and the button row's children
    const wordsBox = (r: DOMRect) => {
      const rects: DOMRect[] = [];
      cp.querySelectorAll<HTMLElement>(".hero3-h1").forEach((el) => {
        const rg = document.createRange();
        rg.selectNodeContents(el);
        rects.push(rg.getBoundingClientRect());
      });
      cp.querySelectorAll<HTMLElement>(".hero3-actions > *").forEach((el) => rects.push(el.getBoundingClientRect()));
      const x0 = Math.min(...rects.map((b) => b.left));
      const x1 = Math.max(...rects.map((b) => b.right));
      const y0 = Math.min(...rects.map((b) => b.top));
      const y1 = Math.max(...rects.map((b) => b.bottom));
      return { x: x0 - r.left, y: y0 - r.top, w: x1 - x0, h: y1 - y0 };
    };
    const measure = () => {
      const r = sec.getBoundingClientRect();
      const words = wordsBox(r);
      // each pane carries a roof above it now, so it needs that much more room
      const sizes = els().map((e) => ({ w: e.offsetWidth + 2 * EAVE, h: e.offsetHeight + roofFor(e.offsetWidth) }));
      return { W: r.width, H: r.height, words, sizes };
    };

    const img = new Image();
    let imgReady: HTMLImageElement | null = null;

    // band layout needs taller padding; set the mode first, let it apply, then measure for real
    const settle = () => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(() => r(null))));
    const pickMode = async () => {
      const m0 = measure();
      const first = layoutFor(m0.W, m0.H, m0.words, m0.sizes);
      if (sec.dataset.layout !== first.mode) {
        sec.dataset.layout = first.mode;
        await settle();
      }
    };

    (async () => {
      await pickMode();
      const { W, H, words, sizes } = measure();
      lastW = W;
      lastH = H;
      const lay = layoutFor(W, H, words, sizes);
      fd.style.perspective = `${distFor(H)}px`;
      const small = W < 760;
      img.src = `${plate}-sm.webp`;
      await img.decode().then(() => (imgReady = img)).catch(() => null);
      if (disposed) return;
      const t = tonesFor(imgReady, W, H, lay.panes, sizes);
      setTones(t);
      // wait one frame so the tone classes have applied before the panes are measured again
      await new Promise((r) => requestAnimationFrame(() => r(null)));
      let mod: typeof import("./scene");
      try {
        mod = await import("./scene");
      } catch {
        return;
      }
      if (disposed) return;
      try {
        scene = mod.createHeroScene({
          canvas: cv,
          sky: `${plate}${small ? "-sm" : ""}.webp`,
          width: W,
          height: H,
          reducedMotion: window.matchMedia("(prefers-reduced-motion: reduce)").matches,
          dark: theme === "dark",
          mist: getComputedStyle(sec).getPropertyValue("--hero-to").trim() || "#faf6f1",
          mistFrom: W < 760 ? 0.88 : 0.83,
        });
      } catch {
        sec.dataset.fallback = "true";
        return;
      }
      const shown = els().slice(0, lay.panes.length);
      scene.setPanes(shown.map((el, i) => ({ el, place: lay.panes[i], tone: t[i] ?? "light" })));
      scene.setScroll(window.scrollY);
      const waitSky = () => {
        if (disposed || !scene) return;
        if (scene.isReady()) {
          scene.renderOnce();
          setOn(true);
          scene.start();
        } else requestAnimationFrame(waitSky);
      };
      waitSky();

      io = new IntersectionObserver(([e]) => {
        if (!scene) return;
        if (e.isIntersecting) scene.start();
        else scene.stop();
      });
      io.observe(sec);
      ro = new ResizeObserver(async () => {
        if (!scene) return;
        await pickMode();
        if (!scene) return;
        const m = measure();
        if (Math.abs(m.W - lastW) < 2 && Math.abs(m.H - lastH) < 2) return;
        lastW = m.W;
        lastH = m.H;
        const l = layoutFor(m.W, m.H, m.words, m.sizes);
        fd.style.perspective = `${distFor(m.H)}px`;
        scene.relayout(m.W, m.H, l.panes, l.bricks);
      });
      ro.observe(sec);
    })();

    const onMove = (e: PointerEvent) => {
      if (!scene || e.pointerType === "touch") return;
      const r = sec.getBoundingClientRect();
      scene.setPointer(e.clientX - r.left, e.clientY - r.top, true);
    };
    const onLeave = () => scene?.setPointer(-1, -1, false);
    const onScroll = () => scene?.setScroll(window.scrollY);
    sec.addEventListener("pointermove", onMove);
    sec.addEventListener("pointerleave", onLeave);
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => {
      disposed = true;
      sec.removeEventListener("pointermove", onMove);
      sec.removeEventListener("pointerleave", onLeave);
      window.removeEventListener("scroll", onScroll);
      io?.disconnect();
      ro?.disconnect();
      scene?.dispose();
      setOn(false);
    };
  }, [theme]);

  const panes = [CurationPane, LoopPane, StackPane, ReportPane];

  return (
    <section ref={section} className="hero3" data-tone="sky" data-on={on || undefined}>
      <div className="hero3-poster" aria-hidden="true" />
      <canvas ref={canvas} className="hero3-canvas" aria-hidden="true" />
      <div className="hero3-grain" aria-hidden="true" />
      <div ref={field} className="hero3-field" aria-hidden="true">
        {panes.map((Pane, i) => (
          <div key={i} ref={(el) => void (paneEls.current[i] = el)} className="pane" data-tone={tones[i]} data-i={i}>
            <Pane still={still} />
          </div>
        ))}
      </div>
      <div ref={copy} className="wrap hero3-copy">
        <h1 className="hero3-h1">{headline}</h1>
        <div className="hero3-actions">
          <StartLink className="btn btn-hero">{ctaLong}</StartLink>
          <Link href={secondary.href} className="hero3-link">
            {secondary.label}
          </Link>
        </div>
      </div>
    </section>
  );
}
